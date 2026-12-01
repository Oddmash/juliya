import test from "node:test";
import assert from "node:assert/strict";
import { createElement, act, Fragment, StrictMode, useState, Suspense, startTransition } from "react";
import { renderToString } from "react-dom/server";
import { hydrateRoot } from "react-dom/client";
import { JSDOM } from "jsdom";
import { wrap } from "@oddmash/juliya";
import { JuliyaProvider, JuliyaText, JuliyaScope, useJuliya, WrapText, useKowrap } from "@oddmash/juliya/react";

test("consumer styles control JuliyaText before and after hydration", async () => {
  const text = "Start with your team today";
  const view = createElement(Fragment, null,
    createElement(JuliyaText, { as: "h2", className: "consumer", id: "plain", locale: "en", style: { color: "red" } }, text),
    createElement(JuliyaText, { as: "p", className: "consumer", id: "rich", locale: "en" }, "Start with ", createElement("strong", null, "your team"), " today"),
    createElement(JuliyaText, { id: "default", breakLongWords: false }, "A\nB"));
  const dom = new JSDOM('<style>.consumer { display:inline-block; word-break:normal; text-wrap:balance; white-space:normal; overflow-wrap:normal }</style><div id="root">' + renderToString(view) + '</div>');
  const { window } = dom;
  const previous = { window: globalThis.window, document: globalThis.document, environment: globalThis.IS_REACT_ACT_ENVIRONMENT };
  globalThis.window = window;
  globalThis.document = window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  Object.defineProperty(window.HTMLElement.prototype, "clientWidth", { get: () => 170 });
  window.HTMLCanvasElement.prototype.getContext = () => ({ font: "", measureText: value => ({ width: value.length * 10 }) });
  const verify = () => {
    for (const id of ["plain", "rich"]) {
      const node = window.document.getElementById(id);
      const computed = window.getComputedStyle(node);
      assert.equal(node.style.display, "");
      assert.equal(node.style.wordBreak, "");
      assert.equal(computed.display, "inline-block");
      assert.equal(computed.wordBreak, "normal");
      assert.equal(computed.textWrap, "balance");
      assert.equal(computed.whiteSpace, "normal");
      assert.equal(computed.overflowWrap, "normal");
      assert.equal(node.textContent, text);
    }
    assert.equal(window.document.getElementById("plain").style.color, "red");
  };
  let root;
  const errors = [];
  try {
    verify();
    assert.equal(window.document.getElementById("default").textContent, "A\nB");
    assert.equal(window.document.querySelector("[data-juliya-fallback-styles]"), null);
    await act(async () => { root = hydrateRoot(window.document.getElementById("root"), view, { onRecoverableError: error => errors.push(error.message) }); });
    verify();
    assert.equal(window.document.querySelectorAll("[data-juliya-fallback-styles]").length, 1);
    const fallback = window.getComputedStyle(window.document.getElementById("default"));
    assert.equal(fallback.display, "block");
    assert.equal(fallback.whiteSpace, "pre-wrap");
    assert.equal(fallback.overflowWrap, "normal");
    assert.equal(window.document.getElementById("default").textContent, "A\nB");
    assert.deepEqual(errors, []);
  } finally {
    if (root) await act(async () => root.unmount());
    assert.equal(window.document.querySelector("[data-juliya-fallback-styles]"), null);
    globalThis.window = previous.window;
    globalThis.document = previous.document;
    globalThis.IS_REACT_ACT_ENVIRONMENT = previous.environment;
    window.close();
  }
});

