import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createReviewPacket } from "./corpus/review-packet.mjs";
import { createReviewReport, parseReviewArguments } from "./corpus/review-report.mjs";
import { parseBenchmarkArguments, assertFrozenCandidate } from "./corpus/benchmark-options.mjs";

test("independent review packet includes every fixture with unlabeled grapheme boundaries", () => {
  const fixtures = JSON.parse(readFileSync(new URL("./corpus/fixtures.json", import.meta.url), "utf8"));
  const packet = createReviewPacket(fixtures);
  assert.deepEqual(packet, createReviewPacket(fixtures));
  assert.equal(packet.reviewer, null);
  assert.equal(packet.fixtures.length, fixtures.length);
  for (const [index, item] of packet.fixtures.entries()) {
    const source = fixtures[index];
    assert.equal(item.text, source.text);
    assert.equal(item.id, source.id);
    assert.equal(item.locale, source.locale);
    assert.equal(item.split, source.split);
    const expected = [...new Intl.Segmenter(source.locale, { granularity: "grapheme" }).segment(source.text)].slice(1).map(part => part.index);
    assert.deepEqual(item.boundaries.map(boundary => boundary.offset), expected);
    assert.ok(item.boundaries.every(boundary => boundary.label === null && boundary.reason === null));
    assert.equal("preferredPhrases" in item, false);
  }
});

test("review offsets never split surrogate pairs or ZWJ graphemes", () => {
  const packet = createReviewPacket([{ id: "unicode", locale: "en", split: "development", text: "A👩‍💻B" }]);
  assert.deepEqual(packet.fixtures[0].boundaries.map(boundary => boundary.offset), [1, 6]);
});

const reviewFixtures = [
  { id: "development", locale: "ko", split: "development", text: "가나다라" },
  { id: "holdout", locale: "en", split: "holdout", text: "A👩‍💻B" },
];
const submission = (reviewer, choices, fixtures = reviewFixtures) => {
  const packet = createReviewPacket(fixtures);
  packet.reviewer = reviewer;
  packet.reviewedAt = "2026-11-30";
  for (const item of packet.fixtures) {
    for (const boundary of item.boundaries) {
      const label = choices[item.id]?.[boundary.offset];
      if (label) Object.assign(boundary, { label, reason: "Synthetic test reason" });
    }
  }
  return packet;
};

test("reconciliation separates consensus, disagreement and unknown coverage by locale", () => {
  const a = submission("reviewer-a", { development: { 1: "preferred", 2: "minor-disruption", 3: "acceptable" } });
  const b = submission("reviewer-b", { development: { 1: "preferred", 2: "major-disruption" } });
  const report = createReviewReport(reviewFixtures, [b, a]);
  assert.deepEqual(report, createReviewReport(reviewFixtures, [a, b]));
  assert.deepEqual(report.byLocale.ko, { boundaries: 3, atLeastOne: 3, multipleReviewers: 2, agreed: 1, adjudicated: 0, unresolved: 1, reviewed: 1 });
  assert.equal(report.byLocale.en.boundaries, 0);
  assert.deepEqual(report.records, [{ fixtureId: "development", locale: "ko", offset: 1, label: "preferred", status: "agreement", reviewers: ["reviewer-a", "reviewer-b"] }]);
  assert.equal(report.disagreements[0].offset, 2);
  assert.deepEqual(report.disagreements[0].votes.map(vote => vote.reviewer), ["reviewer-a", "reviewer-b"]);
  const decision = { fixtureId: "development", offset: 2, label: "major-disruption", adjudicator: "reviewer-c", reviewedAt: "2026-11-30", reason: "Synthetic reconciliation", votes: report.disagreements[0].votes };
  const reconciled = createReviewReport(reviewFixtures, [a, b], { adjudications: [decision] });
  assert.equal(reconciled.byLocale.ko.adjudicated, 1);
  assert.equal(reconciled.byLocale.ko.reviewed, 2);
  assert.equal(reconciled.disagreements.length, 0);
  assert.equal(reconciled.records[1].status, "adjudicated");
  assert.throws(() => createReviewReport(reviewFixtures, [a, b], { adjudications: [{ ...decision, votes: decision.votes.slice(0, 1) }] }), /Invalid or stale/);
  assert.throws(() => createReviewReport(reviewFixtures, [a, b], { adjudications: [{ ...decision, adjudicator: "reviewer-a" }] }), /Invalid or stale/);
  assert.throws(() => createReviewReport(reviewFixtures, [a, b], { adjudications: [decision, decision] }), /Invalid or stale/);
});

