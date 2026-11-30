import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, firefox, webkit } from "playwright";
import { config } from "./app/mdx-matrix/config.mjs";

const origin = "http://127.0.0.1:4324";
const route = origin + "/mdx-matrix";
const fixture = JSON.parse(await readFile(new URL("./dist/mdx/owned.json", import.meta.url), "utf8"));
const css = await readFile(new URL("./app/mdx-matrix/matrix.css", import.meta.url), "utf8");
const artifactDirectory = await mkdtemp(join(tmpdir(), "juliya-mdx-artifact-"));
const repoRoot = fileURLToPath(new URL("../..", import.meta.url));
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", ".", "--hostname", "127.0.0.1", "--port", "4324"], {
  stdio: "inherit",
  env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
});
let browser;

const snapshot = root => ({
  html: root.innerHTML,
  text: root.textContent,
  protectedMarkup: [...root.querySelectorAll("pre, code, [data-juliya-ignore], [data-kind=unsupported]")].map(node => node.outerHTML),
  codeText: [...root.querySelectorAll("pre code")].map(node => node.textContent),
  links: [...root.querySelectorAll("a")].map(node => [node.getAttribute("href"), node.textContent]),
  languages: [...root.querySelectorAll("[lang]")].map(node => node.getAttribute("lang")),
  headings: root.querySelectorAll("h1,h2,h3").length,
  listCounts: ["ol", "ul", "ol ul", "li"].map(selector => root.querySelectorAll(selector).length),
  tableCounts: ["table", "thead", "tbody", "tr", "th", "td"].map(selector => root.querySelectorAll(selector).length),
  notes: root.querySelectorAll("[data-footnote-ref], [data-footnote-backref]").length,
  authoredBreaks: root.querySelectorAll("br:not([data-kowrap-break])").length,
  highlightedSpans: root.querySelectorAll("pre code .token").length,
  generated: root.querySelectorAll("br[data-kowrap-break]").length,
});
const assertPreserved = (before, after) => {
  for (const key of ["text", "protectedMarkup", "codeText", "links", "languages", "headings", "listCounts", "tableCounts", "notes", "authoredBreaks", "highlightedSpans"]) {
    assert.deepEqual(after[key], before[key], key);
  }
};
const settle = page => page.evaluate(async () => {
  await document.fonts.ready;
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))));
});
const assertFits = async page => {
  const measurements = await page.locator("#owned-article [lang], #owned-article [data-kind=nested]").evaluateAll(elements =>
    elements.map(element => ({ text: element.textContent, overflow: element.scrollWidth - element.clientWidth })));
  assert.ok(measurements.length >= 4);
  assert.ok(measurements.every(({ overflow }) => overflow <= 2), JSON.stringify(measurements));
};

