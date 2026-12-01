import { readFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { corpus } from "./evaluate.mjs";

const require = createRequire(new URL("../next-app/package.json", import.meta.url));
const { chromium } = require("playwright");
if (!process.argv[2]) throw new Error("Pass the absolute path to a built v0.6.1 dist directory");
const roots = { baseline: resolve(process.argv[2]), candidate: fileURLToPath(new URL("../../dist", import.meta.url)) };
const fixtures = corpus.filter(item => item.split === "development").map(({ id, locale, text }) => ({ id, locale, text }));
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.route("http://juliya-corpus.test/**", async route => {
    const [name, ...segments] = new URL(route.request().url()).pathname.slice(1).split("/");
    if (!name) return route.fulfill({ contentType: "text/html", body: "<!doctype html><html><body></body></html>" });
    if (!Object.hasOwn(roots, name)) return route.abort();
    const root = resolve(roots[name]);
    const path = resolve(root, ...segments);
    if (!path.startsWith(root + sep)) return route.abort();
    return route.fulfill({ contentType: "text/javascript", body: await readFile(path) });
  });
  await page.goto("http://juliya-corpus.test/");
  const result = await page.evaluate(async fixtures => {
    const { wrap: baseline } = await import("/baseline/core/wrap.js");
    const { wrap: candidate } = await import("/candidate/core/wrap.js");
    await document.fonts.ready;
    const canvas = document.createElement("canvas").getContext("2d");
    const sample = document.createElement("div");
    Object.assign(sample.style, { wordBreak: "normal", overflowWrap: "break-word", whiteSpace: "normal", textWrap: "wrap" });
    document.body.append(sample);
    const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });
    const results = [];
    const closing = /^[、。，．！？；：）］｝〉》」』】〕〗〙〛”’.,!?;:%)\]}]/u;
    const opening = /[（［｛〈《「『【〔〖〘〚“‘(\[{]$/u;
    const japaneseStart = /^[ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶー々〻ゝゞヽヾ]/u;
    const rowFor = (mode, fixture, width, font, lines, widths, breaks, overflow, durationMs) => {
      const locale = fixture.locale;
      const seg = new Intl.Segmenter(locale === "zh" ? "zh-Hans" : locale, { granularity: "word" });
      const words = [...seg.segment(fixture.text)].filter(item => item.isWordLike);
      const wordInterior = breaks.filter(offset => words.some(word => word.index < offset && offset < word.index + word.segment.length)).length;
      const kinsoku = locale === "ja" || locale === "zh" ? breaks.filter(offset => {
        const left = fixture.text.slice(0, offset).trimEnd();
        const right = fixture.text.slice(offset).trimStart();
        return opening.test(left) || closing.test(right) || (locale === "ja" && japaneseStart.test(right));
      }).length : null;
      const mean = widths.reduce((sum, value) => sum + value, 0) / widths.length;
      return { mode, fixture: fixture.id, locale, width, font, lines, breaks, overflow, wordInterior, kinsoku, slackDeviation: Math.sqrt(widths.reduce((sum, value) => sum + ((value - mean) / width) ** 2, 0) / widths.length), durationMs };
    };
    for (const fixture of fixtures) {
      sample.lang = fixture.locale === "zh" ? "zh-Hans" : fixture.locale;
      document.documentElement.lang = sample.lang;
      for (const font of ["16px sans-serif", "18px serif", "20px monospace"]) {
        canvas.font = font;
        const measure = text => canvas.measureText(text).width;
        for (const width of [160, 240, 320, 390, 693]) {
          Object.assign(sample.style, { font, lineHeight: "2", width: width + "px" });
          for (const [mode, wrap] of [["css", null], ["baseline", baseline], ["candidate", candidate]]) {
            const start = performance.now();
            const lines = wrap?.(fixture.text, { locale: fixture.locale, width, measure });
            if (lines && lines.map(line => line.text + line.breakAfter).join("") !== fixture.text) throw new Error("Source mismatch");
            if (lines) {
              sample.replaceChildren(...lines.flatMap((line, index) => [...(index ? [document.createElement("br")] : []), line.text.trimEnd()]));
            } else sample.textContent = fixture.text;
            const overflow = Math.max(0, sample.scrollWidth - sample.clientWidth);
            const durationMs = performance.now() - start;
            const top = sample.getBoundingClientRect().top;
            const lineHeight = parseFloat(getComputedStyle(sample).lineHeight);
            const lineIndex = rect => Math.floor((rect.top - top) / lineHeight);
            const range = document.createRange();
            range.selectNodeContents(sample);
            const byLine = new Map();
            for (const rect of range.getClientRects()) {
              if (rect.width > 0) byLine.set(lineIndex(rect), (byLine.get(lineIndex(rect)) ?? 0) + rect.width);
            }
            const widths = [...byLine.values()];
            const breaks = [];
            if (lines) breaks.push(...lines.slice(0, -1).map(line => line.end));
            else {
              let previousY;
              for (const { index, segment } of graphemes.segment(fixture.text)) {
                range.setStart(sample.firstChild, index);
                range.setEnd(sample.firstChild, index + segment.length);
                const rect = range.getBoundingClientRect();
                if (!rect.width && /^\s$/u.test(segment)) continue;
                const currentY = lineIndex(rect);
                if (previousY !== undefined && currentY !== previousY) breaks.push(index);
                previousY = currentY;
              }
            }
            results.push(rowFor(mode, fixture, width, font, widths.length, widths, breaks, overflow, durationMs));
          }
        }
      }
    }
    return { userAgent: navigator.userAgent, results };
  }, fixtures);
  console.log(JSON.stringify({ browserVersion: browser.version(), ...result }, null, 2));
} finally {
  await browser.close();
}

