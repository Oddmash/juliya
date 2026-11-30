import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const readJson = name => JSON.parse(readFileSync(new URL(name, import.meta.url), "utf8"));
const frozen = readJson("./assisted-core.json");
const corpus = readJson("./fixtures.json");
const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const graphemes = text => [...segmenter.segment(text)];
const labels = ["preferred", "acceptable", "minor-disruption", "major-disruption"];

export const validateAssistedRecords = (fixtures, manifest, split) => {
  if (manifest.schemaVersion !== 1 || manifest.kind !== "model-assisted" || manifest.split !== split ||
    manifest.candidate !== frozen.candidate || !Array.isArray(manifest.records)) throw new TypeError("Invalid model-assisted manifest");
  const reference = new Map(fixtures.filter(fixture => fixture.split === split).map(fixture => [fixture.id, fixture]));
  const seen = new Set();
  const coverage = new Map();
  for (const record of manifest.records) {
    const fixture = reference.get(record.fixtureId);
    const context = typeof record.context === "string" ? record.context.split("|") : [];
    const snippet = context.join("");
    const start = fixture?.text.indexOf(snippet) ?? -1;
    const key = record.fixtureId + ":" + record.offset;
    if (!fixture || fixture.locale !== record.locale || !labels.includes(record.label) ||
      typeof record.reason !== "string" || !record.reason.trim() || context.length !== 2 ||
      !context[0] || !context[1] || start < 0 || fixture.text.indexOf(snippet, start + 1) !== -1 ||
      start + context[0].length !== record.offset || record.offset <= 0 ||
      !graphemes(fixture.text).some(unit => unit.index === record.offset) || seen.has(key)) {
      throw new TypeError("Invalid model-assisted boundary: " + key);
    }
    seen.add(key);
    coverage.set(fixture.id, (coverage.get(fixture.id) ?? 0) + 1);
  }
  if ([...reference.keys()].some(id => coverage.get(id) !== 4)) throw new TypeError("Expected exactly four annotations per fixture");
  return manifest.records;
};

export const assertBlobHashes = (expectedBlobs, read) => {
  for (const [path, expected] of Object.entries(expectedBlobs)) {
    const bytes = read(path);
    const hash = createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
    if (hash !== expected) throw new TypeError("Frozen core differs: " + path);
  }
};

const assertFrozenCore = () => assertBlobHashes({ ...frozen.coreBlobs, ...frozen.coreBuildBlobs }, path => readFileSync(new URL("../../" + path, import.meta.url)));

export const runAssistedAudit = async split => {
  if (!["development", "holdout"].includes(split)) throw new TypeError("Invalid split");
  assertFrozenCore();
  const { wrap } = await import("../../dist/core/wrap.js");
  const { evaluate, models } = await import("./evaluate.mjs");
  const { scoreReviewedLayout } = await import("./reviewed-layout.mjs");
  const records = validateAssistedRecords(corpus, readJson("./assisted-" + split + ".json"), split);
  const byLocale = {};
  const observations = [];
  for (const fixture of corpus.filter(item => item.split === split)) {
    const selected = records.filter(record => record.fixtureId === fixture.id);
    const stats = byLocale[fixture.locale] ??= { fixtures: 0, graphemeBoundaries: 0, annotations: 0, strategies: {} };
    stats.fixtures++;
    stats.graphemeBoundaries += graphemes(fixture.text).length - 1;
    stats.annotations += selected.length;
    const observed = { balanced: new Set(), greedy: new Set() };
    for (const [model, measure] of Object.entries(models)) {
      for (const width of [8, 12, 20, 32, 48, 64]) {
        for (const strategy of ["balanced", "greedy"]) {
          const result = evaluate(wrap, fixture, width, measure, strategy);
          if (!result.restored || !result.ranges || !result.graphemeSafe || result.overflow > 0) throw new Error("Integrity failure: " + fixture.id);
          const counts = scoreReviewedLayout(fixture, result, measure, selected);
          const aggregate = stats.strategies[strategy] ??= { layouts: 0, observedAnnotations: 0, automatic: 0, unknown: 0, preferred: 0, acceptable: 0, minor: 0, major: 0, avoidableMinor: 0, avoidableMajor: 0 };
          aggregate.layouts++;
          for (const [name, value] of Object.entries(counts)) aggregate[name] += value;
          for (const record of selected.filter(item => result.automaticBreaks.includes(item.offset))) {
            observed[strategy].add(record.offset);
            if (!record.label.endsWith("-disruption")) continue;
            const score = scoreReviewedLayout(fixture, result, measure, [record]);
            if (score.avoidableMinor || score.avoidableMajor) observations.push({ fixtureId: fixture.id, locale: fixture.locale, offset: record.offset, context: record.context, label: record.label, strategy, model, width, lineCount: result.lineCount });
          }
        }
      }
    }
    for (const strategy of ["balanced", "greedy"]) stats.strategies[strategy].observedAnnotations += observed[strategy].size;
  }
  return { kind: "model-assisted", gold: false, candidate: frozen.candidate, split, byLocale, observations };
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length === 1 && !["--development", "--holdout"].includes(args[0]))) throw new TypeError("Choose one audit split");
  console.log(JSON.stringify(await runAssistedAudit(args[0] === "--holdout" ? "holdout" : "development"), null, 2));
}
