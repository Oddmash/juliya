import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { corpus, evaluate, models } from "./evaluate.mjs";
import { wrap as candidate } from "../../dist/core/wrap.js";

const [baselinePath, split = "development"] = process.argv.slice(2);
if (!baselinePath || !["development", "holdout"].includes(split)) {
  throw new Error("Usage: node --expose-gc compare-candidate.mjs /absolute/baseline/dist/core/wrap.js [development|holdout]");
}
const { wrap: baseline } = await import(pathToFileURL(resolve(baselinePath)).href);
const median = values => values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
const count = (rows, key) => rows.reduce((sum, row) => sum + row[key], 0);
const summarize = rows => ({
  layouts: rows.length,
  lineCount: count(rows, "lineCount"),
  avoidablePhraseSplits: count(rows, "avoidablePhraseSplits"),
  wordInteriorBreaks: count(rows, "wordInteriorBreaks"),
  slackDeviation: count(rows, "slackDeviation") / rows.length,
  overflow: Math.max(...rows.map(row => row.overflow)),
  integrity: rows.every(row => row.restored && row.ranges && row.graphemeSafe),
});

const report = {};
for (const locale of ["ko", "en", "ja", "zh"]) {
  const fixtures = corpus.filter(item => item.locale === locale && item.split === split);
  const cases = fixtures.flatMap(fixture => Object.values(models).flatMap(measure => [8, 12, 20, 32, 48, 64].flatMap(width => ["balanced", "greedy"].map(strategy => ({ fixture, measure, width, strategy })))));
  const runs = {};
  for (const [name, wrap] of [["baseline", baseline], ["candidate", candidate]]) {
    const rows = cases.map(({ fixture, measure, width, strategy }) => evaluate(wrap, fixture, width, measure, strategy));
    const timing = [];
    const memory = [];
    const stress = fixtures.map(item => item.text).join(" ").repeat(3);
    const batch = fixtures.map(item => item.text).join("\n\n").repeat(3);
    const measure = models.proportional;
    for (let repeat = 0; repeat < 5; repeat++) {
      globalThis.gc?.();
      const before = process.memoryUsage().heapUsed;
      const start = performance.now();
      for (const width of [20, 32, 48, 64]) {
        wrap(stress, { width, measure, locale });
        wrap(batch, { width, measure, locale });
      }
      timing.push(performance.now() - start);
      memory.push(process.memoryUsage().heapUsed - before);
    }
    runs[name] = { balanced: summarize(rows.filter(row => row.strategy === "balanced")), greedy: summarize(rows.filter(row => row.strategy === "greedy")), stressMedianMs: median(timing), heapDeltaMedianBytes: median(memory), rows };
  }
  const baselineRows = runs.baseline.rows;
  const candidateRows = runs.candidate.rows;
  for (let index = 0; index < baselineRows.length; index++) {
    const before = baselineRows[index];
    const after = candidateRows[index];
    if (!after.restored || !after.ranges || !after.graphemeSafe || after.overflow > 0 || after.lineCount !== before.lineCount) throw new Error("Candidate invariant failed: " + JSON.stringify(after));
    if (after.strategy === "greedy" && JSON.stringify(after.automaticBreaks) !== JSON.stringify(before.automaticBreaks)) throw new Error("Greedy breaks changed");
  }
  delete runs.baseline.rows;
  delete runs.candidate.rows;
  report[locale] = runs;
}
console.log(JSON.stringify({ split, node: process.version, platform: process.platform, architecture: process.arch, gcExposed: Boolean(globalThis.gc), report }, null, 2));