test("hydrates original SSR text and recalculates on a resize", async () => {
  const text = "오늘은 모든 사람이 함께 자연스러운 한국어 줄바꿈을 경험합니다.";
  const element = createElement(WrapText, { as: "h1", id: "title" }, text);
  const html = renderToString(element);
  const dom = new JSDOM(`<div id="root">${html}</div>`);
  const { window } = dom;
  const { document } = window;
  const oldWindow = globalThis.window;
  const oldDocument = globalThis.document;
  const oldActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
  let width = 120;
  let resize;
  const oldObserver = globalThis.ResizeObserver;
  globalThis.window = window;
  globalThis.document = document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  globalThis.ResizeObserver = class {
    constructor(callback) { resize = callback; }
    observe() {}
    disconnect() {}
  };
  Object.defineProperty(window.HTMLElement.prototype, "clientWidth", { get: () => width });
  window.HTMLCanvasElement.prototype.getContext = () => ({ font: "", measureText: (value) => ({ width: [...value].length * 10 }) });
  const errors = [];
  let root;
  try {
    await act(async () => {
      root = hydrateRoot(document.getElementById("root"), element, { onRecoverableError: (error) => errors.push(error.message) });
    });
    const title = document.getElementById("title");
    const originalCount = title.querySelectorAll("br").length;
    assert.ok(originalCount > 0);
    assert.equal(title.textContent, text);
    await act(async () => { width = 900; resize(); });
    assert.equal(title.querySelectorAll("br").length, 0);
    assert.equal(title.textContent, text);
    assert.deepEqual(errors, []);
  } finally {
    if (root) await act(async () => root.unmount());
    globalThis.window = oldWindow;
    globalThis.document = oldDocument;
    globalThis.ResizeObserver = oldObserver;
    globalThis.IS_REACT_ACT_ENVIRONMENT = oldActEnvironment;
    window.close();
  }
});

test("public React hook sets and clears manual break positions", async () => {
  const text = "한국어 줄바꿈";
  let layout;
  const Example = () => {
    layout = useKowrap({ text, initialForcedBreaks: [3] });
    return createElement("p", { ref: layout.ref, id: "custom" }, layout.lines.map((line, index) => createElement(Fragment, { key: line.start }, line.text, index < layout.lines.length - 1 ? createElement("br") : null)));
  };
  const element = createElement(Example);
  const dom = new JSDOM(`<div id="root">${renderToString(element)}</div>`);
  const { window } = dom;
  const oldWindow = globalThis.window;
  const oldDocument = globalThis.document;
  const oldActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.window = window;
  globalThis.document = window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  Object.defineProperty(window.HTMLElement.prototype, "clientWidth", { get: () => 1000 });
  window.HTMLCanvasElement.prototype.getContext = () => ({ font: "", measureText: (value) => ({ width: [...value].length * 10 }) });
  const errors = [];
  let root;
  try {
    await act(async () => { root = hydrateRoot(window.document.getElementById("root"), element, { onRecoverableError: (error) => errors.push(error.message) }); });
    const target = window.document.getElementById("custom");
    assert.equal(target.querySelectorAll("br").length, 1);
    await act(async () => layout.clearForcedBreaks());
    assert.equal(target.querySelectorAll("br").length, 0);
    await act(async () => layout.setForcedBreaks([4]));
    assert.equal(target.querySelectorAll("br").length, 1);
    assert.equal(target.textContent, text);
    assert.deepEqual(errors, []);
  } finally {
    if (root) await act(async () => root.unmount());
    globalThis.window = oldWindow;
    globalThis.document = oldDocument;
    globalThis.IS_REACT_ACT_ENVIRONMENT = oldActEnvironment;
    window.close();
  }
});