try {
  const [pack] = JSON.parse(execFileSync("npm", ["pack", "--ignore-scripts", "--json", "--pack-destination", artifactDirectory], {
    cwd: repoRoot, encoding: "utf8",
  }));
  assert.equal(pack.name, "@oddmash/juliya");
  assert.ok(pack.files.some(({ path }) => path === "dist/dom/index.js"));
  execFileSync("tar", ["-xzf", join(artifactDirectory, pack.filename), "-C", artifactDirectory]);
  const dist = resolve(artifactDirectory, "package", "dist");
  let ready = false;
  for (let attempt = 0; attempt < 80; attempt++) {
    try {
      ready = (await fetch(route)).ok;
      if (ready) break;
    } catch { /* Retry local server startup. */ }
    if (server.exitCode !== null) throw new Error("Next.js server exited before the MDX test");
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  assert.ok(ready, "Next.js serves actual compiled MDX");

  for (const engine of [chromium, firefox, webkit]) {
    browser = await engine.launch();
    const disabled = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 800 } });
    const plain = await disabled.newPage();
    await plain.goto(route);
    const before = await plain.locator("#owned-article").evaluate(snapshot);
    assert.equal(before.generated, 0);
    assert.ok(before.headings >= 3 && before.listCounts.every(count => count > 0));
    assert.ok(before.tableCounts.every(count => count > 0) && before.notes >= 2);
    assert.ok(before.authoredBreaks > 0 && before.highlightedSpans >= 2);
    assert.deepEqual(before.codeText, [
      "const value = 42;\n  console.log(value);\n",
      'const indented = "preserve two spaces";\n  console.log(indented);\n',
      "const mdx = 5;\n  console.log(mdx);\n",
    ]);
    assert.ok(before.languages.includes("ko") && before.languages.includes("en") && before.languages.includes("ja") && before.languages.includes("zh-Hans"));
    assert.match(before.text, /actual compiled MDX expression is 5/);
    assert.equal(await plain.locator("#mdx-counter").textContent(), "Count: 0");
    const tableWidth = await plain.locator("#owned-article table").evaluate(table => table.getBoundingClientRect().width);
    await plain.setViewportSize({ width: 1200, height: 800 });
    assert.equal((await plain.locator("#owned-article").evaluate(snapshot)).html, before.html);
    assert.equal(await plain.locator("#owned-article br[data-kowrap-break]").count(), 0);
    await plain.locator("#other-route").click();
    await plain.waitForURL(origin + "/mdx-matrix/other");
    await plain.locator("#back-route").click();
    await plain.waitForURL(route);
    assert.equal((await plain.locator("#owned-article").evaluate(snapshot)).html, before.html);
    await disabled.close();

    const page = await browser.newPage({ viewport: { width: 320, height: 800 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    await page.goto(route);
    const article = page.locator("#owned-article");
    const nested = article.locator("[data-kind=nested]");
    const safe = article.locator("[data-kind=safe]");
    const markdown = article.locator("[data-source=markdown] > p").first();
    await nested.locator("br[data-kowrap-break]").first().waitFor({ state: "attached" });
    await markdown.locator("br[data-kowrap-break]").first().waitFor({ state: "attached" });
    await settle(page);
    const narrow = await nested.locator("br[data-kowrap-break]").count();
    assert.ok(narrow > 0);
    assert.match(await markdown.textContent(), /^Actual Markdown combines/);
    assert.equal(await markdown.locator("strong em").textContent(), "nested emphasis");
    assert.equal(await markdown.locator("a").getAttribute("href"), "#destination");
    assert.ok(await markdown.locator("br[data-kowrap-break]").count() > 0, "compiled Markdown prose must wrap");
    const table = await article.locator("table").evaluate(element => ({ width: element.getBoundingClientRect().width, overflow: element.scrollWidth - element.clientWidth }));
    assert.ok(Math.abs(table.width - tableWidth) <= 1 && table.overflow <= 2, JSON.stringify(table));
    assertPreserved(before, await article.evaluate(snapshot));
    await assertFits(page);
    const inlineCodeWraps = [];
    for (const width of [320, 390, 1200]) {
      await page.setViewportSize({ width, height: 800 });
      await settle(page);
      inlineCodeWraps.push(await safe.locator("br[data-kowrap-break]").count());
      assert.equal(await safe.locator("code br[data-kowrap-break]").count(), 0);
      assert.equal(await article.locator("pre br[data-kowrap-break], [data-juliya-ignore] br[data-kowrap-break], [data-kind=unsupported] br[data-kowrap-break]").count(), 0);
      assertPreserved(before, await article.evaluate(snapshot));
      await assertFits(page);
    }
    assert.ok(inlineCodeWraps.some(count => count > 0), "safe inline code does not categorically exclude a paragraph");
    assert.ok(await nested.locator("br[data-kowrap-break]").count() < narrow, "desktop resize reduces break count");
    await page.setViewportSize({ width: 320, height: 800 });
    await settle(page);
    const beforeFont = await nested.locator("br[data-kowrap-break]").count();
    await article.evaluate(element => { element.style.fontSize = "24px"; });
    await page.waitForFunction(beforeCount => document.querySelectorAll("#owned-article [data-kind=nested] br[data-kowrap-break]").length !== beforeCount, beforeFont);
    await article.evaluate(element => element.style.removeProperty("font-size"));
    await settle(page);
    const beforeFocusResize = await nested.locator("br[data-kowrap-break]").count();
    const selected = await nested.locator("a").evaluate(link => {
      const text = link.firstChild;
      link.focus();
      const selection = document.getSelection();
      selection.setBaseAndExtent(text, 0, text, 1);
      window.selectedMdxLink = link;
      window.selectedMdxText = text;
      return selection.toString();
    });
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.waitForFunction(beforeCount =>
      document.querySelectorAll("#owned-article [data-kind=nested] br[data-kowrap-break]").length !== beforeCount,
    beforeFocusResize);
    const focus = await page.evaluate(expected => {
      const selection = document.getSelection();
      const preserved = document.activeElement === window.selectedMdxLink &&
        selection.toString() === expected && selection.anchorNode === window.selectedMdxText;
      selection.removeAllRanges();
      return preserved;
    }, selected);
    assert.ok(focus && selected.length === 1, "focus and selection survive an actual break layout rewrite");
    const copiedCode = await article.locator("pre code").evaluateAll(elements =>
      elements.map(element => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return range.toString();
      }));
    assert.deepEqual(copiedCode, before.codeText, "native selection retains exact code copy text");
    await page.setViewportSize({ width: 320, height: 800 });
    await settle(page);
    await page.locator("#mdx-counter").click();
    assert.equal(await page.locator("#mdx-counter").textContent(), "Count: 1");
    await article.evaluate(root => { window.previousMdxArticle = root; });
    await page.locator("#toggle-scope").click();
    await page.waitForFunction(() => !window.previousMdxArticle.isConnected && !window.previousMdxArticle.querySelector("[data-kowrap-break]"));
    assert.equal(await page.evaluate(() => window.previousMdxArticle.innerHTML), before.html, "detached article restored on React cleanup");
    assert.equal((await article.evaluate(snapshot)).html, before.html);
    assert.equal(await page.locator("#mdx-counter").textContent(), "Count: 1");
    await page.locator("#toggle-scope").click();
    await nested.locator("br[data-kowrap-break]").first().waitFor({ state: "attached" });
    await page.locator("#mdx-counter").click();
    assert.equal(await page.locator("#mdx-counter").textContent(), "Count: 2");
    await article.evaluate(root => { window.previousMdxArticle = root; });
    await page.locator("#other-route").click();
    await page.waitForURL(origin + "/mdx-matrix/other");
    await page.waitForFunction(() => !window.previousMdxArticle.isConnected && !window.previousMdxArticle.querySelector("[data-kowrap-break]"));
    assert.equal(await page.evaluate(() => window.previousMdxArticle.innerHTML), before.html);
    await page.locator("#back-route").click();
    await page.waitForURL(route);
    await nested.locator("br[data-kowrap-break]").first().waitFor({ state: "attached" });
    assertPreserved(before, await article.evaluate(snapshot));
    assert.deepEqual(errors, [], "no hydration or navigation errors");
    await page.close();

    // Serve the actual packed artifact's modules, never the source tree.
    const artifact = await browser.newPage({ viewport: { width: 320, height: 800 } });
    await artifact.route(origin + "/__mdx-artifact-fixture", request => request.fulfill({
      contentType: "text/html; charset=utf-8",
      body: '<!doctype html><meta charset="utf-8"><style>' + css + '</style><article id="owned-article">' + fixture.html + "</article>",
    }));
    await artifact.route(origin + "/__mdx-artifact/**", async request => {
      const file = resolve(dist, new URL(request.request().url()).pathname.slice("/__mdx-artifact/".length));
      assert.ok(file.startsWith(dist + sep) && file.endsWith(".js"), "only fixture dist modules are served");
      await request.fulfill({ contentType: "text/javascript", body: await readFile(file) });
    });
    await artifact.goto(origin + "/__mdx-artifact-fixture");
    const packedArticle = artifact.locator("#owned-article");
    const packedBefore = await packedArticle.evaluate(snapshot);
    assert.equal(packedBefore.html, before.html);
    // The positive Markdown assertion below must distinguish the deliberately
    // excluded fixture from a scope covering both rendered input formats.
    await packedArticle.evaluate(async (root, cfg) => {
      const { mountJuliyaScope } = await import("/__mdx-artifact/dom/index.js");
      window.packedMdxScope = mountJuliyaScope(root, { ...cfg, exclude: ["[data-source=markdown]"] });
    }, config);
    await packedArticle.locator("[data-kind=nested] br[data-kowrap-break]").first().waitFor({ state: "attached" });
    assert.equal(await packedArticle.locator("[data-source=markdown] br[data-kowrap-break]").count(), 0);
    await artifact.evaluate(() => window.packedMdxScope.destroy());
    assert.equal((await packedArticle.evaluate(snapshot)).html, packedBefore.html);
    await packedArticle.evaluate(async (root, cfg) => {
      const { mountJuliyaScope } = await import("/__mdx-artifact/dom/index.js");
      window.packedMdxScope = mountJuliyaScope(root, cfg);
    }, config);
    await packedArticle.locator("[data-kind=nested] br[data-kowrap-break]").first().waitFor({ state: "attached" });
    await packedArticle.locator("[data-source=markdown] > p").first().locator("br[data-kowrap-break]").first().waitFor({ state: "attached" });
    assertPreserved(packedBefore, await packedArticle.evaluate(snapshot));
    await artifact.setViewportSize({ width: 1200, height: 800 });
    await settle(artifact);
    await artifact.evaluate(() => window.packedMdxScope.destroy());
    assert.equal((await packedArticle.evaluate(snapshot)).html, packedBefore.html, "packed artifact restores exact rendered markup");
    assert.equal(await packedArticle.locator("br[data-kowrap-break]").count(), 0);
    await artifact.close();
    console.log(`${engine.name()}: compiled Markdown/MDX, native fallback, packed artifact, hydration, navigation and restoration passed`);
    await browser.close();
    browser = undefined;
  }
} finally {
  await browser?.close();
  server.kill();
  await rm(artifactDirectory, { recursive: true, force: true });
}
