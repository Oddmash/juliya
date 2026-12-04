import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { chromium, firefox, webkit } from "playwright";
import { portfolioCorpus } from "../fixtures/portfolio-prose.mjs";

const origin = "http://127.0.0.1:4319";
const server = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "start",
    ".",
    "--hostname",
    "127.0.0.1",
    "--port",
    "4319",
  ],
  { stdio: "inherit", env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" } },
);
let browser;
try {
  let response;
  for (let i = 0; i < 60; i++) {
    try {
      response = await fetch(origin);
      if (response.ok) break;
    } catch {}
    if (server.exitCode !== null) throw new Error("Next.js server exited");
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  assert.ok(response?.ok, "Next.js server is ready");
  assert.match(
    await response.text(),
    /오늘은 모든 사람이 함께 자연스러운 한국어 줄바꿈/,
  );
  const dynamic = await fetch(`${origin}/dynamic`);
  assert.ok(dynamic.ok);
  assert.match(
    await dynamic.text(),
    /오늘은 모든 사람이 함께 자연스러운 한국어 줄바꿈/,
  );
  for (const engine of [chromium, firefox, webkit]) {
    browser = await engine.launch();
    const page = await browser.newPage({
      viewport: { width: 340, height: 800 },
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.goto(origin);
    await page.locator("#title br").first().waitFor({ state: "attached" });
    const consumerStyles = await page.evaluate(() => {
      const title = document.querySelector("#title");
      const stylesheet = document.createElement("style");
      stylesheet.textContent = ".juliya-consumer-test { display:inline-block; word-break:normal; text-wrap:balance; }";
      document.head.append(stylesheet);
      title.classList.add("juliya-consumer-test");
      const read = () => {
        const computed = getComputedStyle(title);
        return { display: computed.display, wordBreak: computed.wordBreak, textWrap: computed.textWrap };
      };
      const direct = read();
      stylesheet.textContent = "@layer juliya-consumer-test { .juliya-consumer-test { display:inline-block; word-break:normal; text-wrap:balance; } }";
      const layered = read();
      title.classList.remove("juliya-consumer-test");
      stylesheet.remove();
      return { direct, layered };
    });
    assert.deepEqual(consumerStyles.direct, { display: "inline-block", wordBreak: "normal", textWrap: "balance" });
    assert.deepEqual(consumerStyles.layered, consumerStyles.direct);
    const firstPaint = await browser.newPage({ javaScriptEnabled: false });
    try {
      await firstPaint.goto(origin);
      const beforeHydration = await firstPaint.locator("#hard-break-fixture").evaluate(element => ({
        text: element.textContent, height: element.getBoundingClientRect().height,
      }));
      assert.equal(beforeHydration.text, "A\nB");
      assert.ok(beforeHydration.height >= 39, "literal source break is visible without hydration");
    } finally { await firstPaint.close(); }
    const hardBreak = await page.locator("#hard-break-fixture").evaluate(element => {
      const style = document.createElement("style");
      style.textContent = ".hard-break-fixture { white-space: normal; }";
      document.head.append(style);
      const result = { text: element.textContent, height: element.getBoundingClientRect().height, whiteSpace: getComputedStyle(element).whiteSpace };
      style.remove();
      return result;
    });
    assert.equal(hardBreak.text, "A\nB");
    assert.equal(hardBreak.whiteSpace, "normal");
    assert.ok(hardBreak.height >= 39);
    const narrow = await page.locator("#title br").count();
    assert.equal(
      await page.locator("#title").textContent(),
      "오늘은 모든 사람이 함께 자연스러운 한국어 줄바꿈을 경험할 수 있습니다.",
    );
    assert.ok(
      await page
        .locator("#title")
        .evaluate((element) => element.scrollWidth <= element.clientWidth + 1),
    );
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.waitForFunction(
      (before) => document.querySelectorAll("#title br").length < before,
      narrow,
    );
    await page.goto(`${origin}/dynamic`);
    await page.setViewportSize({ width: 340, height: 800 });
    const title = page.locator("#title");
    await title.locator("br").first().waitFor({ state: "attached" });
    for (const [fontFamily, fontSize] of [
      ["Arial, sans-serif", 17],
      ["serif", 23],
      ["monospace", 19],
    ]) {
      const natural = await title.evaluate(
        async (element, { fontFamily, fontSize }) => {
          Object.assign(element.style, {
            fontFamily,
            fontSize: `${fontSize}px`,
            boxSizing: "border-box",
            padding: "0 5.25px",
            border: "1px solid",
          });
          await document.fonts.ready;
          const sample = element.cloneNode(false);
          sample.removeAttribute("id");
          sample.textContent = element.textContent;
          Object.assign(sample.style, {
            position: "absolute",
            width: "max-content",
            whiteSpace: "nowrap",
            visibility: "hidden",
          });
          element.after(sample);
          const width = sample.getBoundingClientRect().width;
          sample.remove();
          element.style.width = `${width + 0.2}px`;
          return width;
        },
        { fontFamily, fontSize },
      );
      await page.waitForFunction(() => !document.querySelector("#title br"));
      await title.evaluate((element, width) => {
        element.style.width = `${width - 2}px`;
      }, natural);
      await title.locator("br").first().waitFor({ state: "attached" });
    }
    const prose = page.locator("[data-prose]");
    assert.equal(await prose.count(), portfolioCorpus.length);
    const comparison = [];
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      });
      for (let index = 0; index < portfolioCorpus.length; index++) {
        const paragraph = prose.nth(index);
        assert.equal(await paragraph.textContent(), portfolioCorpus[index]);
        const result = await paragraph.evaluate((element) => {
          const style = getComputedStyle(element);
          const copy = element.cloneNode(false);
          copy.removeAttribute("data-prose");
          copy.textContent = element.textContent;
          Object.assign(copy.style, { whiteSpace: "pre-wrap", wordBreak: "keep-all", overflowWrap: "anywhere", position: "absolute", visibility: "hidden", width: style.width });
          element.after(copy);
          const lineHeight = Number.parseFloat(style.lineHeight);
          const cssLines = Math.round(copy.getBoundingClientRect().height / lineHeight);
          copy.remove();
          return { lines: Math.round(element.getBoundingClientRect().height / lineHeight), cssLines, breaks: element.querySelectorAll("br").length, overflow: element.scrollWidth - element.clientWidth };
        });
        assert.ok(result.overflow <= 1, `Prose overflow at ${width}px: ${index}`);
        comparison.push({ width, index, ...result });
      }
    }
    assert.ok(comparison.some(({ breaks }) => breaks > 0));
    console.log(`${engine.name()}: ${comparison.length} portfolio prose samples, CSS lines=${comparison.reduce((sum, sample) => sum + sample.cssLines, 0)}, Kowrap lines=${comparison.reduce((sum, sample) => sum + sample.lines, 0)}`);
    await page.route(`${origin}/__juliya-inline-test`, (route) => route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: '<!doctype html><meta charset="utf-8"><p id="inline" style="width: 140px; font: 20px Arial; word-break: keep-all">읽기 좋은 <strong>한국어 줄바꿈</strong>을 경험해 보세요.<br>문서의 내용을 읽어 보세요.</p><p id="font" style="width: 240px; font: 20px Arial">Typography and line breaking for readable Korean 한국어 documents.</p><div id="after-font">After text</div>',
    }));
    await page.route(`${origin}/__juliya-dist/**`, async (route) => {
      const path = new URL(route.request().url()).pathname.slice("/__juliya-dist/".length);
      await route.fulfill({
        contentType: path.endsWith(".css") ? "text/css" : "text/javascript",
        body: await readFile(new URL(`../../dist/${path}`, import.meta.url)),
      });
    });
    let releaseFont;
    const fontGate = new Promise((resolve) => { releaseFont = resolve; });
    await page.route(`${origin}/__juliya-slow-font.woff2`, async (route) => {
      await fontGate;
      await route.fulfill({
        contentType: "font/woff2",
        body: await readFile(new URL("../../site/app/fonts/geist-mono-ascii.woff2", import.meta.url)),
      });
    });
    await page.route(`${origin}/__juliya-csp-test`, route => route.fulfill({
      contentType: "text/html; charset=utf-8",
      headers: { "Content-Security-Policy": "default-src 'self'; style-src 'self'; script-src 'self'" },
      body: '<!doctype html><link rel="stylesheet" data-juliya-fallback-styles href="/__juliya-dist/fallback.css"><p id="csp">Text</p>',
    }));
    await page.goto(`${origin}/__juliya-csp-test`);
    const csp = await page.evaluate(async () => {
      const { mountKowrap } = await import("/__juliya-dist/dom/index.js");
      const target = document.querySelector("#csp");
      const controller = mountKowrap(target, { text: "A\nB" });
      const result = { whiteSpace: getComputedStyle(target).whiteSpace, wordBreak: getComputedStyle(target).wordBreak, text: target.textContent };
      controller.destroy();
      return { ...result, external: !!document.querySelector("link[data-juliya-fallback-styles]"), inline: !!document.querySelector("style[data-juliya-fallback-styles]") };
    });
    assert.deepEqual(csp, { whiteSpace: "pre-wrap", wordBreak: "keep-all", text: "A\nB", external: true, inline: false });
    await page.goto(`${origin}/__juliya-inline-test`);
    const shadow = await page.evaluate(async () => {
      const { mountKowrap } = await import("/__juliya-dist/dom/index.js");
      const host = document.createElement("div");
      document.body.append(host);
      const root = host.attachShadow({ mode: "open" });
      const target = document.createElement("p");
      root.append(target);
      const controller = mountKowrap(target, { text: "Shadow text" });
      const result = { whiteSpace: getComputedStyle(target).whiteSpace, wordBreak: getComputedStyle(target).wordBreak, installed: !!root.querySelector("style[data-juliya-fallback-styles]") };
      controller.destroy();
      const removed = !root.querySelector("style[data-juliya-fallback-styles]");
      host.remove();
      return { ...result, removed };
    });
    assert.deepEqual(shadow, { whiteSpace: "pre-wrap", wordBreak: "keep-all", installed: true, removed: true });
    const adverbial = await page.evaluate(async () => {
      const { wrap } = await import("/__juliya-dist/index.js");
      const text = "제목이 한 줄에 안 들어가는 건 괜찮습니다. 그런데 줄 끝에 단어가 어색하게 끊기거나 마지막 줄에 몇 글자만 남으면 같은 제목도 읽기 어렵습니다.";
      await document.fonts.ready;
      const context = document.createElement("canvas").getContext("2d");
      const results = [];
      for (const font of ["16px sans-serif", "18px serif", "20px sans-serif"]) {
        context.font = font;
        const measure = (value) => context.measureText(value).width;
        for (const width of [320, 390, 693, 900]) {
          const lines = wrap(text, { width, measure, locale: "ko" });
          const greedy = wrap(text, { width, measure, locale: "ko", strategy: "greedy" });
          results.push({
            font, width,
            restored: lines.map(line => line.text + line.breakAfter).join("") === text,
            fits: lines.every(line => line.width <= width),
            lineBudget: lines.length <= greedy.length,
            pairFits: Math.max(measure(text.slice(0, text.indexOf("어색하게")).trimEnd()), measure(text.slice(text.indexOf("어색하게")))) <= width,
            paired: lines.some(line => line.text.includes("어색하게 끊기거나")),
          });
        }
      }
      return results;
    });
    for (const sample of adverbial) {
      assert.ok(sample.restored && sample.fits && sample.lineBudget, JSON.stringify(sample));
      if (sample.width === 693 && sample.pairFits) assert.ok(sample.paired, JSON.stringify(sample));
    }
    const inline = await page.evaluate(async () => {
      const { mountKowrap } = await import("/__juliya-dist/dom/index.js");
      const element = document.querySelector("#inline");
      const text = element.textContent;
      const strong = element.querySelector("strong");
      const manual = element.querySelector("br");
      const frames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await frames();
      const controller = mountKowrap(element, { inline: true, locale: "ko" });
      await document.fonts.ready;
      await frames();
      const generated = [...element.querySelectorAll("[data-kowrap-break]")];
      const records = new MutationObserver(() => {});
      records.observe(element, { childList: true, characterData: true, subtree: true });
      const selection = document.getSelection();
      const selectedNode = element.firstChild;
      selection.setBaseAndExtent(selectedNode, 0, selectedNode, 1);
      const selected = selection.toString();
      const textMutations = () => records.takeRecords().filter((record) => record.type === "characterData" || [...record.addedNodes, ...record.removedNodes].some((node) => node.nodeType === Node.TEXT_NODE)).length;
      controller.refresh();
      const refreshMutations = textMutations();
      const metadata = {};
      metadata.self = metadata;
      controller.update({ inline: true, locale: "ko", metadata });
      const updateMutations = textMutations();
      const selectionPreserved = selection.anchorNode === selectedNode && selection.toString() === selected;
      selection.removeAllRanges();
      element.style.minHeight = "400px";
      await frames();
      const stable = generated.every((node) => node.isConnected);
      element.style.minHeight = "";
      await frames();
      const stylesheet = document.createElement("style");
      stylesheet.textContent = "body[data-large] #inline strong { font-size: 48px; }";
      document.head.append(stylesheet);
      const originalHeight = element.clientHeight;
      document.body.setAttribute("data-large", "");
      await frames();
      const descendantChanged = element.clientHeight > originalHeight && generated.some((node) => !node.isConnected);
      document.body.removeAttribute("data-large");
      stylesheet.remove();
      element.style.width = "800px";
      await frames();
      const wide = element.querySelectorAll("[data-kowrap-break]").length;
      controller.destroy();
      records.disconnect();
      return { count: generated.length, refreshMutations, updateMutations, selectionPreserved, descendantChanged, stable, wide, preserved: element.textContent === text && element.querySelector("strong") === strong && element.querySelector("br") === manual };
    });
    assert.ok(inline.count > 0);
    assert.equal(inline.refreshMutations, 0);
    assert.equal(inline.updateMutations, 0);
    assert.ok(inline.stable);
    assert.ok(inline.selectionPreserved);
    assert.ok(inline.descendantChanged);
    assert.ok(inline.wide < inline.count);
    assert.ok(inline.preserved);
    const responsiveInline = await page.evaluate(async () => {
      const { mountJuliya } = await import("/__juliya-dist/dom/index.js");
      const frame = document.createElement("div");
      frame.innerHTML = '<p style="width: 20ch; font: 20px/30px monospace">The <code style="padding-inline: 5ch">YYYY</code> token belongs to the next event and is available now.</p>';
      document.body.append(frame);
      const paragraph = frame.querySelector("p");
      const code = paragraph.querySelector("code");
      const controller = mountJuliya(paragraph, { inline: true, locale: "en", strategy: "greedy", protectInlineCode: true });
      const firstBreak = paragraph.querySelector("[data-kowrap-break]");
      const firstLine = document.createRange();
      firstLine.setStart(paragraph, 0);
      if (firstBreak) firstLine.setEndBefore(firstBreak);
      const line = firstLine.toString().trim();
      const sameCode = paragraph.querySelector("code") === code;
      controller.destroy();

      const selections = document.createElement("p");
      selections.style.cssText = "width: 20ch; font: 20px/30px monospace";
      let constructed = 0;
      customElements.define("juliya-test-decoration", class extends HTMLElement {
        constructor() {
          super();
          constructed++;
        }
      });
      selections.append("The selected text must remain the same when ", document.createElement("juliya-test-decoration"), "this sentence is laid out again.");
      frame.append(selections);
      const mounted = mountJuliya(selections, { inline: true, locale: "en" });
      const first = selections.firstChild;
      const last = selections.lastChild;
      const split = selections.querySelectorAll("[data-kowrap-break]").length > 0 && first !== last;
      const selection = document.getSelection();
      const read = () => {
        const range = selection.getRangeAt(0);
        return {
          text: range.toString(),
          backward: selection.focusNode === range.startContainer && selection.focusOffset === range.startOffset,
        };
      };
      selection.setBaseAndExtent(last, last.length - 1, first, 2);
      const before = read();
      selections.style.width = "80ch";
      mounted.refresh();
      const after = read();
      const restored = !selections.querySelector("[data-kowrap-break]");
      mounted.destroy();
      selection.removeAllRanges();
      const cloned = document.createElement("p");
      cloned.style.cssText = "width: 17ch; font: 20px/30px monospace";
      cloned.innerHTML = '<span style="padding-inline: 3ch; -webkit-box-decoration-break: clone; box-decoration-break: clone">alpha bravo cider delta eagle fable grape hazel</span>';
      frame.append(cloned);
      const mountedClone = mountJuliya(cloned, { inline: true, locale: "en", strategy: "greedy" });
      const fragments = cloned.firstChild.innerHTML.split(/<br[^>]*>/).map(fragment => fragment.trim());
      mountedClone.destroy();

      const decoratedEmpty = document.createElement("p");
      decoratedEmpty.style.cssText = "width: 20ch; font: 20px/30px monospace";
      decoratedEmpty.innerHTML = '<span style="padding-inline: 4ch"></span>alpha bravo cider delta eagle fable grape';
      frame.append(decoratedEmpty);
      const mountedEmpty = mountJuliya(decoratedEmpty, { inline: true, locale: "en", strategy: "greedy" });
      const emptyLine = document.createRange();
      emptyLine.setStart(decoratedEmpty, 0);
      emptyLine.setEndBefore(decoratedEmpty.querySelector("[data-kowrap-break]"));
      const emptyLineText = emptyLine.toString().trim();
      mountedEmpty.destroy();

      const plain = document.createElement("p");
      plain.style.cssText = decoratedEmpty.style.cssText;
      plain.textContent = decoratedEmpty.textContent;
      const hidden = plain.cloneNode(true);
      hidden.insertAdjacentHTML("afterbegin", '<span style="display: none"><span style="padding-inline: 4ch"></span></span>');
      frame.append(plain, hidden);
      const greedy = { inline: true, locale: "en", strategy: "greedy" };
      const mountedPlain = mountJuliya(plain, greedy);
      const mountedHidden = mountJuliya(hidden, greedy);
      const breakPositions = element => [...element.querySelectorAll("[data-kowrap-break]")].map(br => {
        const range = document.createRange();
        range.setStart(element, 0);
        range.setEndBefore(br);
        return range.toString().length;
      });
      const plainBreaks = breakPositions(plain);
      const hiddenBreaks = breakPositions(hidden);
      hidden.firstChild.style.display = "inline";
      mountedHidden.refresh();
      const visibleBreaks = breakPositions(hidden);
      mountedPlain.destroy();
      mountedHidden.destroy();

      const withImage = document.createElement("p");
      withImage.style.cssText = "width: 20ch; font: 20px/30px monospace";
      withImage.innerHTML = 'The first phrase can be selected with an inline image. <img width="12" height="12" alt=""> The next phrase follows the image.';
      frame.append(withImage);
      const mountedImage = mountJuliya(withImage, { inline: true, locale: "en", forcedBreaks: [10] });
      const image = withImage.querySelector("img");
      const imageBoundary = () => [...withImage.childNodes].indexOf(image) + 1;
      const oldBoundary = imageBoundary();
      selection.setBaseAndExtent(withImage.firstChild, 2, withImage, oldBoundary);
      withImage.style.width = "100ch";
      mountedImage.update({ inline: true, locale: "en" });
      const heldImage = imageBoundary() !== oldBoundary && selection.focusNode === withImage &&
        selection.focusOffset === imageBoundary() && Boolean(selection.getRangeAt(0).cloneContents().querySelector("img"));
      mountedImage.destroy();
      selection.removeAllRanges();
      frame.remove();
      return { line, sameCode, split, before, after, restored, constructed, fragments, emptyLineText, plainBreaks, hiddenBreaks, visibleBreaks, heldImage };
    });
    assert.equal(responsiveInline.line, "The YYYY");
    assert.ok(responsiveInline.sameCode && responsiveInline.split && responsiveInline.restored);
    assert.ok(responsiveInline.before.backward);
    assert.deepEqual(responsiveInline.after, responsiveInline.before);
    assert.equal(responsiveInline.constructed, 1, "reflow must not construct author custom elements");
    assert.ok(responsiveInline.fragments.length >= 3);
    assert.ok(responsiveInline.fragments.every(fragment => fragment.length <= 11), JSON.stringify(responsiveInline.fragments));
    assert.equal(responsiveInline.emptyLineText, "alpha bravo");
    assert.ok(responsiveInline.plainBreaks.length > 0);
    assert.deepEqual(responsiveInline.hiddenBreaks, responsiveInline.plainBreaks);
    assert.notDeepEqual(responsiveInline.visibleBreaks, responsiveInline.plainBreaks);
    assert.ok(responsiveInline.heldImage, "reflow must keep the inline image in the selection");

    const scoped = await page.evaluate(async () => {
      const { mountJuliyaScope } = await import("/__juliya-dist/dom/index.js");
      const root = document.createElement("article");
      root.innerHTML = '<p style="width: 140px; font: 20px Arial">읽기 좋은 <a href="#docs">한국어 줄바꿈</a>과 자연스러운 문장을 만나세요.</p><p data-juliya-ignore>Ignored</p><button data-juliya>Button</button>';
      document.body.append(root);
      const paragraph = root.querySelector("p");
      const original = paragraph.innerHTML;
      const link = paragraph.querySelector("a");
      let clicks = 0;
      link.addEventListener("click", event => { event.preventDefault(); clicks++; });
      const scope = mountJuliyaScope(root, { include: ["p"], locale: "ko" });
      const frames = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await document.fonts.ready;
      await frames();
      const narrow = paragraph.querySelectorAll("br[data-kowrap-break]").length;
      link.focus();
      const selection = document.getSelection();
      selection.setBaseAndExtent(paragraph.firstChild, 0, paragraph.firstChild, 1);
      const selected = selection.toString();
      scope.refresh();
      const preserved = document.activeElement === link && selection.toString() === selected && paragraph.querySelector("a") === link;
      selection.removeAllRanges();
      link.click();
      paragraph.style.width = "800px";
      await frames();
      const wide = paragraph.querySelectorAll("br[data-kowrap-break]").length;
      const dynamic = document.createElement("p");
      dynamic.textContent = "새 문장을 추가합니다.";
      root.append(dynamic);
      await frames();
      const added = getComputedStyle(dynamic).whiteSpace === "pre-wrap";
      const ignored = root.querySelector("[data-juliya-ignore]").style.whiteSpace === "" && root.querySelector("button").style.whiteSpace === "";
      scope.destroy();
      const restored = paragraph.innerHTML === original && paragraph.querySelector("a") === link && !dynamic.hasAttribute("data-juliya-fallback");
      root.remove();
      return { narrow, wide, preserved, clicks, added, ignored, restored };
    });
    assert.ok(scoped.narrow > 0 && scoped.wide < scoped.narrow, JSON.stringify(scoped));
    assert.ok(scoped.preserved && scoped.clicks === 1 && scoped.added && scoped.ignored && scoped.restored, JSON.stringify(scoped));
    await page.setViewportSize({ width: 1000, height: 800 });
    await page.evaluate(async () => {
      const { mountJuliyaScope } = await import("/__juliya-dist/dom/index.js");
      const style = document.createElement("style");
      style.textContent = "#css-scope { --juliya-break-long-words: false; --juliya-locale: en; } @media (max-width: 600px) { #css-scope { --juliya-break-long-words: true; --juliya-locale: ko; } }";
      document.head.append(style);
      const root = document.createElement("article");
      root.id = "css-scope";
      root.innerHTML = '<p style="width: 140px">A long Korean 한국어 example with <a href="#docs">a link</a>.</p>';
      document.body.append(root);
      const paragraph = root.querySelector("p");
      const original = root.innerHTML;
      const events = [];
      const controller = mountJuliyaScope(root, { include: ["p"], locale: "ja", rules: [{ selector: "p", locale: "zh" }] }, { onDecision: (_, event) => events.push(event) });
      window.scopeCssFixture = { root, paragraph, original, controller, style, events };
    });
    await page.waitForFunction(() => getComputedStyle(window.scopeCssFixture.paragraph).overflowWrap === "normal");
    assert.equal(await page.evaluate(() => window.scopeCssFixture.events.find(event => event.status === "mounted").options.locale), "en");
    await page.setViewportSize({ width: 480, height: 800 });
    await page.waitForFunction(() => getComputedStyle(window.scopeCssFixture.paragraph).overflowWrap === "anywhere");
    assert.equal(await page.evaluate(() => window.scopeCssFixture.events.filter(event => event.status === "updated").at(-1).options.locale), "ko");
    await page.evaluate(() => window.scopeCssFixture.paragraph.setAttribute("data-juliya-break-long-words", "false"));
    await page.waitForFunction(() => getComputedStyle(window.scopeCssFixture.paragraph).overflowWrap === "normal");
    const cssScopeRestored = await page.evaluate(() => {
      const { root, paragraph, original, controller, style } = window.scopeCssFixture;
      paragraph.removeAttribute("data-juliya-break-long-words");
      controller.destroy();
      const restored = { matches: root.innerHTML === original, original, actual: root.innerHTML };
      root.remove();
      style.remove();
      delete window.scopeCssFixture;
      return restored;
    });
    assert.ok(cssScopeRestored.matches, JSON.stringify(cssScopeRestored));
    const callerStyle = await page.evaluate(async () => {
      const { mountJuliyaScope } = await import("/__juliya-dist/dom/index.js");
      const root = document.createElement("article");
      root.innerHTML = '<p style="width: 140px">한국어 문장을 자연스럽게 표시합니다.</p>';
      document.body.append(root);
      const paragraph = root.querySelector("p");
      const controller = mountJuliyaScope(root, { include: ["p"] }, { onDecision: () => { throw new Error("diagnostic callback"); } });
      const mounted = getComputedStyle(paragraph).whiteSpace === "pre-wrap";
      controller.update({ include: ["p"], breakLongWords: false });
      const updated = getComputedStyle(paragraph).overflowWrap === "normal";
      const replacement = "width: 140px; /* updated */";
      paragraph.setAttribute("style", replacement);
      controller.destroy();
      const restored = paragraph.getAttribute("style") === replacement && !paragraph.querySelector("br[data-kowrap-break]");
      root.remove();
      return { mounted, updated, restored };
    });
    assert.deepEqual(callerStyle, { mounted: true, updated: true, restored: true });
    const coalesced = await page.evaluate(async () => {
      const { mountJuliyaScope } = await import("/__juliya-dist/dom/index.js");
      const root = document.createElement("article");
      document.body.append(root);
      for (let i = 0; i < 12; i++) {
        const paragraph = document.createElement("p");
        paragraph.textContent = "자동으로 적용되는 한국어 문장입니다.";
        root.append(paragraph);
      }
      const originalQuery = root.querySelectorAll.bind(root);
      let scans = 0;
      root.querySelectorAll = (...args) => { scans++; return originalQuery(...args); };
      const scope = mountJuliyaScope(root, { include: ["p"] });
      const frames = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const before = scans;
      await Promise.all([...originalQuery("p")].map(paragraph => new Promise(resolve => requestAnimationFrame(() => {
        paragraph.append(" 추가 본문");
        resolve();
      }))));
      await frames();
      const automaticScans = scans - before;
      const mounted = [...originalQuery("p")].every(paragraph => getComputedStyle(paragraph).whiteSpace === "pre-wrap");
      const added = document.createElement("p");
      added.textContent = "새 문단이 즉시 처리됩니다.";
      root.append(added);
      await Promise.resolve();
      await Promise.resolve();
      const immediate = getComputedStyle(added).whiteSpace === "pre-wrap";
      originalQuery("p")[0].append(" 추가");
      await Promise.resolve();
      scope.destroy();
      const destroyedAt = scans;
      await frames();
      const cancelled = scans === destroyedAt;
      root.remove();
      return { automaticScans, mounted, immediate, cancelled };
    });
    assert.ok(coalesced.automaticScans >= 1 && coalesced.automaticScans <= 2 && coalesced.mounted && coalesced.immediate && coalesced.cancelled, JSON.stringify(coalesced));
    const scheduling = await page.evaluate(async () => {
      const { mountJuliyaScope } = await import("/__juliya-dist/dom/index.js");
      const root = document.createElement("article");
      document.body.append(root);
      const originalQuery = root.querySelectorAll.bind(root);
      let scans = 0;
      root.querySelectorAll = (...args) => { scans++; return originalQuery(...args); };
      const scope = mountJuliyaScope(root, { include: ["p"] });
      const originalVisibility = Object.getOwnPropertyDescriptor(document, "visibilityState");
      const originalFrame = window.requestAnimationFrame;
      let visibility = "visible";
      const frames = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      try {
        Object.defineProperty(document, "visibilityState", { configurable: true, get: () => visibility });
        const before = scans;
        window.dispatchEvent(new Event("resize"));
        visibility = "hidden";
        document.dispatchEvent(new Event("visibilitychange"));
        await Promise.resolve();
        const hidden = scans - before;
        visibility = "visible";
        const beforeFallback = scans;
        window.requestAnimationFrame = undefined;
        window.dispatchEvent(new Event("resize"));
        await Promise.resolve();
        const fallback = scans - beforeFallback;
        window.requestAnimationFrame = originalFrame;
        window.dispatchEvent(new Event("resize"));
        const beforeRefresh = scans;
        scope.refresh();
        const synchronous = scans === beforeRefresh + 1;
        await frames();
        const cancelledRefresh = scans === beforeRefresh + 1;
        window.dispatchEvent(new Event("resize"));
        const beforeUpdate = scans;
        scope.update({ include: ["p"] });
        const synchronousUpdate = scans === beforeUpdate + 1;
        await frames();
        const cancelledUpdate = scans === beforeUpdate + 1;
        return { hidden, fallback, synchronous, cancelledRefresh, synchronousUpdate, cancelledUpdate };
      } finally {
        window.requestAnimationFrame = originalFrame;
        if (originalVisibility) Object.defineProperty(document, "visibilityState", originalVisibility);
        else delete document.visibilityState;
        scope.destroy();
        root.remove();
      }
    });
    assert.deepEqual(scheduling, { hidden: 1, fallback: 1, synchronous: true, cancelledRefresh: true, synchronousUpdate: true, cancelledUpdate: true });
    const authorStyle = await page.evaluate(async () => {
      const { mountKowrap } = await import("/__juliya-dist/dom/index.js");
      const stylesheet = document.createElement("style");
      stylesheet.textContent = ".selector-fixture > a:first-child { font-size: 40px; }";
      document.head.append(stylesheet);
      const create = () => {
        const element = document.createElement("p");
        element.className = "selector-fixture";
        element.style.cssText = "width: 180px; font: 16px Arial";
        element.append("Lead ", Object.assign(document.createElement("a"), { textContent: "Wide link with words" }), " and other text");
        document.body.append(element);
        return element;
      };
      const offsets = (element) => [...element.querySelectorAll("[data-kowrap-break]")].map((br) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        range.setEndBefore(br);
        return range.toString().length;
      });
      const element = create();
      const before = getComputedStyle(element.querySelector("a")).fontSize;
      const mounted = mountKowrap(element, { inline: true, locale: "en", forcedBreaks: [5] });
      const withBreak = getComputedStyle(element.querySelector("a")).fontSize;
      await document.fonts.ready;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const initial = offsets(element);
      stylesheet.textContent = ".selector-fixture > a:first-child { font-size: 52px; }";
      mounted.update({ inline: true, locale: "en", forcedBreaks: [5] });
      const refreshed = offsets(element);
      const freshForced = create();
      const freshForcedMount = mountKowrap(freshForced, { inline: true, locale: "en", forcedBreaks: [5] });
      const expectedRefresh = offsets(freshForced);
      stylesheet.textContent = ".selector-fixture > a:first-child { font-size: 40px; }";
      mounted.refresh();
      const widthBeforeResize = element.clientWidth;
      stylesheet.textContent = ".selector-fixture > a:first-child { font-size: 52px; }";
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const beforeResize = offsets(element);
      window.dispatchEvent(new Event("resize"));
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const resized = offsets(element);
      const widthAfterResize = element.clientWidth;
      freshForcedMount.destroy();
      freshForced.remove();
      mounted.update({ inline: true, locale: "en" });
      const actual = offsets(element);
      const fresh = create();
      const freshMount = mountKowrap(fresh, { inline: true, locale: "en" });
      const expected = offsets(fresh);
      mounted.destroy();
      freshMount.destroy();
      element.remove();
      fresh.remove();
      stylesheet.remove();
      return { before, withBreak, actual, expected, initial, refreshed, expectedRefresh, beforeResize, resized, widthBeforeResize, widthAfterResize };
    });
    assert.equal(authorStyle.before, "40px");
    assert.equal(authorStyle.withBreak, "16px");
    assert.deepEqual(authorStyle.actual, authorStyle.expected);
    assert.deepEqual(authorStyle.refreshed, authorStyle.expectedRefresh);
    assert.notDeepEqual(authorStyle.initial, authorStyle.expectedRefresh);
    assert.deepEqual(authorStyle.beforeResize, authorStyle.initial);
    assert.notDeepEqual(authorStyle.beforeResize, authorStyle.expectedRefresh);
    assert.equal(authorStyle.widthAfterResize, authorStyle.widthBeforeResize);
    assert.deepEqual(authorStyle.resized, authorStyle.expectedRefresh);
    const beforeFont = await page.evaluate(async () => {
      const { mountKowrap } = await import("/__juliya-dist/dom/index.js");
      const element = document.querySelector("#font");
      const font = new FontFace("DelayedFixture", "url(/__juliya-slow-font.woff2)");
      document.fonts.add(font);
      element.style.fontFamily = "DelayedFixture, Arial";
      const snapshots = [];
      const shifts = [];
      const snapshot = () => {
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        const lines = new Set();
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          for (let i = 0; i < node.length; i++) {
            const range = document.createRange();
            range.setStart(node, i);
            range.setEnd(node, i + 1);
            lines.add(Math.round(range.getBoundingClientRect().top));
          }
        }
        return { lines: [...lines], after: Math.round(document.querySelector("#after-font").getBoundingClientRect().top) };
      };
      let observer;
      if (PerformanceObserver.supportedEntryTypes.includes("layout-shift")) {
        observer = new PerformanceObserver((list) => shifts.push(...list.getEntries().map(({ value }) => value)));
        observer.observe({ type: "layout-shift", buffered: true });
      }
      const sample = () => {
        snapshots.push(snapshot());
        frame = requestAnimationFrame(sample);
      };
      let frame = requestAnimationFrame(sample);
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const native = snapshot();
      const offsets = (target) => [...target.querySelectorAll("[data-kowrap-break]")].map((br) => {
        const range = document.createRange();
        range.selectNodeContents(target);
        range.setEndBefore(br);
        return range.toString().length;
      });
      const controller = mountKowrap(element, { inline: true, locale: "en" });
      const fallback = offsets(element);
      const loaded = font.load();
      window.finishFontFixture = async () => {
        await loaded;
        await document.fonts.ready;
        const frames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        await frames();
        const actual = offsets(element);
        const fresh = element.cloneNode(false);
        fresh.removeAttribute("id");
        fresh.textContent = element.textContent;
        element.after(fresh);
        const freshMount = mountKowrap(fresh, { inline: true, locale: "en" });
        const expected = offsets(fresh);
        freshMount.destroy();
        fresh.remove();
        element.style.width = "180px";
        element.style.fontSize = "22px";
        element.style.width = "480px";
        await frames();
        const final = snapshot();
        await frames();
        const stable = JSON.stringify(snapshot()) === JSON.stringify(final);
        cancelAnimationFrame(frame);
        observer?.disconnect();
        controller.destroy();
        return { snapshots, shifts, native, final, stable, fallback, actual, expected };
      };
      return { native, loading: font.status === "loading" };
    });
    releaseFont();
    assert.ok(beforeFont.loading);
    const fontResult = await page.evaluate(() => window.finishFontFixture());
    assert.ok(fontResult.stable);
    assert.notDeepEqual(fontResult.fallback, fontResult.expected);
    assert.deepEqual(fontResult.actual, fontResult.expected);
    assert.ok(fontResult.snapshots.length >= 3);
    console.log(`${engine.name()}: delayed font layout samples ${JSON.stringify(fontResult)}`);
    assert.deepEqual(errors, []);
    console.log(
      `${engine.name()}: Next.js SSR, hydration, responsive wrapping and fractional width passed`,
    );
    await browser.close();
  }
} finally {
  await browser?.close();
  server.kill();
}
