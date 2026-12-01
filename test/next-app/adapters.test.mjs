import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { mountKowrap, observeKowrap, mountJuliyaScope } from "@oddmash/juliya/browser";
import { kowrapDirective } from "@oddmash/juliya/vue";
import { kowrap } from "@oddmash/juliya/svelte";

test("DOM, Vue and Svelte share cascade-safe defaults and restore authored styles", () => {
  const dom = new JSDOM('<style>.consumer {display:inline-block;word-break:normal;text-wrap:balance;white-space:normal;overflow-wrap:normal}</style><p id="dom" class="consumer" style="color:red">Text</p><p id="vue" class="consumer">Text</p><p id="svelte" class="consumer">Text</p>');
  const { window } = dom;
  const nodes = ["dom", "vue", "svelte"].map(id => window.document.getElementById(id));
  const original = nodes.map(node => node.getAttribute("style"));
  const options = { text: "Start with your team today", locale: "en" };
  const controller = mountKowrap(nodes[0], options);
  kowrapDirective.mounted(nodes[1], { value: options });
  const action = kowrap(nodes[2], options);
  try {
    assert.equal(window.document.querySelectorAll("[data-juliya-fallback-styles]").length, 1);
    for (const [index, node] of nodes.entries()) {
      const computed = window.getComputedStyle(node);
      assert.equal(node.getAttribute("style"), original[index]);
      assert.equal(computed.display, "inline-block");
      assert.equal(computed.wordBreak, "normal");
      assert.equal(computed.textWrap, "balance");
      assert.equal(computed.whiteSpace, "normal");
      assert.equal(computed.overflowWrap, "normal");
    }
  } finally {
    controller.destroy();
    kowrapDirective.beforeUnmount(nodes[1]);
    action.destroy();
    assert.ok(nodes.every(node => !node.hasAttribute("data-juliya-fallback")));
    assert.deepEqual(nodes.map(node => node.getAttribute("style")), original);
    assert.equal(window.document.querySelector("[data-juliya-fallback-styles]"), null);
    window.close();
  }
});

const fixture = () => {
  const dom = new JSDOM('<p id="text" style="white-space:normal;padding:10px">원문</p>');
  const element = dom.window.document.getElementById("text");
  let width = 120;
  let observer;
  let created = 0;
  let disconnected = false;
  Object.defineProperty(element, "clientWidth", { get: () => width });
  dom.window.ResizeObserver = class {
    constructor(callback) { observer = callback; }
    observe() {}
    disconnect() { disconnected = true; }
  };
  dom.window.HTMLCanvasElement.prototype.getContext = () => {
    created++;
    return { font: "", measureText: (value) => ({ width: [...value].length * 10 }) };
  };
  return { dom, element, resize: (value, entries) => { width = value; observer(entries); }, count: () => created, disconnected: () => disconnected };
};

test("vanilla controller preserves text, manual breaks, measurement reuse and cleanup", () => {
  const { dom, element, resize, count, disconnected } = fixture();
  const text = "첫 번째 줄과 두 번째 줄";
  const controller = mountKowrap(element, { text, forcedBreaks: [text.indexOf("두")] });
  assert.equal(element.textContent, text);
  assert.ok(element.querySelectorAll("br").length >= 1);
  const before = count();
  resize(500);
  assert.equal(count(), before);
  assert.equal(element.querySelectorAll("br").length, 1);
  controller.update({ text, forcedBreaks: [] });
  assert.equal(element.querySelectorAll("br").length, 0);
  controller.update({ text: "<script>안전한 텍스트</script>" });
  assert.equal(element.querySelector("script"), null);
  controller.destroy();
  assert.equal(element.style.whiteSpace, "normal");
  assert.ok(disconnected());
  dom.window.close();
});

test("data-only observer preserves manual lines when element has no width", () => {
  const { dom, element, resize } = fixture();
  const text = "가나다라마바사";
  let result;
  const controller = observeKowrap(element, { text, forcedBreaks: [3] }, (layout) => { result = layout; });
  assert.equal(result.measured, true);
  resize(0);
  assert.equal(result.measured, false);
  assert.deepEqual(result.lines.map(({ text }) => text), ["가나다", "라마바사"]);
  assert.equal(element.textContent, "원문");
  controller.destroy();
  dom.window.close();
});

