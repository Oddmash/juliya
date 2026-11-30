import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createReviewPacket } from "./corpus/review-packet.mjs";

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
