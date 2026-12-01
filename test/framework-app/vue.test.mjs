import assert from "node:assert/strict";
import test from "node:test";
import { initDOM } from "./dom.mjs";
import { kowrapDirective, juliyaDirective, juliyaScopeDirective } from "@oddmash/juliya/vue";

test("Vue 3 mounts a directive, applies reactive options and unmounts", async () => {
  const dom = initDOM();
  const { createApp, h, ref, withDirectives, nextTick } = await import("vue");
  const text = ref("한국어 줄바꿈");
  const breaks = ref([3]);
  const app = createApp({ setup: () => () => withDirectives(h("p", { id: "target" }), [[juliyaDirective, { text: text.value, forcedBreaks: breaks.value }]]) });
  try {
    app.mount("#root");
    const node = document.getElementById("target");
    assert.equal(node.textContent, text.value);
    assert.equal(node.querySelectorAll("br").length, 1);
    breaks.value = [];
    text.value = "새로운 문장";
    await nextTick();
    assert.equal(node.textContent, text.value);
    assert.equal(node.querySelectorAll("br").length, 0);
  } finally {
    app.unmount();
    dom.window.close();
  }
});

test("Vue aliases are identical", () => assert.equal(juliyaDirective, kowrapDirective));

test("Vue scope directive restores before reactive children update", async () => {
  const dom = initDOM();
  const { createApp, h, ref, withDirectives, nextTick } = await import("vue");
  const text = ref("한국어 줄바꿈 문장입니다.");
  const app = createApp({ setup: () => () => withDirectives(h("article", [h("p", { id: "scoped" }, text.value)]), [[juliyaScopeDirective, { include: ["p"] }]]) });
  try {
    app.mount("#root");
    const target = document.getElementById("scoped");
    assert.equal(dom.window.getComputedStyle(target).whiteSpace, "pre-wrap");
    text.value = "새 문장입니다.";
    await nextTick();
    assert.equal(target.textContent, text.value);
    assert.equal(dom.window.getComputedStyle(target).whiteSpace, "pre-wrap");
  } finally {
    app.unmount();
    dom.window.close();
  }
});