test("rejects stale source metadata, invalid offsets, reviewer duplication and unreviewed packet metadata", () => {
  const a = submission("reviewer-a", { development: { 1: "preferred" } });
  assert.throws(() => createReviewReport(reviewFixtures, [a, a]), /Duplicate reviewer/);
  assert.throws(() => createReviewReport(reviewFixtures, [createReviewPacket(reviewFixtures)]), /Invalid completed review packet/);
  for (const change of [
    packet => { packet.fixtures[0].text += "!"; },
    packet => { packet.fixtures[0].split = "holdout"; },
    packet => { packet.fixtures[0].locale = "en"; },
    packet => { packet.fixtures[0].boundaries[0].offset = 0; },
    packet => { packet.fixtures[0].boundaries[1].offset = packet.fixtures[0].boundaries[0].offset; },
    packet => { packet.fixtures[0].boundaries[0].label = "unknown"; },
    packet => { packet.fixtures[0].boundaries[0].reason = ""; },
    packet => { packet.fixtures[0].boundaries.pop(); },
    packet => { packet.reviewedAt = "2026-02-30"; },
  ]) {
    const copy = structuredClone(a);
    change(copy);
    assert.throws(() => createReviewReport(reviewFixtures, [copy]), TypeError);
  }
});

test("holdout annotations never enter the development report and need a frozen candidate identifier", () => {
  const a = submission("reviewer-a", { holdout: { 1: "preferred" } });
  const b = submission("reviewer-b", { holdout: { 1: "preferred" } });
  assert.equal(createReviewReport(reviewFixtures, [a, b]).records.length, 0);
  assert.throws(() => createReviewReport(reviewFixtures, [a, b], { split: "holdout" }), /frozen candidate/);
  assert.throws(() => createReviewReport(reviewFixtures, [a, b], { split: "holdout", candidate: "main" }), /frozen candidate/);
  const frozen = createReviewReport(reviewFixtures, [a, b], { split: "holdout", candidate: "a".repeat(40) });
  assert.deepEqual(frozen.records.map(record => record.fixtureId), ["holdout"]);
  assert.equal(frozen.byLocale.ko.boundaries, 0);
  assert.equal(frozen.byLocale.en.boundaries, 2);
  assert.equal(frozen.byLocale.en.reviewed, 1);
});

test("benchmark split and browser flags do not activate annotation import", () => {
  assert.deepEqual(parseBenchmarkArguments(["--holdout"]), { split: "holdout", browser: false, reviewArgs: [] });
  assert.deepEqual(parseBenchmarkArguments([]), parseBenchmarkArguments(["--holdout"]));
  assert.deepEqual(parseBenchmarkArguments(["--development", "--browser"]), { split: "development", browser: true, reviewArgs: [] });
  assert.deepEqual(parseBenchmarkArguments(["--holdout", "--packet=review.json"]).reviewArgs, ["--packet=review.json"]);
  assert.throws(() => parseBenchmarkArguments(["--development", "--holdout"]), /Choose one/);
  assert.throws(() => parseReviewArguments(["--unknown"]), /Unknown review argument/);
});

test("annotated holdout benchmark rejects a changed or dirty frozen checkout", () => {
  const candidate = "a".repeat(40);
  assert.doesNotThrow(() => assertFrozenCandidate(candidate, candidate + "\n", ""));
  assert.throws(() => assertFrozenCandidate(candidate, "b".repeat(40), ""), /clean frozen/);
  assert.throws(() => assertFrozenCandidate(candidate, candidate, " M src/core/wrap.ts"), /clean frozen/);
});