test("initial inline measurement uses the resolved content width before ResizeObserver delivers", () => {
  const { dom, element, resize } = fixture();
  element.style.cssText = "box-sizing:border-box;width:124.25px;padding:10px;border:2px solid";
  element.textContent = "가나다라마바사아자차";
  const controller = mountKowrap(element, { inline: true });
  assert.equal(element.querySelector("br"), null, "100px of text fits inside 100.25px");
  resize(120, [{ contentRect: { width: 99.75 } }]);
  assert.ok(element.querySelector("br"), "the precise observer width still takes priority");
  controller.destroy();
  dom.window.close();
});

test("resize delivery schedules rendering outside the observer and cancels on destroy", () => {
  const { dom, element, resize } = fixture();
  let frame;
  dom.window.requestAnimationFrame = (callback) => { frame = callback; return 1; };
  dom.window.cancelAnimationFrame = () => { frame = undefined; };
  const controller = mountKowrap(element, { text: "오늘은 모든 사람이 함께" });
  const initial = element.innerHTML;
  assert.ok(element.querySelector("br"));
  resize(400, [{ contentRect: { width: 380 } }]);
  assert.equal(element.innerHTML, initial);
  frame();
  assert.equal(element.querySelector("br"), null);
  resize(120, [{ contentRect: { width: 100 } }]);
  assert.equal(typeof frame, "function");
  controller.destroy();
  assert.equal(frame, undefined);
  dom.window.close();
});

test("Vue directive lifecycle updates and disconnects the shared controller", () => {
  const { dom, element, disconnected } = fixture();
  kowrapDirective.mounted(element, { value: { text: "첫 문장" } });
  kowrapDirective.updated(element, { value: { text: "다음 문장", forcedBreaks: [2] } });
  assert.equal(element.textContent, "다음 문장");
  assert.equal(element.querySelectorAll("br").length, 1);
  kowrapDirective.beforeUnmount(element);
  assert.ok(disconnected());
  dom.window.close();
});

test("Svelte action lifecycle updates and disconnects the shared controller", () => {
  const { dom, element, disconnected } = fixture();
  const action = kowrap(element, { text: "첫 문장" });
  action.update({ text: "다음 문장", forcedBreaks: [2] });
  assert.equal(element.textContent, "다음 문장");
  assert.equal(element.querySelectorAll("br").length, 1);
  action.destroy();
  assert.ok(disconnected());
  dom.window.close();
});

test("inline DOM preserves nested element identities and handlers across resize and destroy", () => {
  const { dom, element, resize } = fixture();
  element.innerHTML = '읽기 좋은 <strong>한국어 <em>줄바꿈</em></strong><br><a href="#docs">문서 보기</a>';
  const original = element.innerHTML;
  const text = element.textContent;
  const link = element.querySelector("a");
  const emphasis = element.querySelector("em");
  let clicks = 0;
  link.addEventListener("click", () => clicks++);
  const controller = mountKowrap(element, { inline: true, forcedBreaks: [2] });
  assert.ok(element.querySelectorAll("br[data-kowrap-break]").length > 0);
  assert.equal(element.textContent, text);
  resize(800);
  assert.equal(element.querySelectorAll("br").length, 2);
  assert.equal(element.querySelector("a"), link);
  assert.equal(element.querySelector("em"), emphasis);
  link.click();
  assert.equal(clicks, 1);
  controller.destroy();
  assert.equal(element.innerHTML, original);
  dom.window.close();
});

test("scope mounts existing prose, excludes controls, and restores author markup", async () => {
  const dom = new JSDOM('<main><p id="title">한국어 <a href="#docs">문서</a>를 읽습니다</p><p data-juliya-ignore>skip me</p><pre><code data-juliya>code</code></pre><button data-juliya>button</button></main>');
  const root = dom.window.document.querySelector("main");
  Object.defineProperty(dom.window.HTMLElement.prototype, "clientWidth", { get: () => 45 });
  dom.window.HTMLCanvasElement.prototype.getContext = () => ({ font: "", measureText: value => ({ width: [...value].length * 10 }) });
  const title = root.querySelector("#title");
  const link = title.querySelector("a");
  const original = title.innerHTML;
  const scope = mountJuliyaScope(root, { include: ["p"], rules: [{ selector: "#title", locale: "ko" }] });
  try {
    assert.equal(title.querySelector("a"), link);
    assert.ok(title.querySelector("br[data-kowrap-break]"));
    assert.equal(root.querySelector("[data-juliya-ignore]").style.whiteSpace, "");
    assert.equal(root.querySelector("code").style.whiteSpace, "");
    assert.equal(root.querySelector("button").style.whiteSpace, "");
    const dynamic = dom.window.document.createElement("p");
    dynamic.textContent = "추가 텍스트입니다";
    root.append(dynamic);
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(dom.window.getComputedStyle(dynamic).whiteSpace, "pre-wrap");
    dynamic.setAttribute("data-juliya-ignore", "");
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(dynamic.hasAttribute("data-juliya-fallback"), false);
    assert.throws(() => scope.update({ include: ["["] }), /Invalid Juliya selector/);
  } finally {
    scope.destroy();
    assert.equal(title.innerHTML, original);
    assert.equal(title.querySelector("a"), link);
    dom.window.close();
  }
});