test("Juliya hydrates locale context and recalculates on provider changes", async () => {
  const text = "日本語と韓国語の自然な改行";
  const measure = (value) => [...value].length * 10;
  const expected = (locale) => wrap(text, { locale, measure, width: 60 }).map((line) => line.text);
  assert.notDeepEqual(expected("ja"), expected("ko"));
  let layout;
  const Example = () => {
    layout = useJuliya({ text });
    return createElement("p", { ref: layout.ref, lang: layout.locale, id: "custom" }, text);
  };
  const element = (locale) => createElement(JuliyaProvider, { locale },
    createElement(JuliyaText, { as: "p", id: "title" }, text),
    createElement(JuliyaText, { as: "p", id: "override", locale: "ja" }, text),
    createElement(Example),
  );
  const dom = new JSDOM(`<div id="root">${renderToString(element("ja"))}</div>`);
  const { window } = dom;
  const oldWindow = globalThis.window;
  const oldDocument = globalThis.document;
  const oldActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.window = window;
  globalThis.document = window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  Object.defineProperty(window.HTMLElement.prototype, "clientWidth", { get: () => 61 });
  window.HTMLCanvasElement.prototype.getContext = () => ({ font: "", measureText: (value) => ({ width: measure(value) }) });
  const errors = [];
  let root;
  try {
    await act(async () => { root = hydrateRoot(window.document.getElementById("root"), element("ja"), { onRecoverableError: (error) => errors.push(error.message) }); });
    const title = window.document.getElementById("title");
    const custom = window.document.getElementById("custom");
    const override = window.document.getElementById("override");
    const linesOf = (node) => node.innerHTML.replaceAll("<!-- -->", "").split(/<br\s*\/?\s*>/);
    assert.equal(title.lang, "ja");
    assert.equal(custom.lang, "ja");
    assert.deepEqual(linesOf(title), expected("ja"));
    assert.deepEqual(layout.lines.map((line) => line.text), expected("ja"));
    await act(async () => { root.render(element("ko")); });
    assert.equal(title.lang, "ko");
    assert.equal(custom.lang, "ko");
    assert.equal(override.lang, "ja");
    assert.deepEqual(linesOf(title), expected("ko"));
    assert.deepEqual(linesOf(override), expected("ja"));
    assert.deepEqual(layout.lines.map((line) => line.text), expected("ko"));
    assert.equal(title.textContent, text);
    assert.deepEqual(errors, []);
  } finally {
    if (root) await act(async () => root.unmount());
    globalThis.window = oldWindow;
    globalThis.document = oldDocument;
    globalThis.IS_REACT_ACT_ENVIRONMENT = oldActEnvironment;
    window.close();
  }
});

test("React scope hydrates owned HTML, inherits config and replaces changed content safely", async () => {
  const markup = '<p id="prose">한국어 <a href="#docs">문서를 읽습니다</a> 자연스러운 문장입니다.</p>';
  const next = '<p id="prose">새로운 문장을 읽습니다.</p>';
  const view = html => createElement(StrictMode, null,
    createElement(JuliyaProvider, { config: { locale: "ko", include: ["p"] } },
      createElement(JuliyaScope, { as: "article", html })));
  const dom = new JSDOM(`<div id="root">${renderToString(view(markup))}</div>`);
  const { window } = dom;
  const oldWindow = globalThis.window;
  const oldDocument = globalThis.document;
  const oldActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.window = window;
  globalThis.document = window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  Object.defineProperty(window.HTMLElement.prototype, "clientWidth", { get: () => 55 });
  window.HTMLCanvasElement.prototype.getContext = () => ({ font: "", measureText: value => ({ width: [...value].length * 10 }) });
  const errors = [];
  let root;
  try {
    assert.equal(window.document.querySelector("#prose br"), null);
    await act(async () => { root = hydrateRoot(window.document.getElementById("root"), view(markup), { onRecoverableError: error => errors.push(error.message) }); });
    const old = window.document.querySelector("#prose");
    assert.ok(old.querySelector("br[data-kowrap-break]"));
    assert.equal(old.querySelector("a").getAttribute("href"), "#docs");
    await act(async () => root.render(view(next)));
    const current = window.document.querySelector("#prose");
    assert.notEqual(current, old);
    assert.equal(current.textContent, "새로운 문장을 읽습니다.");
    assert.ok(current.querySelector("br[data-kowrap-break]"));
    assert.deepEqual(errors, []);
  } finally {
    if (root) await act(async () => root.unmount());
    globalThis.window = oldWindow;
    globalThis.document = oldDocument;
    globalThis.IS_REACT_ACT_ENVIRONMENT = oldActEnvironment;
    window.close();
  }
});

