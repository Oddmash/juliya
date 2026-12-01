import test from "node:test";
import assert from "node:assert/strict";
import { wrap, wrapWithDiagnostics } from "@oddmash/juliya";

const measure = value => value.length;
const boundaryPreference = (text, width) => {
  const { lines, diagnostics } = wrapWithDiagnostics(text, { locale: "ko", width, measure });
  assert.equal(lines[0].text.trim(), "함께");
  const slack = (width - lines[0].width) / width;
  return diagnostics.decisions[0].cost - slack ** 2;
};

test("recognizes imperative and propositive forms through public wrapping diagnostics", () => {
  for (const word of ["시작하세요", "확인하세요", "보세요", "먹으세요", "시작하십시오", "읽으십시오", "합시다", "봅시다", "엽시다", "읽읍시다", "시작하자", "읽자"]) {
    assert.ok(Math.abs(boundaryPreference("함께 " + word, Math.max(2, word.length)) - 0.65) < 1e-9, word);
  }
  for (const word of ["의자", "감자", "상자", "과자", "문자", "하자", "고시다", "모자", "피자", "주자", "서자"]) {
    assert.ok(Math.abs(boundaryPreference("함께 " + word, Math.max(2, word.length)) - 0.06) < 1e-9, word);
  }
  assert.ok(Math.abs(boundaryPreference("함께 피자 먹자", 2) - 0.06) < 1e-9);
});

test("keeps a feasible imperative pair without increasing line count", () => {
  const text = "새로운 작업을 지금 함께 시작하세요";
  const options = { locale: "ko", width: 8, measure };
  const lines = wrap(text, options);
  assert.deepEqual(lines.map(line => line.text), ["새로운 작업을 ", "지금 ", "함께 시작하세요"]);
  assert.equal(lines.length, wrap(text, { ...options, strategy: "greedy" }).length);
  assert.equal(lines.map(line => line.text + line.breakAfter).join(""), text);
});

test("imperative preferences preserve explicit source breaks and grapheme boundaries", () => {
  const text = "함께 👩‍💻 시작하세요\r\n다시 확인하십시오";
  const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  const offsets = new Set([text.length, ...[...segmenter.segment(text)].map(item => item.index)]);
  for (const strategy of ["balanced", "greedy"]) {
    const lines = wrap(text, { locale: "ko", width: 8, measure: value => [...segmenter.segment(value)].length, strategy });
    assert.equal(lines.map(line => line.text + line.breakAfter).join(""), text);
    assert.ok(lines.some(line => line.breakAfter === "\r\n"));
    assert.ok(lines.every(line => offsets.has(line.start) && offsets.has(line.end) && line.width <= 8));
  }
});