test("nested scopes and explicit mounts do not duplicate ownership", () => {
  const dom = new JSDOM('<main><section><p data-juliya>한국어 문장입니다</p></section></main>');
  const root = dom.window.document.querySelector("main");
  const section = root.querySelector("section");
  const paragraph = root.querySelector("p");
  Object.defineProperty(dom.window.HTMLElement.prototype, "clientWidth", { get: () => 50 });
  dom.window.HTMLCanvasElement.prototype.getContext = () => ({ font: "", measureText: value => ({ width: [...value].length * 10 }) });
  const parent = mountJuliyaScope(root);
  const count = paragraph.querySelectorAll("br").length;
  const child = mountJuliyaScope(section);
  try {
    assert.equal(paragraph.querySelectorAll("br").length, count);
    const explicit = mountKowrap(paragraph, { inline: true });
    assert.equal(paragraph.querySelectorAll("br").length, count);
    explicit.destroy();
    child.refresh();
    assert.equal(paragraph.querySelectorAll("br").length, count);
  } finally {
    child.destroy();
    parent.destroy();
    assert.equal(paragraph.innerHTML, "한국어 문장입니다");
    dom.window.close();
  }
});

test("scope ownership excludes ancestors of nested scopes and explicit overlapping mounts", () => {
  const dom = new JSDOM('<main><section><p><span>한국어 문장입니다.</span></p></section></main>');
  const root = dom.window.document.querySelector("main");
  const section = root.querySelector("section");
  const paragraph = root.querySelector("p");
  const span = root.querySelector("span");
  const outer = mountJuliyaScope(root, { include: ["p"] });
  const inner = mountJuliyaScope(span, { include: ["span"] });
  try {
    assert.equal(paragraph.hasAttribute("data-juliya-fallback"), false);
    assert.equal(dom.window.getComputedStyle(span).whiteSpace, "pre-wrap");
    const explicit = mountKowrap(section, { inline: true });
    try {
      outer.refresh();
      inner.refresh();
      assert.equal(span.hasAttribute("data-juliya-fallback"), false);
      assert.equal(paragraph.hasAttribute("data-juliya-fallback"), false);
    } finally { explicit.destroy(); }
  } finally { inner.destroy(); outer.destroy(); dom.window.close(); }
});

test("moved nested scope returns ownership to its current parent", async () => {
  const dom = new JSDOM('<main><section id="a"><div><p>Text</p></div></section><section id="b"></section></main>');
  const a = dom.window.document.querySelector("#a");
  const b = dom.window.document.querySelector("#b");
  const child = a.querySelector("div");
  const paragraph = child.querySelector("p");
  const first = mountJuliyaScope(a, { include: ["p"] });
  const second = mountJuliyaScope(b, { include: ["p"] });
  const inner = mountJuliyaScope(child);
  try {
    b.append(child);
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(paragraph.hasAttribute("data-juliya-fallback"), false);
    inner.destroy();
    assert.equal(dom.window.getComputedStyle(paragraph).whiteSpace, "pre-wrap");
  } finally { inner.destroy(); first.destroy(); second.destroy(); dom.window.close(); }
});

test("scope teardown restores authored inline style priorities", () => {
  const dom = new JSDOM('<main><p style="white-space:nowrap!important;word-break:normal!important">Text</p></main>');
  const root = dom.window.document.querySelector("main");
  const paragraph = root.querySelector("p");
  const scope = mountJuliyaScope(root, { include: ["p"] });
  try {
    assert.equal(paragraph.style.whiteSpace, "nowrap");
    assert.equal(paragraph.style.getPropertyPriority("white-space"), "important");
    assert.equal(paragraph.style.getPropertyPriority("word-break"), "important");
  }
  finally {
    scope.destroy();
    assert.equal(paragraph.style.whiteSpace, "nowrap");
    assert.equal(paragraph.style.getPropertyPriority("white-space"), "important");
    assert.equal(paragraph.style.getPropertyPriority("word-break"), "important");
    dom.window.close();
  }
});