test("rich article HTML hydrates while interactive React siblings retain state", async () => {
  const markup = [
    '<h2>문서 제목</h2>',
    '<p id="wrap-check">읽기 좋은 한국어 문장을 자연스럽게 표시합니다.</p>',
    '<p id="rich">한국어 <a href="#reference"><strong>강조 <em>표현</em></strong></a> 문장과 <code>Array.map</code> 예제를 읽습니다.<br>다음 문장을 읽습니다.</p>',
    '<ul><li>목록 첫 문장<ul><li>중첩 목록</li></ul></li></ul>',
    '<blockquote><p>引用文を読みます。</p></blockquote>',
    '<table><tbody><tr><td>简体中文示例</td></tr></tbody></table>',
    '<pre><code>  console.log("fenced");\n</code></pre>',
    '<pre><code>  indented();\n</code></pre>',
    '<p id="reference">참고 문헌 <a href="#rich">돌아가기</a></p>',
  ].join("");
  const Counter = () => {
    const [count, setCount] = useState(0);
    return createElement("button", { id: "counter", onClick: () => setCount(value => value + 1) }, String(count));
  };
  const view = html => createElement(StrictMode, null,
    createElement(JuliyaProvider, { config: { include: ["p"], locale: "ko" } },
      createElement(JuliyaScope, { as: "article", html })),
    createElement(Counter));
  const dom = new JSDOM(`<div id="root">${renderToString(view(markup))}</div>`);
  const { window } = dom;
  const oldWindow = globalThis.window;
  const oldDocument = globalThis.document;
  const oldActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.window = window;
  globalThis.document = window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  Object.defineProperty(window.HTMLElement.prototype, "clientWidth", { get: () => 80 });
  window.HTMLCanvasElement.prototype.getContext = () => ({ font: "", measureText: value => ({ width: [...value].length * 10 }) });
  const errors = [];
  let root;
  try {
    const article = window.document.querySelector("article");
    const before = article.textContent;
    const code = [...article.querySelectorAll("code")].map(node => node.outerHTML);
    assert.equal(article.querySelectorAll("br[data-kowrap-break]").length, 0);
    await act(async () => { root = hydrateRoot(window.document.getElementById("root"), view(markup), { onRecoverableError: error => errors.push(error.message) }); });
    assert.ok(article.querySelector("#wrap-check br[data-kowrap-break]"));
    assert.equal(article.textContent, before);
    assert.deepEqual([...article.querySelectorAll("code")].map(node => node.outerHTML), code);
    assert.equal(article.querySelector("a strong em").textContent, "표현");
    assert.ok(article.querySelector("#rich br:not([data-kowrap-break])"));
    assert.ok(article.querySelector("ul ul li"));
    assert.ok(article.querySelector("table td"));
    await act(async () => window.document.getElementById("counter").click());
    await act(async () => root.render(view('<p>새로운 문서 내용을 읽습니다.</p>')));
    assert.equal(window.document.getElementById("counter").textContent, "1");
    assert.deepEqual(errors, []);
  } finally {
    if (root) await act(async () => root.unmount());
    globalThis.window = oldWindow;
    globalThis.document = oldDocument;
    globalThis.IS_REACT_ACT_ENVIRONMENT = oldActEnvironment;
    window.close();
  }
});

test("React diagnostics are opt-in for text, hook and owned HTML without SSR attributes", async () => {
  const source = "한국어 줄바꿈 예제와 긴 문장입니다.";
  const events = { plain: [], inline: [], hook: [], scope: [], decisions: [] };
  const Hook = () => {
    const layout = useJuliya({ text: source, onDiagnostic: event => events.hook.push(event) });
    return createElement("p", { ref: layout.ref }, source);
  };
  const example = createElement(Fragment, null,
    createElement(JuliyaText, { onDiagnostic: event => events.plain.push(event) }, source),
    createElement(JuliyaText, { onDiagnostic: event => events.inline.push(event) }, createElement("strong", null, source)),
    createElement(Hook),
    createElement(JuliyaScope, { html: "<p>scope text for diagnostics</p>", config: { include: ["p"] }, diagnostics: {
      onDecision: (_element, event) => events.decisions.push(event),
      onDiagnostic: (_element, event) => events.scope.push(event),
    } }),
  );
  const html = renderToString(example);
  assert.doesNotMatch(html, /ondiagnostic|diagnostics=/i);
  assert.ok(Object.values(events).every(list => list.length === 0));
  const dom = new JSDOM(`<div id="root">${html}</div>`);
  const { window } = dom;
  const oldWindow = globalThis.window;
  const oldDocument = globalThis.document;
  const oldActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.window = window;
  globalThis.document = window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  Object.defineProperty(window.HTMLElement.prototype, "clientWidth", { get: () => 100 });
  window.HTMLCanvasElement.prototype.getContext = () => ({ measureText: value => ({ width: [...value].length * 10 }) });
  let root;
  const errors = [];
  try {
    await act(async () => { root = hydrateRoot(window.document.getElementById("root"), example, { onRecoverableError: error => errors.push(error.message) }); });
    for (const name of ["plain", "inline", "hook", "scope"]) {
      assert.ok(events[name].some(event => event.phase === "measurement" && event.status === "ready"), name);
      assert.ok(events[name].some(event => event.phase === "wrapping" && event.status === "computed"), name);
      assert.ok(!JSON.stringify(events[name]).includes(source), name);
    }
    assert.ok(events.decisions.some(event => event.status === "mounted"));
    assert.deepEqual(errors, []);
  } finally {
    if (root) await act(async () => root.unmount());
    globalThis.window = oldWindow;
    globalThis.document = oldDocument;
    globalThis.IS_REACT_ACT_ENVIRONMENT = oldActEnvironment;
    window.close();
  }
});

