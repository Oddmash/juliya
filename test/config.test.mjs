import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { defineConfig, parseConfig, resolveJuliyaDefaults, resolveJuliyaRules } from "@oddmash/juliya";

test("configuration validates JSON and resolves ordered overrides without shared state", () => {
  const input = { locale: "ko", strategy: "balanced", include: ["p"], rules: [{ selector: ".article", strategy: "greedy" }, { selector: ".english", locale: "en" }] };
  const config = defineConfig(input);
  assert.deepEqual(config, input);
  assert.notEqual(config.rules, input.rules);
  assert.deepEqual(resolveJuliyaRules(config, () => true), { locale: "en", strategy: "greedy" });
  assert.deepEqual(resolveJuliyaDefaults(config, { locale: "ja", breakLongWords: false }, { locale: undefined }), { locale: "ja", strategy: "balanced", breakLongWords: false });
  assert.equal(config.locale, "ko");
});

test("invalid config reports the exact path", () => {
  for (const [input, path] of [
    [{ locale: "fr" }, "$.locale"],
    [{ rules: [{ selector: " " }] }, "$.rules[0].selector"],
    [{ include: [1] }, "$.include[0]"],
    [{ strategy: "unknown" }, "$.strategy"],
    [{ breakLongWords: "false" }, "$.breakLongWords"],
    [{ extra: true }, "$.extra"],
  ]) assert.throws(() => parseConfig(input), error => error instanceof TypeError && error.message.includes(path));
});

test("missing array entries are rejected at their precise paths", () => {
  for (const key of ["include", "exclude", "rules"]) {
    const values = Array(1);
    assert.throws(() => defineConfig({ [key]: values }), error => error instanceof TypeError && error.message.includes(`$.${key}[0]`));
  }
});

test("published schema matches config options", () => {
  const schema = JSON.parse(readFileSync(new URL("../dist/juliya.schema.json", import.meta.url), "utf8"));
  for (const locale of schema.properties.locale.enum) assert.doesNotThrow(() => parseConfig({ locale }));
  assert.deepEqual(schema.properties.strategy.enum, ["balanced", "greedy"]);
});

test("provider defaults are isolated and explicit options override nested defaults", async () => {
  const { createElement: h } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { JuliyaProvider, JuliyaText } = await import("@oddmash/juliya/react");
  const render = (locale) => renderToStaticMarkup(h(JuliyaProvider, { config: parseConfig({ locale, breakLongWords: false }) }, h(JuliyaProvider, { strategy: "greedy" }, h(JuliyaText, null, "Text"), h(JuliyaText, { locale: "ja", breakLongWords: true }, "Text"))));
  const first = render("en");
  assert.match(first, /lang="en"/);
  assert.match(first, /lang="en"[^>]*data-juliya-fallback="react-no-break"/);
  assert.match(first, /lang="ja"/);
  assert.match(first, /lang="ja"[^>]*data-juliya-fallback="react"/);
  assert.doesNotMatch(first, /style=/);
  assert.doesNotMatch(render("zh"), /lang="en"/);
});