test("CSS custom properties override selector rules and data attributes override CSS", async () => {
  const dom = new JSDOM('<main><p data-juliya style="--juliya-break-long-words: false">LongTextWithoutSpaces</p></main>');
  const root = dom.window.document.querySelector("main");
  const paragraph = root.querySelector("p");
  const scope = mountJuliyaScope(root, { breakLongWords: true });
  try {
    assert.equal(dom.window.getComputedStyle(paragraph).overflowWrap, "normal");
    paragraph.setAttribute("data-juliya-break-long-words", "true");
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(dom.window.getComputedStyle(paragraph).overflowWrap, "anywhere");
    paragraph.removeAttribute("data-juliya-break-long-words");
    paragraph.style.setProperty("--juliya-break-long-words", "invalid");
    scope.refresh();
    assert.equal(dom.window.getComputedStyle(paragraph).overflowWrap, "anywhere");
  } finally {
    scope.destroy();
    dom.window.close();
  }
});

test("scope preserves inline code while mounting surrounding prose", () => {
  const dom = new JSDOM('<article><p>한국어 문장 <code>identifier</code> 뒤에 자연스러운 문장이 있습니다.</p><pre><code><span>const</span> value = 1;\n  value;</code></pre></article>');
  const root = dom.window.document.querySelector("article");
  const p = root.querySelector("p");
  const code = p.querySelector("code");
  const original = root.innerHTML;
  const codeHtml = code.innerHTML;
  const block = root.querySelector("pre");
  const blockHtml = block.outerHTML;
  Object.defineProperty(dom.window.HTMLElement.prototype, "clientWidth", { get: () => 110 });
  dom.window.HTMLCanvasElement.prototype.getContext = () => ({ font: "", measureText: value => ({ width: [...value].length * 10 }) });
  const scope = mountJuliyaScope(root, { include: ["p", "code", "pre"] });
  try {
    assert.equal(dom.window.getComputedStyle(p).whiteSpace, "pre-wrap");
    assert.equal(code.innerHTML, codeHtml);
    assert.equal(block.outerHTML, blockHtml);
    assert.equal(p.querySelector("code"), code);
  } finally {
    scope.destroy();
    assert.equal(root.innerHTML, original);
    dom.window.close();
  }
});

test("rendered documentation Markdown protects code examples and link identity", async () => {
  const { readFileSync } = await import("node:fs");
  const { renderMarkdown } = await import("../../site/lib/markdown.mjs");
  const markdown = readFileSync(new URL("../fixtures/markdown-scope.md", import.meta.url), "utf8");
  const dom = new JSDOM(`<article>${renderMarkdown(markdown).html}</article>`);
  const root = dom.window.document.querySelector("article");
  const original = root.innerHTML;
  const blocks = [...root.querySelectorAll("pre, code")].map(node => ({ node, html: node.outerHTML }));
  const link = root.querySelector("a");
  const text = root.textContent;
  Object.defineProperty(dom.window.HTMLElement.prototype, "clientWidth", { get: () => 130 });
  dom.window.HTMLCanvasElement.prototype.getContext = () => ({ font: "", measureText: value => ({ width: [...value].length * 10 }) });
  const scope = mountJuliyaScope(root, { include: ["h1", "p", "li", "td", "th"] });
  try {
    assert.equal(root.textContent, text);
    assert.equal(root.querySelector("a"), link);
    assert.equal(dom.window.getComputedStyle(root.querySelector("p")).whiteSpace, "pre-wrap");
    for (const { node, html } of blocks) assert.equal(node.outerHTML, html);
    assert.ok(root.querySelector("ol") && root.querySelector("ul") && root.querySelector("table") && root.querySelector("blockquote"));
  } finally {
    scope.destroy();
    assert.equal(root.innerHTML, original);
    dom.window.close();
  }
});

test("scope diagnostics report eligible and ignored elements only when requested", () => {
  const dom = new JSDOM('<main><p data-juliya>Text</p><p data-juliya data-juliya-ignore>Skip</p></main>');
  const root = dom.window.document.querySelector("main");
  const observed = [];
  const controller = mountJuliyaScope(root, {}, { onDecision: (_, event) => observed.push(event) });
  try {
    assert.ok(observed.some(event => event.status === "mounted"));
    assert.ok(observed.some(event => event.status === "skipped" && event.reason === "excluded"));
    assert.ok(observed.every(event => !("text" in event)));
  } finally {
    controller.destroy();
    dom.window.close();
  }
});

