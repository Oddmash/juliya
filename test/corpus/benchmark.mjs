import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { wrap } from "@oddmash/juliya";
import { corpus, evaluate, graphemes, models } from "./evaluate.mjs";
import { createReviewReport, parseReviewArguments } from "./review-report.mjs";
import { scoreReviewedLayout } from "./reviewed-layout.mjs";
import { parseBenchmarkArguments, assertFrozenCandidate } from "./benchmark-options.mjs";

const { split, browser: browserMode, reviewArgs } = parseBenchmarkArguments(process.argv.slice(2));
const selected = corpus.filter(item => item.split === split);
const reviewInput = reviewArgs.length ? parseReviewArguments(reviewArgs) : null;
const review = reviewInput && createReviewReport(corpus, reviewInput.packets, { ...reviewInput, split });
if (review && split === "holdout") {
  const checkout = { cwd: new URL("../../", import.meta.url), encoding: "utf8" };
  assertFrozenCandidate(review.candidate, execFileSync("git", ["rev-parse", "HEAD"], checkout), execFileSync("git", ["status", "--porcelain", "--untracked-files=no"], checkout));
}
const results = [];
let fontEnvironment = null;
const record = (fixture, width, measure, model) => {
  for (const strategy of ["balanced", "greedy"]) {
    const samples = Array.from({ length: 5 }, () => evaluate(wrap, fixture, width, measure, strategy));
    const durationMs = samples.map(item => item.durationMs).sort((a, b) => a - b)[2];
    results.push({ ...samples[0], durationMs, model, ...(review && { reviewedBreaks: scoreReviewedLayout(fixture, samples[0], measure, review.records) }) });
  }
};

if (browserMode) {
  const require = createRequire(new URL("../next-app/package.json", import.meta.url));
  const { chromium } = require("playwright");
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    fontEnvironment = {
      browserVersion: browser.version(),
      platform: process.platform,
      architecture: process.arch,
      ...await page.evaluate(async () => {
        await document.fonts.ready;
        return { userAgent: navigator.userAgent, devicePixelRatio: window.devicePixelRatio };
      }),
    };
    for (const fixture of selected) {
      const text = fixture.text;
      const offsets = [...graphemes(text).map(unit => unit.index), text.length];
      const pieces = new Set([""]);
      for (let start = 0; start < offsets.length; start++) {
        for (let end = start + 1; end < offsets.length; end++) {
          const fragment = text.slice(offsets[start], offsets[end]);
          pieces.add(fragment);
          pieces.add(fragment.trimEnd());
        }
      }
      for (const font of ["16px sans-serif", "18px serif", "20px monospace"]) {
        const entries = await page.evaluate(({ pieces, font }) => {
          const context = document.createElement("canvas").getContext("2d");
          context.font = font;
          return pieces.map(piece => [piece, context.measureText(piece).width]);
        }, { pieces: [...pieces], font });
        const widths = new Map(entries);
        const measure = value => {
          if (!widths.has(value)) throw new Error("Unexpected measurement fragment");
          return widths.get(value);
        };
        for (const width of [160, 240, 320, 390, 693]) record(fixture, width, measure, font);
      }
    }
  } finally {
    await browser.close();
  }
} else {
  for (const fixture of selected) {
    for (const [model, measure] of Object.entries(models)) {
      for (const width of [8, 12, 20, 32, 48, 64]) record(fixture, width, measure, model);
    }
  }
}

console.log(JSON.stringify({ split, mode: browserMode ? "canvas" : "deterministic", ...(fontEnvironment && { fontEnvironment }), ...(review && { reviewedCoverage: review.byLocale, candidate: review.candidate }), results }, null, 2));
if (results.some(result => !result.restored || !result.ranges || !result.graphemeSafe || result.overflow > 0)) process.exitCode = 1;
