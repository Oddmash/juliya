import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium, firefox, webkit } from "playwright";

const engines = { chromium, firefox, webkit };
const requested = process.argv.slice(2);
const names = requested.length ? requested : Object.keys(engines);
const origin = "http://juliya-benchmark.test";
const workloads = [
  ...[10, 100, 500].map(count => ({ count, workload: "short" })),
  { count: 24, workload: "long-mixed" },
];
const repetitions = 3;
const historicalDist = process.env.JULIYA_BASELINE_DIST;
if (historicalDist) {
  const historicalManifest = JSON.parse(await readFile(join(historicalDist, "../package.json"), "utf8"));
  assert.equal(historicalManifest.version, "0.4.4", "The optional comparison must point at a built v0.4.4 tree");
}

const runSample = async ({ count, mode, workload }) => {
  const historical = mode === "legacy";
  const library = await import(historical ? "/baseline-dist/dom/index.js" : "/dist/dom/index.js");
  const mountJuliya = historical ? library.mountKowrap : library.mountJuliya;
  const { mountJuliyaScope } = library;
  const root = document.querySelector("article");
  const long = workload === "long-mixed";
  const sources = [
    { locale: "ko", text: "브라우저의 실제 글꼴과 너비를 사용하면 문장을 자연스럽게 읽는 데 도움이 됩니다. 기술 문서에는 여러 가지 용어와 링크가 함께 등장하므로 원문을 유지하는 것도 중요합니다. " },
    { locale: "en", text: "A technical article combines explanatory paragraphs with links, emphasis, and identifiers such as Intl.Segmenter. Its layout should respond to changes in typography and available width without replacing the original content. " },
    { locale: "ja", text: "技術文書には説明文、強調表現、リンクが含まれます。表示領域やフォントが変化したときも、元の文章を保ちながら自然な位置で改行できることが重要です。 " },
    { locale: "zh", text: "技术文档包含解释、链接和强调内容。字体以及容器宽度发生变化时，应重新测量，同时保留原始文字和标点符号，以便用户阅读和复制。 " },
  ];
  const short = "읽기 좋은 문장을 만들기 위해 한국어 의미 단위와 실제 본문 폭을 함께 고려합니다. ";
  for (let i = 0; i < count; i++) {
    const node = document.createElement("p");
    const source = sources[i % sources.length];
    if (long) {
      node.lang = source.locale;
      node.dataset.juliyaLocale = source.locale;
      node.append(source.text.repeat(2));
      const emphasis = document.createElement("em");
      emphasis.textContent = source.text;
      node.append(emphasis, source.text.repeat(2));
    } else node.textContent = short.repeat(2);
    root.append(node);
  }
  if (long) root.className = "long";
  const expected = root.cloneNode(true);
  const frames = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const query = root.querySelectorAll.bind(root);
  const expectedParagraphs = () => [...expected.querySelectorAll("p")];
  const paragraphs = () => [...query("p")];
  const verifyText = () => {
    const actual = paragraphs();
    const reference = expectedParagraphs();
    return actual.length === reference.length && actual.every((node, i) => node.textContent === reference[i].textContent);
  };
  const verifyFits = () => paragraphs().every(node => node.scrollWidth <= node.clientWidth + 1);
  const checks = [];
  const check = phase => checks.push({ phase, textPreserved: verifyText(), fits: verifyFits() });
  const breakPositions = paragraph => [...paragraph.querySelectorAll("br[data-kowrap-break]")].map(br => {
    const range = document.createRange();
    range.selectNodeContents(paragraph);
    range.setEndBefore(br);
    return range.toString().length;
  });

  await document.fonts.ready;
  await frames();

  let scopeScans = 0;
  root.querySelectorAll = (...args) => { scopeScans++; return query(...args); };
  let mutations = 0;
  const monitor = new MutationObserver(records => { mutations += records.length; });
  monitor.observe(root, { subtree: true, childList: true, attributes: true, characterData: true });

  const supported = PerformanceObserver.supportedEntryTypes;
  let longTasks = supported.includes("longtask") ? 0 : null;
  let layoutShift = supported.includes("layout-shift") ? 0 : null;
  const performanceObservers = [];
  for (const type of ["longtask", "layout-shift"]) {
    if (!supported.includes(type)) continue;
    const observer = new PerformanceObserver(list => {
      for (const entry of list.getEntries()) {
        if (type === "longtask") longTasks++;
        else if (!entry.hadRecentInput) layoutShift += entry.value;
      }
    });
    observer.observe({ type, buffered: false });
    performanceObservers.push(observer);
  }

  let measurements = 0;
  let canvasAllocations = 0;
  let resizeDeliveries = 0;
  let mutationDeliveries = 0;
  const resizeObservers = new Set();
  const mutationObservers = new Set();
  const registrations = new Map();
  const watched = (target, event) => (
    (target === window && event === "resize")
    || (target === document && event === "visibilitychange")
    || (target === document.fonts && event === "loadingdone")
  );
  const NativeResizeObserver = window.ResizeObserver;
  const NativeMutationObserver = window.MutationObserver;
  const originalMeasure = CanvasRenderingContext2D.prototype.measureText;
  const originalCreate = Document.prototype.createElement;
  const originalAdd = EventTarget.prototype.addEventListener;
  const originalRemove = EventTarget.prototype.removeEventListener;
  window.ResizeObserver = class extends NativeResizeObserver {
    constructor(callback) {
      super((entries, observer) => { resizeDeliveries++; callback(entries, observer); });
      resizeObservers.add(this);
    }
    disconnect() { resizeObservers.delete(this); super.disconnect(); }
  };
  window.MutationObserver = class extends NativeMutationObserver {
    constructor(callback) {
      super((records, observer) => { mutationDeliveries++; callback(records, observer); });
      mutationObservers.add(this);
    }
    disconnect() { mutationObservers.delete(this); super.disconnect(); }
  };
  CanvasRenderingContext2D.prototype.measureText = function (text) {
    measurements++;
    return originalMeasure.call(this, text);
  };
  Document.prototype.createElement = function (name, ...args) {
    if (String(name).toLowerCase() === "canvas") canvasAllocations++;
    return originalCreate.call(this, name, ...args);
  };
  const eventKey = (target, event) => target === window ? "window:" + event : target === document ? "document:" + event : "fonts:" + event;
  EventTarget.prototype.addEventListener = function (event, callback, ...args) {
    if (callback && watched(this, event)) {
      const key = eventKey(this, event);
      if (!registrations.has(key)) registrations.set(key, new Set());
      registrations.get(key).add(callback);
    }
    return originalAdd.call(this, event, callback, ...args);
  };
  EventTarget.prototype.removeEventListener = function (event, callback, ...args) {
    if (watched(this, event)) registrations.get(eventKey(this, event))?.delete(callback);
    return originalRemove.call(this, event, callback, ...args);
  };

  const resources = () => ({
    activeResizeObservers: resizeObservers.size,
    activeMutationObservers: mutationObservers.size,
    activeListeners: [...registrations.values()].reduce((sum, set) => sum + set.size, 0),
  });
  const counters = () => ({ measurements, canvasAllocations, resizeDeliveries, mutationDeliveries, scopeScans, mutations });
  const snapshot = () => ({ time: performance.now(), ...counters() });
  const delta = before => ({ ms: performance.now() - before.time, ...Object.fromEntries(Object.entries(counters()).map(([key, value]) => [key, value - before[key]])) });
  const heap = () => performance.memory?.usedJSHeapSize ?? null;
  const options = node => ({ inline: true, protectInlineCode: true, locale: node.dataset.juliyaLocale || "ko" });
  const mount = () => mode === "scope"
    ? [mountJuliyaScope(root, { include: ["p"], locale: "ko" })]
    : paragraphs().map(node => mountJuliya(node, options(node)));
  const phases = {};
  const runPhase = async (phase, action) => {
    const before = snapshot();
    await action();
    await frames();
    phases[phase] = delta(before);
    check(phase);
  };
  const heapBefore = heap();
  let controllers = [];
  let font;
  let fontLoading;
  try {
    if (long) {
      font = new FontFace("JuliyaBenchmark", "url(/benchmark-font.woff2)");
      document.fonts.add(font);
      fontLoading = font.load();
      if (font.status !== "loading") throw new Error("The font fixture must remain pending until the font phase");
    }
    const start = snapshot();
    controllers = mount();
    const mountMs = performance.now() - start.time;
    await frames();
    const settleMs = performance.now() - start.time;
    phases.mount = delta(start);
    check("mount");
    const mountedResources = resources();
    const initialBreaks = !long && mode === "scope" ? breakPositions(paragraphs()[0]) : null;
    await runPhase("resize", () => { root.style.width = "420px"; });
    const resizedBreaks = initialBreaks ? breakPositions(paragraphs()[0]) : null;
    const resizedWidth = root.style.width;
    const resizeMs = phases.resize.ms;
    const resizeScans = scopeScans;
    if (long) {
      await runPhase("unchangedRefresh", () => controllers.forEach(controller => controller.refresh()));
      await runPhase("font", async () => {
        await window.releaseBenchmarkFont();
        await fontLoading;
        await document.fonts.ready;
      });
      await runPhase("style", () => {
        const reference = expectedParagraphs();
        paragraphs().forEach((node, i) => {
          node.querySelector("em").style.letterSpacing = "1px";
          reference[i].querySelector("em").style.letterSpacing = "1px";
        });
      });
      await runPhase("locale", () => {
        const change = node => { node.lang = "en"; node.dataset.juliyaLocale = "en"; };
        change(paragraphs()[0]);
        change(expectedParagraphs()[0]);
        if (mode !== "scope") controllers[0].update(options(paragraphs()[0]));
      });
      await runPhase("content", () => {
        const added = " Revised paragraph. ";
        paragraphs()[1].append(added);
        expectedParagraphs()[1].append(added);
      });
    }

    const measuredScans = scopeScans;
    const measuredCounters = counters();
    const heapMounted = heap();
    const disposeStart = performance.now();
    controllers.forEach(controller => controller.destroy());
    controllers = [];
    const disposeMs = performance.now() - disposeStart;
    await frames();
    const restored = root.innerHTML === expected.innerHTML;
    const restoredMarkup = restored ? {} : { expected: expected.innerHTML.slice(0, 350), actual: root.innerHTML.slice(0, 350) };
    const cleaned = resources();
    const heapDestroyed = heap();
    const beforeIdle = snapshot();
    // Exercise post-destroy notifications; their detached owner must not measure or rescan.
    root.style.width = "400px";
    root.append(document.createElement("p"));
    root.lastChild.remove();
    window.dispatchEvent(new Event("resize"));
    document.dispatchEvent(new Event("visibilitychange"));
    document.fonts.dispatchEvent(new Event("loadingdone"));
    await frames();
    const afterDestroy = delta(beforeIdle);
    const observedPerformance = { longTasks, layoutShift };

    let resizeReference = null;
    if (initialBreaks) {
      // A fresh scope at the new width is an independent correctness reference,
      // deliberately outside both the timed phases and their cost counters.
      const referenceRoot = document.createElement("article");
      referenceRoot.style.width = resizedWidth;
      referenceRoot.append(expectedParagraphs()[0].cloneNode(true));
      document.body.append(referenceRoot);
      const reference = mountJuliyaScope(referenceRoot, { include: ["p"], locale: "ko" });
      try {
        await frames();
        resizeReference = { initial: initialBreaks, resized: resizedBreaks, fresh: breakPositions(referenceRoot.querySelector("p")) };
      } finally {
        reference.destroy();
        referenceRoot.remove();
      }
      await frames();
      Object.assign(resizeReference, resources());
    }

    let remount = null;
    if (long) {
      const startRemount = snapshot();
      controllers = mount();
      await frames();
      const fresh = delta(startRemount);
      check("remount");
      const beforeRefresh = snapshot();
      controllers.forEach(controller => controller.refresh());
      await frames();
      const reused = delta(beforeRefresh);
      controllers.forEach(controller => controller.destroy());
      controllers = [];
      await frames();
      remount = { measurements: fresh.measurements, canvasAllocations: fresh.canvasAllocations, reusedMeasurements: reused.measurements, reusedCanvasAllocations: reused.canvasAllocations, ...resources(), restored: root.innerHTML === expected.innerHTML };
    }
    return {
      mountMs, settleMs, resizeMs, disposeMs, ...measuredCounters, ...observedPerformance,
      scopeScans: measuredScans, resizeScans, phases, checks, mountedResources, ...cleaned,
      heap: { before: heapBefore, mounted: heapMounted, destroyed: heapDestroyed },
      afterDestroy, remount, resizeReference, restored, ...restoredMarkup,
      loadedFont: font?.status ?? null,
    };
  } finally {
    controllers.forEach(controller => controller.destroy());
    monitor.disconnect();
    performanceObservers.forEach(observer => observer.disconnect());
    if (font) document.fonts.delete(font);
    EventTarget.prototype.addEventListener = originalAdd;
    EventTarget.prototype.removeEventListener = originalRemove;
    Document.prototype.createElement = originalCreate;
    CanvasRenderingContext2D.prototype.measureText = originalMeasure;
    window.ResizeObserver = NativeResizeObserver;
    window.MutationObserver = NativeMutationObserver;
  }
};


