import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { assertBlobHashes, runAssistedAudit, validateAssistedRecords } from "./corpus/assisted-audit.mjs";

const readJson = name => JSON.parse(readFileSync(new URL("./corpus/" + name, import.meta.url), "utf8"));
const fixtures = readJson("fixtures.json");

test("model-assisted audit labels cover all fixtures separately from independent packets", () => {
  for (const [split, count] of [["development", 112], ["holdout", 80]]) {
    const manifest = readJson("assisted-" + split + ".json");
    const records = validateAssistedRecords(fixtures, manifest, split);
    assert.equal(records.length, count);
    assert.equal(manifest.kind, "model-assisted");
    assert.equal(manifest.reviewer, "chatgpt-assisted-audit");
    assert.ok(!Object.hasOwn(manifest, "fixtures"));
    for (const fixture of fixtures.filter(item => item.split === split)) {
      assert.equal(records.filter(item => item.fixtureId === fixture.id).length, 4);
    }
  }
});

test("model-assisted audit rejects inconsistent context, split and duplicated offsets", () => {
  const manifest = readJson("assisted-development.json");
  for (const change of [
    copy => { copy.kind = "human-gold"; },
    copy => { copy.split = "holdout"; },
    copy => { copy.candidate = "main"; },
    copy => { copy.records[0].offset++; },
    copy => { copy.records[0].context = "absent|text"; },
    copy => { copy.records[0].reason = ""; },
    copy => { copy.records.push(copy.records[0]); },
    copy => { copy.records.shift(); },
    copy => { copy.records = copy.records.filter(item => item.fixtureId !== copy.records[0].fixtureId); },
  ]) {
    const copy = structuredClone(manifest);
    change(copy);
    assert.throws(() => validateAssistedRecords(fixtures, copy, "development"), TypeError);
  }
});

test("frozen audit rejects substituted executable bytes", () => {
  const expected = { "dist/core/wrap.js": "ce013625030ba8dba906f756967f9e9ca394464a" };
  assert.doesNotThrow(() => assertBlobHashes(expected, () => Buffer.from("hello\n")));
  assert.throws(() => assertBlobHashes(expected, () => Buffer.from("different\n")), /Frozen core differs: dist\/core\/wrap.js/);
});

test("frozen audit rejects invalid split before loading the engine", async () => {
  await assert.rejects(runAssistedAudit("main"), /Invalid split/);
});
