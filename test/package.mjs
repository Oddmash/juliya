import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";

const manifest = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

test("published entrypoints exist and the tarball excludes development files", () => {
  const [pack] = JSON.parse(execFileSync("npm", ["pack", "--dry-run", "--ignore-scripts", "--json"], { encoding: "utf8" }));
  const files = new Set(pack.files.map(({ path }) => path));
  assert.equal(manifest.name, "@oddmash/juliya");
  assert.equal(pack.name, manifest.name);
  assert.equal(pack.version, manifest.version);
  for (const entry of Object.values(manifest.exports)) {
    assert.ok(files.has(entry.types.slice(2)));
    assert.ok(files.has(entry.import.slice(2)));
  }
  assert.ok(files.has("dist/juliya.schema.json"));
  assert.ok(files.has("README.md"));
  assert.ok(files.has("package.json"));
  assert.ok(files.has("LICENSE"));
  assert.ok(files.has("NOTICE.md"));
  assert.ok([...files].every((file) => file.startsWith("dist/") || /^(README\.md|NOTICE\.md|LICENSE(?:\..+)?|package\.json)$/.test(file)));
  assert.equal(manifest.publishConfig.access, "public");
  assert.equal(manifest.publishConfig.registry, "https://registry.npmjs.org/");
  assert.equal(Object.keys(manifest.dependencies ?? {}).length, 0);
});
