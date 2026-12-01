import test from "node:test";
import assert from "node:assert/strict";
import { wrap } from "@oddmash/juliya";
import { boundaryCost } from "../dist/core/scoring.js";

const cost = (locale, fragment, right, following = "") => boundaryCost({ fragment, emergency: false }, right, locale, following);
const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const measure = text => [...segmenter.segment(text)].length;

test("uses bounded context to distinguish Korean predicate and noun homographs", () => {
  for (const [left, right, following] of [["다시", "줄", "수 있다"], ["다시", "볼", "수 없다"], ["직접", "본", "것이 있다"]]) {
    assert.equal(cost("ko", left, right, following), 0.65);
  }
  for (const [left, right, following] of [["다시", "줄", "서세요"], ["다시", "볼", "펜을 찾는다"], ["다시", "줄", "수 제한"], ["직접", "본", "문서가 있다"]]) {
    assert.equal(cost("ko", left, right, following), 0.06);
  }
  assert.equal(cost("ko", "읽어", "주었다."), 0.65);
});

test("preserves sentence punctuation preferences across mixed-script CJK whitespace", () => {
  const text = "A plan. I will start.";
  for (const locale of ["ja", "zh", "zh-Hans"]) {
    const lines = wrap(text, { locale, width: 17, measure: value => value.length });
    assert.deepEqual(lines.map(line => line.text), ["A plan. ", "I will start."]);
  }
  for (const locale of ["ja", "zh"]) {
    const quoted = 'A plan."   We start.';
    const lines = wrap(quoted, { locale, width: 12, measure: value => value.length });
    assert.equal(lines.length, 2);
    assert.equal(lines[0].text.trimEnd(), 'A plan."');
  }
});


test("preserves feasible phrase preferences without increasing line count", () => {
  for (const [locale, text, width, phrase] of [
    ["ko", "이 문서를 다시 줄 수 있다. 다음 단계로 이동한다.", 10, "다시 줄"],
    ["en", "Please confirm the client will run the task before noon.", 17, "will run"],
    ["ja", "この資料を読みます。次の資料も確認します。", 9, "読みます"],
    ["zh", "请保存所有文件并检查三个新的应用程序。", 8, "所有文件"],
  ]) {
    const options = { locale, width, measure };
    const lines = wrap(text, options);
    assert.equal(lines.length, wrap(text, { ...options, strategy: "greedy" }).length);
    assert.ok(lines.some(line => line.text.includes(phrase)), phrase);
  }
});


test("prefers English determiner, preposition, auxiliary, phrasal and unit pairs", () => {
  for (const [left, right] of [["the", "document"], ["within", "limits"], ["will", "run"], ["pick", "up"], ["32", "GB"], ["state-of-the-art", "tool"]]) {
    assert.ok(cost("en", left, right) > 0.06, left);
  }
  assert.equal(cost("en", "book", "shelf"), 0.06);
  assert.equal(cost("en", "will", "문장"), 0.06);
});

test("prefers Japanese particle and auxiliary attachment and Chinese classifiers and modifiers", () => {
  for (const [left, right] of [["本", "を"], ["読み", "ます"], ["新しい", "本"]]) {
    assert.ok(cost("ja", left, right) > 0.06, left);
  }
  assert.equal(cost("ja", "本", "東京"), 0.06);
  for (const [left, right] of [["三", "本"], ["12", "台"], ["重要的", "资料"], ["所有", "文件"]]) {
    assert.ok(cost("zh", left, right) > 0.06, left);
    assert.equal(cost("zh", left, right), cost("zh-Hans", left, right));
  }
  assert.equal(cost("zh", "文件", "保存"), 0.06);
});

test("mixed original prose preserves source, line budget and graphemes in all locales", () => {
  for (const [locale, text] of [
    ["ko", "문서를 다시 줄 수 있다. 다시 줄 서세요. 파일 두 개를 읽어 주었다."],
    ["en", "The client will pick up a 32 GB drive and a state-of-the-art adapter."],
    ["ja", "コンピューターで新しい本を読みます。APIを確認してください。"],
    ["zh", "所有文件必须保存。使用 TypeScript 开发三个应用程序。"],
    ["zh-Hans", "这三本书是重要的参考资料。"],
  ]) {
    const input = text + "\r\n" + text + " 👩‍💻";
    for (const width of [8, 12, 20, 32, 48]) {
      const balanced = wrap(input, { locale, width, measure });
      const greedy = wrap(input, { locale, width, measure, strategy: "greedy" });
      const offsets = new Set([input.length, ...[...segmenter.segment(input)].map(entry => entry.index)]);
      for (const lines of [balanced, greedy]) {
        assert.equal(lines.map(line => line.text + line.breakAfter).join(""), input);
        assert.ok(lines.every(line => offsets.has(line.start) && offsets.has(line.end) && line.width <= width));
      }
      assert.ok(balanced.length <= greedy.length);
    }
  }
});
