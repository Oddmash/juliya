import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const manifest = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

test("published entrypoints exist and the tarball excludes development files", () => {
  const [pack] = JSON.parse(execFileSync("npm", ["pack", "--dry-run", "--ignore-scripts", "--json"], { encoding: "utf8" }));
  const files = new Set(pack.files.map(({ path }) => path));
  assert.equal(manifest.name, "@oddmash/juliya");
  assert.equal(pack.name, manifest.name);
  assert.equal(pack.version, manifest.version);
  for (const entry of Object.values(manifest.exports)) {
    if (typeof entry === "string") { assert.ok(files.has(entry.slice(2))); continue; }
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

test("the installed npm tarball runs the consumer matrix in an isolated directory", { timeout: 360_000 }, () => {
  const root = new URL("../", import.meta.url);
  const directory = mkdtempSync(join(tmpdir(), "juliya-installed-"));
  const run = (command, args, cwd = directory) => execFileSync(command, args, {
    cwd, stdio: "inherit", env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
  });
  const copy = path => {
    const target = join(directory, path);
    mkdirSync(join(target, ".."), { recursive: true });
    cpSync(new URL(path, root), target, { recursive: true });
  };
  try {
    const [pack] = JSON.parse(execFileSync("npm", ["pack", "--ignore-scripts", "--json", "--pack-destination", directory], { encoding: "utf8" }));
    writeFileSync(join(directory, "package.json"), JSON.stringify({ private: true, type: "module" }));
    run("npm", ["install", "--offline", "--ignore-scripts", "--no-save", "--no-audit", "--no-fund", "--package-lock=false", "--omit=peer", join(directory, pack.filename)]);
    const modules = join(directory, "node_modules");
    const installed = join(modules, "@oddmash", "juliya");
    assert.ok(lstatSync(installed).isDirectory() && !lstatSync(installed).isSymbolicLink());
    const consumerManifest = JSON.parse(readFileSync(join(installed, "package.json"), "utf8"));
    assert.equal(consumerManifest.version, manifest.version);
    assert.deepEqual(consumerManifest.exports, manifest.exports);
    const schema = JSON.parse(readFileSync(join(installed, "dist", "juliya.schema.json"), "utf8"));
    assert.ok(schema.properties.locale && schema.properties.include);
    assert.match(readFileSync(join(installed, "dist", "fallback.css"), "utf8"), /data-juliya-hard-break/);
    for (const [fixture, dependencies] of [
      ["next-app", ["next", "react", "react-dom", "jsdom", "playwright"]],
      ["framework-app", ["vue", "svelte"]],
    ]) {
      for (const dependency of dependencies) {
        symlinkSync(realpathSync(fileURLToPath(new URL(`test/${fixture}/node_modules/${dependency}`, root))), join(modules, dependency), "junction");
      }
    }
    writeFileSync(join(directory, "entrypoints.mjs"), `import assert from "node:assert/strict";\nconst entries = ${JSON.stringify(Object.keys(manifest.exports).filter(entry => entry !== "./fallback.css"))};\nconst imported = new Map(await Promise.all(entries.map(async entry => [entry, await import(${JSON.stringify(manifest.name)} + entry.slice(1))])));\nfor (const locale of ["ko", "en", "ja", "zh"]) assert.equal(typeof imported.get("./" + locale).wrap, "function");\nassert.equal(imported.get("./browser").mountJuliya, imported.get("./dom").mountJuliya);\nassert.equal(imported.get("./react").WrapText, imported.get("./react").JuliyaText);\nassert.equal(imported.get("./react").useKowrap, imported.get("./react").useJuliya);\nassert.equal(imported.get("./react/server").SentenceText, imported.get("./react/server").JuliyaSentenceText);\n`);
    run(process.execPath, ["entrypoints.mjs"]);
    for (const path of [
      "test/next-app/hydration.test.mjs", "test/next-app/adapters.test.mjs", "test/next-app/browser.mjs",
      "test/next-app/app/layout.js", "test/next-app/app/page.js", "test/next-app/app/dynamic",
      "test/framework-app/dom.mjs", "test/framework-app/vue.test.mjs", "test/framework-app/svelte.test.mjs",
      "test/fixtures/portfolio-prose.mjs", "site/app/fonts/geist-mono-ascii.woff2",
    ]) copy(path);
    const next = join(directory, "test", "next-app");
    const frameworks = join(directory, "test", "framework-app");
    for (const fixture of [next, frameworks]) symlinkSync(modules, join(fixture, "node_modules"), "junction");
    symlinkSync(join(installed, "dist"), join(directory, "dist"), "junction");
    run(process.execPath, ["--test", "hydration.test.mjs", "adapters.test.mjs"], next);
    run(process.execPath, ["--conditions=browser", "--test", "vue.test.mjs", "svelte.test.mjs"], frameworks);
    run(process.execPath, ["node_modules/next/dist/bin/next", "build", "--webpack"], next);
    run(process.execPath, ["browser.mjs"], next);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
