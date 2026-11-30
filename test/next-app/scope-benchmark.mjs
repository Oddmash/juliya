import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium, firefox, webkit } from "playwright";

const engines = { chromium, firefox, webkit };
const requested = process.argv.slice(2);
const names = requested.length ? requested : Object.keys(engines);
const origin = "http://juliya-benchmark.test";
const results = [];
for (const name of names) {
  const engine = engines[name];
  if (!engine) throw new TypeError(`Unknown browser: ${name}`);
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });
    await page.route(`${origin}/`, route => route.fulfill({ contentType: "text/html; charset=utf-8", body: '<!doctype html><meta charset="utf-8"><style>article{width:700px} p{font:17px/1.8 sans-serif}</style><article></article>' }));
    await page.route(`${origin}/dist/**`, async route => {
      const path = new URL(route.request().url()).pathname.slice("/dist/".length);
      await route.fulfill({ contentType: "text/javascript", body: await readFile(new URL(`../../dist/${path}`, import.meta.url)) });
    });
    for (const count of [10, 100, 500]) {
      for (const mode of ["individual", "scope"]) {
        const samples = [];
        for (let run = 0; run < 3; run++) {
          await page.goto(origin);
          const sample = await page.evaluate(async ({ count, mode }) => {
            const { mountKowrap, mountJuliyaScope } = await import("/dist/dom/index.js");
            const root = document.querySelector("article");
            const source = "읽기 좋은 문장을 만들기 위해 한국어 의미 단위와 실제 본문 폭을 함께 고려합니다. ";
            for (let i = 0; i < count; i++) {
              const node = document.createElement("p");
              node.textContent = source.repeat(2);
              root.append(node);
            }
            const original = root.innerHTML;
            const frames = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))));
            let scopeScans = 0;
            const query = root.querySelectorAll.bind(root);
            root.querySelectorAll = (...args) => { scopeScans++; return query(...args); };
            await document.fonts.ready;
            await frames();
            let mutations = 0;
            const observer = new MutationObserver(records => { mutations += records.length; });
            observer.observe(root, { subtree: true, childList: true, attributes: true, characterData: true });
            let longTasks = 0;
            let layoutShift = 0;
            const performanceObservers = [];
            for (const type of ["longtask", "layout-shift"]) {
              if (!PerformanceObserver.supportedEntryTypes.includes(type)) continue;
              const monitor = new PerformanceObserver(list => {
                for (const entry of list.getEntries()) {
                  if (type === "longtask") longTasks++;
                  else if (!entry.hadRecentInput) layoutShift += entry.value;
                }
              });
              monitor.observe({ type, buffered: false });
              performanceObservers.push(monitor);
            }
            let measurements = 0;
            let resizeDeliveries = 0;
            const observers = new Set();
            const NativeResizeObserver = window.ResizeObserver;
            window.ResizeObserver = class extends NativeResizeObserver {
              constructor(callback) { super((entries, observer) => { resizeDeliveries++; callback(entries, observer); }); observers.add(this); }
              disconnect() { observers.delete(this); super.disconnect(); }
            };
            const originalMeasure = CanvasRenderingContext2D.prototype.measureText;
            CanvasRenderingContext2D.prototype.measureText = function (text) { measurements++; return originalMeasure.call(this, text); };
            const start = performance.now();
            const controllers = mode === "scope"
              ? [mountJuliyaScope(root, { include: ["p"], locale: "ko" })]
              : Array.from(query("p"), element => mountKowrap(element, { inline: true, locale: "ko" }));
            const mountMs = performance.now() - start;
            await frames();
            const settleMs = performance.now() - start;
            const resizeStart = performance.now();
            root.style.width = "420px";
            await frames();
            const resizeMs = performance.now() - resizeStart;
            const measuredScans = scopeScans;
            const textPreserved = [...query("p")].every(node => node.textContent === source.repeat(2));
            const fits = [...query("p")].every(node => node.scrollWidth <= node.clientWidth + 1);
            const disposeStart = performance.now();
            controllers.forEach(controller => controller.destroy());
            const disposeMs = performance.now() - disposeStart;
            await frames();
            observer.disconnect();
            performanceObservers.forEach(monitor => monitor.disconnect());
            const activeObservers = observers.size;
            CanvasRenderingContext2D.prototype.measureText = originalMeasure;
            window.ResizeObserver = NativeResizeObserver;
            return { mountMs, settleMs, resizeMs, disposeMs, mutations, longTasks, layoutShift, measurements, resizeDeliveries, activeObservers, scopeScans: measuredScans, textPreserved, fits, restored: root.innerHTML === original, ...(root.innerHTML !== original ? { expected: original.slice(0, 350), actual: root.innerHTML.slice(0, 350) } : {}) };
          }, { count, mode });
          assert.ok(sample.textPreserved && sample.fits && sample.restored && sample.activeObservers === 0 && (mode === "individual" ? sample.scopeScans === 0 : sample.scopeScans > 0), JSON.stringify({ count, mode, sample }));
          samples.push(sample);
        }
        const median = key => samples.map(sample => sample[key]).sort((a, b) => a - b)[1];
        results.push({ browser: name, count, mode, ...Object.fromEntries(["mountMs", "settleMs", "resizeMs", "disposeMs", "mutations", "longTasks", "layoutShift", "measurements", "resizeDeliveries", "activeObservers", "scopeScans"].map(key => [key, median(key)])) });
      }
    }
  } finally {
    await browser.close();
  }
}
console.log(JSON.stringify({ results }, null, 2));