test("suspended renders cannot deliver uncommitted diagnostics or remount committed observers", async () => {
  const source = "한국어 줄바꿈 예제와 긴 문장입니다.";
  const received = { a: [], b: [] };
  const callback = {
    a: event => received.a.push(event),
    b: event => received.b.push(event),
  };
  const scopeDiagnostics = {
    a: { onDecision: () => {}, onDiagnostic: (_element, event) => callback.a(event) },
    b: { onDecision: () => {}, onDiagnostic: (_element, event) => callback.b(event) },
  };
  const config = { include: ["p"] };
  const inlineChild = createElement("strong", null, source);
  let attempted = false;
  const pending = new Promise(() => {});
  const Suspend = ({ suspended }) => {
    if (suspended) { attempted = true; throw pending; }
    return null;
  };
  const Hook = ({ onDiagnostic }) => {
    const layout = useJuliya({ text: source, onDiagnostic });
    return createElement("p", { ref: layout.ref }, source);
  };
  const view = (name, suspended = false) => createElement(Suspense, { fallback: createElement("p", { id: "fallback" }, "loading") },
    createElement(JuliyaText, { onDiagnostic: callback[name] }, source),
    createElement(JuliyaText, { onDiagnostic: callback[name] }, inlineChild),
    createElement(Hook, { onDiagnostic: callback[name] }),
    createElement(JuliyaScope, { html: "<p>owned scope text</p>", config, diagnostics: scopeDiagnostics[name] }),
    createElement(Suspend, { suspended }),
  );
  const dom = new JSDOM(`<div id="root">${renderToString(view("a"))}</div>`);
  const { window } = dom;
  const oldWindow = globalThis.window;
  const oldDocument = globalThis.document;
  const oldActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.window = window;
  globalThis.document = window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  let width = 100;
  let created = 0;
  Object.defineProperty(window.HTMLElement.prototype, "clientWidth", { get: () => width });
  window.HTMLCanvasElement.prototype.getContext = () => ({ measureText: value => ({ width: [...value].length * 10 }) });
  window.ResizeObserver = class { constructor() { created++; } observe() {} disconnect() {} };
  let root;
  try {
    await act(async () => { root = hydrateRoot(window.document.getElementById("root"), view("a")); });
    assert.ok(received.a.length > 0);
    const observers = created;
    await act(async () => { startTransition(() => root.render(view("b", true))); });
    assert.ok(attempted, "the uncommitted render reached its suspension point");
    assert.equal(window.document.querySelector("#fallback"), null);
    const before = received.a.length;
    await act(async () => { width = 90; window.dispatchEvent(new window.Event("resize")); });
    assert.ok(received.a.length > before, "the committed observers still receive measurement events");
    assert.equal(received.b.length, 0, "uncommitted callbacks must receive no events");
    await act(async () => { root.render(view("b")); });
    await act(async () => { width = 80; window.dispatchEvent(new window.Event("resize")); });
    assert.ok(received.b.length > 0, "the newly committed callbacks receive future events");
    assert.equal(created, observers, "changing a callback does not recreate observers");
  } finally {
    if (root) await act(async () => root.unmount());
    globalThis.window = oldWindow;
    globalThis.document = oldDocument;
    globalThis.IS_REACT_ACT_ENVIRONMENT = oldActEnvironment;
    window.close();
  }
});