test("destroy during diagnostic callback stops the refresh and restores matching elements", () => {
  const dom = new JSDOM('<main></main>');
  const root = dom.window.document.querySelector("main");
  const events = [];
  const scope = mountJuliyaScope(root, { include: ["p"] }, { onDecision: (_, event) => {
    events.push(event);
    if (event.status === "mounted") scope.destroy();
  } });
  root.innerHTML = "<p>First</p><p>Second</p>";
  scope.refresh();
  assert.deepEqual([...root.querySelectorAll("p")].map(node => node.hasAttribute("data-juliya-fallback")), [false, false]);
  assert.equal(events.filter(event => event.status === "mounted").length, 1);
  assert.ok(events.some(event => event.status === "unmounted" && event.reason === "destroyed"));
  dom.window.close();
});

test("scope diagnostics report winning option layers and actual inline cache reuse", () => {
  const { dom, element } = fixture();
  element.style.setProperty("--juliya-strategy", "greedy");
  element.setAttribute("data-juliya-locale", "ja");
  element.innerHTML = '読みやすい <strong>文章を作ります</strong>';
  const decisions = [];
  const events = [];
  const scope = mountJuliyaScope(element, { include: ["p"], locale: "ko", strategy: "balanced", breakLongWords: false, rules: [{ selector: "p", locale: "en", breakLongWords: true }] }, {
    onDecision: (target, event) => { assert.equal(target, element); decisions.push(event); },
    onDiagnostic: (target, event) => { assert.equal(target, element); events.push(event); },
  });
  try {
    assert.equal(decisions[0].status, "mounted");
    assert.deepEqual(decisions[0].options, { locale: "ja", strategy: "greedy", breakLongWords: true });
    assert.deepEqual(decisions[0].sources, { locale: "attribute", strategy: "css", breakLongWords: "rule" });
    assert.deepEqual(decisions[0].resolvedOptions, { locale: "ja", strategy: "greedy", breakLongWords: true });
    assert.ok(events.some(event => event.phase === "wrapping" && event.status === "computed"));
    scope.refresh();
    assert.ok(events.some(event => event.phase === "wrapping" && event.status === "reused"));
    element.removeAttribute("data-juliya-locale");
    scope.refresh();
    assert.equal(decisions.at(-1).options.locale, "en");
    assert.equal(decisions.at(-1).sources.locale, "rule");
    element.setAttribute("data-juliya-locale", "en");
    scope.refresh();
    assert.equal(decisions.at(-1).sources.locale, "attribute", "provenance changes even when the option value is unchanged");
  } finally {
    scope.destroy();
    dom.window.close();
  }
});

test("protected inline-code fallback is visible in diagnostics without modifying the code", () => {
  const { dom, element } = fixture();
  element.innerHTML = '<code>long_identifier</code>';
  const events = [];
  const controller = mountKowrap(element, { inline: true, protectInlineCode: true, forcedBreaks: [3], onDiagnostic: event => events.push(event) });
  try {
    const fallback = events.find(event => event.phase === "wrapping" && event.reason === "protected-inline-code");
    assert.equal(fallback?.status, "fallback");
    assert.ok(fallback.plan.decisions.length > 1);
    assert.equal(element.querySelector("code").innerHTML, "long_identifier");
    assert.equal(element.querySelector("br"), null);
  } finally {
    controller.destroy();
    dom.window.close();
  }
});


test("retained destroyed inline controllers never change restored DOM or measure again", () => {
  const { dom, element, count, disconnected } = fixture();
  element.innerHTML = "원문 <strong>강조 표현</strong>과 링크를 유지합니다.";
  const original = element.outerHTML;
  const events = [];
  const controller = mountKowrap(element, { inline: true, locale: "ko", onDiagnostic: event => events.push(event) });
  controller.destroy();
  assert.equal(element.outerHTML, original);
  const before = { measures: count(), events: events.length };
  assert.ok(disconnected());
  controller.update({ inline: true, locale: "en", breakLongWords: false, onDiagnostic: event => events.push(event) });
  assert.equal(element.outerHTML, original);
  controller.refresh();
  controller.restore?.();
  controller.destroy();
  assert.equal(element.outerHTML, original);
  assert.deepEqual({ measures: count(), events: events.length }, before);
  dom.window.close();
});
