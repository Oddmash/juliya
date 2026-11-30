import assert from "node:assert/strict";
import test from "node:test";
import { observeKowrap } from "@oddmash/juliya/dom";

test("plain text observer skips duplicate resize deliveries but honors refresh and font changes", () => {
  let notify;
  let font = "16px sans-serif";
  let fontsChanged;
  const view = {
    ResizeObserver: class {
      constructor(callback) { notify = callback; }
      observe() {}
      disconnect() {}
    },
    getComputedStyle: () => ({ width: "100px", font }),
    addEventListener() {},
    removeEventListener() {},
  };
  const element = {
    clientWidth: 100,
    closest: () => null,
    ownerDocument: {
      defaultView: view,
      createElement: () => ({ getContext: () => ({ measureText: text => ({ width: text.length * 8 }) }) }),
      fonts: {
        ready: Promise.resolve(),
        addEventListener: (event, callback) => { fontsChanged = callback; },
        removeEventListener() {},
      },
    },
  };
  const layouts = [];
  const controller = observeKowrap(element, { text: "A simple sentence" }, layout => layouts.push(layout));
  const resize = width => notify([{ contentRect: { width } }]);
  try {
    assert.equal(layouts.length, 1);
    resize(100);
    resize(100);
    assert.equal(layouts.length, 1);
    resize(100.25);
    assert.equal(layouts.length, 2);
    resize(100.25);
    assert.equal(layouts.length, 2);
    controller.refresh();
    assert.equal(layouts.length, 3);
    controller.update({ text: "New text" });
    assert.equal(layouts.length, 4);
    assert.equal(layouts.at(-1).lines.map(line => line.text + line.breakAfter).join(""), "New text");
    font = "18px sans-serif";
    resize(100.25);
    assert.equal(layouts.length, 5);
    fontsChanged();
    assert.equal(layouts.length, 6);
    resize(100.25);
    assert.equal(layouts.length, 6);
  } finally {
    controller.destroy();
  }
  resize(90);
  assert.equal(layouts.length, 6);
});

test("runtime diagnostics distinguish canvas reuse, duplicate resize, font invalidation and fallback", () => {
  let notify;
  let windowResize;
  let fontsChanged;
  let width = 100;
  let canvasAvailable = true;
  const view = {
    ResizeObserver: class {
      constructor(callback) { notify = callback; }
      observe() {}
      disconnect() {}
    },
    getComputedStyle: () => ({ width: `${width}px`, font: "16px sans-serif" }),
    addEventListener: (_event, callback) => { windowResize = callback; },
    removeEventListener() {},
  };
  const element = {
    get clientWidth() { return width; },
    closest: () => null,
    ownerDocument: {
      defaultView: view,
      createElement: () => ({ getContext: () => canvasAvailable ? { measureText: text => ({ width: text.length * 8 }) } : null }),
      fonts: {
        ready: Promise.resolve(),
        addEventListener: (_event, callback) => { fontsChanged = callback; },
        removeEventListener() {},
      },
    },
  };
  const text = "An example sentence beyond one line";
  const events = [];
  const layouts = [];
  const onDiagnostic = event => { events.push(event); throw new Error("caller error"); };
  const controller = observeKowrap(element, { text, locale: "en", strategy: "greedy", onDiagnostic }, value => layouts.push(value));
  try {
    assert.deepEqual(events.map(event => [event.phase, event.status]), [["measurement", "ready"], ["wrapping", "computed"]]);
    assert.equal(events[0].measureCache, "created");
    assert.equal(events[0].cause, "initial");
    assert.equal(events[0].width, 100);
    assert.ok(events[0].durationMs >= 0);
    assert.deepEqual(events[1].plan.decisions.map(({ start, end, width }) => ({ start, end, width })), layouts[0].lines.map(({ start, end, width }) => ({ start, end, width })));
    assert.equal(events[1].locale, "en");
    assert.equal(events[1].strategy, "greedy");
    assert.ok(!JSON.stringify(events).includes(text));
    notify([{ contentRect: { width: 100 } }]);
    assert.equal(events.at(-1).status, "unchanged");
    assert.equal(events.at(-1).measureCache, "reused");
    assert.equal(events.at(-1).cause, "resize");
    assert.equal(layouts.length, 1);
    windowResize();
    assert.equal(events.at(-2).cause, "window-resize");
    assert.equal(events.at(-2).measureCache, "reused");
    fontsChanged();
    assert.equal(events.at(-2).cause, "font");
    assert.equal(events.at(-2).measureCache, "created");
    width = 0;
    notify([{ contentRect: { width } }]);
    assert.equal(events.at(-2).status, "unavailable");
    assert.equal(events.at(-2).reason, "nonpositive-width");
    assert.equal(events.at(-1).status, "fallback");
    assert.equal(layouts.at(-1).measured, false);
    width = 100;
    canvasAvailable = false;
    fontsChanged();
    assert.equal(events.at(-2).reason, "measurement-error");
    assert.equal(events.at(-1).reason, "measurement-unavailable");
    canvasAvailable = true;
    controller.refresh();
    assert.equal(events.at(-2).cause, "refresh");
    assert.equal(events.at(-2).measureCache, "created");
    controller.update({ text, locale: "en" });
    const previous = events.length;
    controller.refresh();
    assert.equal(events.length, previous, "removing the callback disables runtime tracing");
  } finally {
    controller.destroy();
  }
});

test("disabled runtime diagnostics do not read performance clock or log", () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "performance");
  const view = { getComputedStyle: () => ({ width: "100px", font: "16px sans-serif" }), addEventListener() {}, removeEventListener() {} };
  const element = {
    clientWidth: 100,
    closest: () => null,
    ownerDocument: { defaultView: view, createElement: () => ({ getContext: () => ({ measureText: text => ({ width: text.length * 8 }) }) }) },
  };
  Object.defineProperty(globalThis, "performance", { configurable: true, value: { now: () => { throw new Error("disabled tracing read the clock"); } } });
  let controller;
  try {
    controller = observeKowrap(element, { text: "No tracing" }, result => assert.ok(result.measured));
    controller.refresh();
  } finally {
    controller?.destroy();
    if (original) Object.defineProperty(globalThis, "performance", original);
    else delete globalThis.performance;
  }
});
