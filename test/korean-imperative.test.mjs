import test from "node:test";
import assert from "node:assert/strict";
import { wrap } from "@oddmash/juliya";
import { isKoreanAdverbPredicateBoundary } from "../dist/core/korean-boundaries.js";

test("recognizes imperative and propositive forms with known predicate stems", () => {
  for (const word of ["시작하세요", "확인하세요", "보세요", "먹으세요", "시작하십시오", "읽으십시오", "합시다", "봅시다", "읽읍시다", "시작하자", "읽자"]) {
    assert.ok(isKoreanAdverbPredicateBoundary("함께", word), word);
  }
  for (const word of ["의자", "감자", "상자", "과자", "문자", "하자", "고시다", "모자"]) {
    assert.equal(isKoreanAdverbPredicateBoundary("다시", word), false, word);
  }
});

test("keeps a feasible imperative pair without increasing line count", () => {
  const text = "새로운 작업을 지금 함께 시작하세요";
  const options = { locale: "ko", width: 8, measure: value => value.length };
  const lines = wrap(text, options);
  assert.deepEqual(lines.map(line => line.text), ["새로운 작업을 ", "지금 ", "함께 시작하세요"]);
  assert.equal(lines.length, wrap(text, { ...options, strategy: "greedy" }).length);
  assert.equal(lines.map(line => line.text + line.breakAfter).join(""), text);
});