const runMemoryCycles = async count => {
  const { mountJuliyaScope } = await import("/dist/dom/index.js");
  const frames = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const sources = [
    ["ko", "실제 화면 크기에 맞추어 문장이 자연스럽게 줄바꿈되는지 확인합니다. "],
    ["en", "Readable technical documentation preserves the original words and inline markup while responding to measured width. "],
    ["ja", "画面幅に合わせて自然な改行を測定し、元の文章とマークアップを維持します。 "],
    ["zh", "根据实际页面宽度重新计算自然换行，同时保留原文和行内标记。 "],
  ];
  for (let cycle = 0; cycle < count; cycle++) {
    const root = document.createElement("article");
    for (let i = 0; i < 24; i++) {
      const [locale, text] = sources[i % sources.length];
      const paragraph = document.createElement("p");
      paragraph.lang = locale;
      paragraph.dataset.juliyaLocale = locale;
      const emphasis = document.createElement("em");
      emphasis.textContent = text;
      paragraph.append(text.repeat(2), emphasis, text.repeat(2));
      root.append(paragraph);
    }
    const original = root.innerHTML;
    document.body.append(root);
    const scope = mountJuliyaScope(root, { include: ["p"] });
    await frames();
    root.style.width = "420px";
    await frames();
    if (!root.querySelector("br[data-kowrap-break]")) throw new Error("Memory workload did not generate any breaks");
    scope.destroy();
    if (root.innerHTML !== original) throw new Error("Memory workload did not restore author markup");
    root.remove();
    await frames();
  }
};
const collectChromiumMemory = async (page) => {
  await page.goto(origin);
  const cdp = await page.context().newCDPSession(page);
  try {
    const snapshot = async () => {
      await cdp.send("HeapProfiler.collectGarbage");
      const heap = await cdp.send("Runtime.getHeapUsage");
      const dom = await cdp.send("Memory.getDOMCounters");
      return { ...heap, ...dom };
    };
    const warmupCycles = 3;
    const measuredCycles = 10;
    // Warm module and font caches before establishing the reference snapshot.
    await page.evaluate(runMemoryCycles, warmupCycles);
    const before = await snapshot();
    await page.evaluate(runMemoryCycles, measuredCycles);
    const after = await snapshot();
    return {
      browser: "chromium", warmupCycles, measuredCycles, before, after,
      delta: Object.fromEntries(Object.entries(after).filter(([key, value]) => typeof value === "number" && typeof before[key] === "number").map(([key, value]) => [key, value - before[key]])),
      note: "Explicit GC and Chromium CDP counters provide a bounded observation, not a universal retained-memory guarantee.",
    };
  } finally {
    await cdp.detach();
  }
};

