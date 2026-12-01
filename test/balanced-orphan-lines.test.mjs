import test from "node:test";
import assert from "node:assert/strict";
import { wrap } from "@oddmash/juliya";

const text = "Start with your team today";
const glyphs = { " ": 7.16, S: 23.11, a: 20.04, d: 21.44, e: 20.43, h: 20.63, i: 9.02, m: 30.79, o: 20.87, r: 14.07, t: 14.78, u: 20.5, w: 29, y: 19.75 };
const measure = value => [...value].reduce((sum, character) => sum + glyphs[character], 0);

test("balanced English headings avoid feasible single-word edge lines", () => {
  for (const options of [
    { width: 343, measure },
    ...[20, 21, 22].map(width => ({ width, measure: value => value.length })),
  ]) {
    const run = { ...options, locale: "en" };
    const lines = wrap(text, run);
    assert.equal(lines.length, 2);
    assert.equal(lines.length, wrap(text, { ...run, strategy: "greedy" }).length);
    assert.ok(lines.every(line => line.text.trim().split(/\s+/u).length >= 2));
    assert.ok(lines.every(line => line.width <= run.width));
    assert.equal(lines.map(line => line.text + line.breakAfter).join(""), text);
  }
});

test("does not add lines when a single-word edge is unavoidable", () => {
  const input = "One two three";
  const options = { width: 7, measure: value => value.length, locale: "en" };
  const lines = wrap(input, options);
  assert.equal(lines.length, 2);
  assert.equal(lines.length, wrap(input, { ...options, strategy: "greedy" }).length);
  assert.equal(lines.map(line => line.text + line.breakAfter).join(""), input);
});

test("standalone symbols do not mask a single-word English edge", () => {
  const input = "Start with your team today ✨";
  const options = { locale: "en", width: 22, measure: value => [...value].length };
  const lines = wrap(input, options);
  assert.equal(lines.length, 2);
  assert.ok(lines.every(line => line.text.trim().split(/\s+/u).filter(token => /[\p{L}\p{N}]/u.test(token)).length >= 2));
  assert.equal(lines.map(line => line.text + line.breakAfter).join(""), input);
});