const assertClean = ({ activeResizeObservers, activeMutationObservers, activeListeners }) => {
  assert.equal(activeResizeObservers, 0);
  assert.equal(activeMutationObservers, 0);
  assert.equal(activeListeners, 0);
};
const verifySample = (sample, mode, workload) => {
  assert.ok(sample.checks.every(({ textPreserved, fits }) => textPreserved && fits), JSON.stringify(sample.checks));
  assert.ok(sample.restored, JSON.stringify({ expected: sample.expected, actual: sample.actual }));
  assertClean(sample);
  assert.equal(sample.afterDestroy.measurements, 0);
  assert.equal(sample.afterDestroy.canvasAllocations, 0);
  assert.equal(sample.afterDestroy.scopeScans, 0);
  assert.equal(sample.afterDestroy.resizeDeliveries, 0);
  assert.equal(sample.afterDestroy.mutationDeliveries, 0);
  assert.ok(sample.mountedResources.activeResizeObservers > 0 && sample.mountedResources.activeMutationObservers > 0 && sample.mountedResources.activeListeners > 0);
  if (mode === "individual") assert.equal(sample.scopeScans, 0);
  else {
    // The released 500-paragraph workload measured a median of four scope scans.
    // Leave double that observed budget for delivery-order differences, not O(n) scans.
    assert.ok(sample.resizeScans > 0 && (workload !== "short" || sample.resizeScans <= 8), JSON.stringify({ resizeScans: sample.resizeScans }));
  }
  if (mode === "scope" && workload === "short") {
    assert.ok(sample.phases.resize.measurements > 0);
    assert.ok(sample.resizeReference.resized.length > 0);
    assert.notDeepEqual(sample.resizeReference.resized, sample.resizeReference.initial, "The resize must change the generated break positions");
    assert.deepEqual(sample.resizeReference.resized, sample.resizeReference.fresh, "Resize must match a fresh scope at the same width");
    assertClean(sample.resizeReference);
  }
  if (workload === "long-mixed") {
    assert.equal(sample.loadedFont, "loaded");
    assert.equal(sample.phases.unchangedRefresh.measurements, 0);
    assert.equal(sample.phases.unchangedRefresh.canvasAllocations, 0);
    for (const phase of ["font", "style", "locale", "content"]) assert.ok(sample.phases[phase].measurements > 0, JSON.stringify({ mode, workload, phase, counters: sample.phases[phase] }));
    assert.ok(sample.remount.measurements > 0 && sample.remount.canvasAllocations > 0 && sample.remount.restored);
    assert.equal(sample.remount.reusedMeasurements, 0);
    assert.equal(sample.remount.reusedCanvasAllocations, 0);
    assertClean(sample.remount);
  }
};

const median = values => {
  if (values.some(value => value === null)) return null;
  return [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
};
const medianFields = (samples, keys) => Object.fromEntries(keys.map(key => [key, median(samples.map(sample => sample[key]))]));
const results = [];
const comparisons = [];
const historicalComparisons = [];
const memoryAudits = [];
for (const name of names) {
  const engine = engines[name];
  if (!engine) throw new TypeError("Unknown browser: " + name);
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });
    await page.route(origin + "/", route => route.fulfill({ contentType: "text/html; charset=utf-8", body: '<!doctype html><meta charset="utf-8"><style>article{width:700px} p{font:17px/1.8 sans-serif}.long p{font-family:JuliyaBenchmark,sans-serif}</style><article></article>' }));
    let releaseFont;
    let fontGate = Promise.resolve();
    await page.exposeFunction("releaseBenchmarkFont", () => releaseFont?.());
    await page.route(origin + "/benchmark-font.woff2", async route => {
      await fontGate;
      await route.fulfill({ contentType: "font/woff2", body: await readFile(new URL("../../site/app/fonts/geist-mono-ascii.woff2", import.meta.url)) });
    });
    await page.route(origin + "/dist/**", async route => {
      const path = new URL(route.request().url()).pathname.slice("/dist/".length);
      await route.fulfill({ contentType: "text/javascript", body: await readFile(new URL("../../dist/" + path, import.meta.url)) });
    });
    if (historicalDist) await page.route(origin + "/baseline-dist/**", async route => {
      const path = new URL(route.request().url()).pathname.slice("/baseline-dist/".length);
      await route.fulfill({ contentType: "text/javascript", body: await readFile(join(historicalDist, path)) });
    });
    for (const { count, workload } of workloads) {
      const paired = { individual: [], scope: [] };
      const historicalSamples = [];
      // Interleave modes and reverse their order on alternating repetitions.
      for (let run = 0; run < repetitions; run++) {
        const modes = run % 2 ? ["scope", "individual"] : ["individual", "scope"];
        // Include the pinned release on representative workloads, but do not use its weaker
        // restoration contract as the candidate pass/fail threshold.
        if (historicalDist && (count === 100 || workload === "long-mixed")) {
          if (run % 2) modes.unshift("legacy");
          else modes.push("legacy");
        }
        for (const mode of modes) {
          fontGate = workload === "long-mixed" ? new Promise(resolve => { releaseFont = resolve; }) : Promise.resolve();
          await page.goto(origin);
          const sample = await page.evaluate(runSample, { count, mode, workload });
          if (mode === "legacy") historicalSamples.push(sample);
          else {
            verifySample(sample, mode, workload);
            paired[mode].push(sample);
          }
        }
      }
      const fields = ["mountMs", "settleMs", "resizeMs", "disposeMs", "mutations", "longTasks", "layoutShift", "measurements", "canvasAllocations", "resizeDeliveries", "mutationDeliveries", "scopeScans", "resizeScans", "activeResizeObservers", "activeMutationObservers", "activeListeners"];
      for (const mode of ["individual", "scope"]) {
        const samples = paired[mode];
        results.push({
          browser: name, workload, count, mode,
          ...medianFields(samples, fields),
          phases: Object.fromEntries(Object.keys(samples[0].phases).map(phase => [phase, medianFields(samples.map(sample => sample.phases[phase]), Object.keys(samples[0].phases[phase]))])),
          heap: medianFields(samples.map(sample => sample.heap), ["before", "mounted", "destroyed"]),
          mountedResources: medianFields(samples.map(sample => sample.mountedResources), ["activeResizeObservers", "activeMutationObservers", "activeListeners"]),
          afterDestroy: medianFields(samples.map(sample => sample.afterDestroy), Object.keys(samples[0].afterDestroy)),
          remount: samples[0].remount ? medianFields(samples.map(sample => sample.remount), ["measurements", "canvasAllocations", "reusedMeasurements", "reusedCanvasAllocations", "activeResizeObservers", "activeMutationObservers", "activeListeners"]) : null,
          verifiedSamples: samples.length,
          resizeReference: samples[0].resizeReference,
        });
      }
      if (historicalSamples.length) {
        const legacy = historicalSamples;
        const candidate = paired.individual;
        historicalComparisons.push({
          reference: "v0.4.4", browser: name, workload, count,
          referenceMetrics: medianFields(legacy, fields),
          candidateMetrics: medianFields(candidate, fields),
          referenceHeap: medianFields(legacy.map(sample => sample.heap), ["before", "mounted", "destroyed"]),
          candidateHeap: medianFields(candidate.map(sample => sample.heap), ["before", "mounted", "destroyed"]),
          candidateToReferenceResizeTime: median(candidate.map((sample, i) => sample.resizeMs / legacy[i].resizeMs)),
          candidateToReferenceMeasurements: median(candidate.map((sample, i) => sample.measurements / legacy[i].measurements)),
          referenceChecks: {
            sourceAndWidth: legacy.every(sample => sample.checks.every(check => check.textPreserved && check.fits)),
            exactMarkupRestoration: legacy.every(sample => sample.restored),
            resourcesReleased: legacy.every(sample => sample.activeResizeObservers === 0 && sample.activeMutationObservers === 0 && sample.activeListeners === 0),
          },
        });
      }
      const relative = key => median(paired.scope.map((sample, i) => sample.phases.resize[key] / paired.individual[i].phases.resize[key]));
      const ratio = relative("ms");
      const measurementRatio = relative("measurements");
      // Previous 500-paragraph measurements showed equal Canvas measurements.
      // This deterministic budget permits 10% headroom but rejects repeated planning.
      if (workload === "short") assert.ok(Number.isFinite(measurementRatio) && measurementRatio > 0 && measurementRatio <= 1.1, JSON.stringify({ browser: name, count, measurementRatio }));
      comparisons.push({
        browser: name, workload, count,
        resizeTimeRatio: ratio,
        resizeMeasurementRatio: measurementRatio,
        // Timing is observational: runner noise, browser timers and fonts affect ratios.
        exceedsObservedTimeBudget: workload === "short" && count === 500 ? ratio > 2 : null,
      });
    }
    if (name === "chromium") memoryAudits.push(await collectChromiumMemory(page));
  } finally {
    await browser.close();
  }
}
console.log(JSON.stringify({ results, comparisons, historicalComparisons, memoryAudits, timingNote: "2x median paired resize time is an observational large-workload budget, not a wall-clock CI gate.", heapNote: "Heap values are optional nonstandard browser snapshots, not retained-heap or GC evidence." }, null, 2));
