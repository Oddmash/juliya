import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { writeDraft } from "../site/public/review/ko/draft-storage.mjs";
import questions from "../site/public/review/ko/questions.mjs";
import { summarize } from "./corpus/ko-preference-pilot-report.mjs";

const key = JSON.parse(await readFile(new URL("./corpus/ko-preference-pilot-key.json", import.meta.url), "utf8"));
const fixtures = JSON.parse(await readFile(new URL("./corpus/fixtures.json", import.meta.url), "utf8"));
const withoutSpace = (text) => text.replace(/\s+/gu, "");

test("frozen Korean pilot uses development text and exposes no method mapping", () => {
  assert.equal(questions.length, 13);
  for (const question of questions) {
    const decoded = key.questions.find(item => item.id === question.id);
    const fixture = fixtures.find(item => item.id === decoded.fixture);
    assert.equal(fixture.split, "development");
    assert.equal(fixture.locale, "ko");
    assert.equal(question.options.length, 2);
    assert.notDeepEqual(question.options[0].lines, question.options[1].lines);
    assert.deepEqual(Object.keys(question).sort(), ["font", "id", "options"]);
    for (const option of question.options) {
      assert.deepEqual(Object.keys(option).sort(), ["id", "lines"]);
      assert.equal(withoutSpace(option.lines.join("")), withoutSpace(fixture.text));
      assert.ok(Object.hasOwn(decoded.options, option.id));
    }
    assert.deepEqual(Object.values(decoded.options).sort(), ["css", "juliya"]);
  }
});

test("report unblinds answers, counts ties, and rejects duplicate or incomplete files", () => {
  const response = {
    version: key.version,
    responseId: "123e4567-e89b-42d3-a456-426614174000",
    answers: key.questions.map((question, index) => {
      const [firstOption] = Object.keys(question.options);
      return { id: question.id, firstOption, choice: index === 0 ? "tie" : firstOption };
    }),
  };
  assert.equal(summarize([response]).total.tie, 1);
  assert.equal(summarize([response]).responses, 1);
  assert.throws(() => summarize([response, response]), /duplicate/);
  assert.throws(() => summarize([{ ...response, answers: [] }]), /incomplete/);
  assert.throws(() => summarize([{ ...response, responseId: [response.responseId] }]), /Invalid response ID/);
  const answers = response.answers.map(answer => ({ ...answer, choice: "invalid" }));
  assert.throws(() => summarize([{ ...response, answers }]), /Invalid answer/);
});


test("a blocked storage write cannot confirm that the previous draft was cleared", () => {
  let stored;
  let blocked = false;
  const storage = () => ({ setItem(key, value) {
    assert.equal(key, "pilot");
    if (blocked) throw new DOMException("Denied", "SecurityError");
    stored = value;
  } });
  assert.equal(writeDraft(storage, "pilot", { responses: { q01: "tie" } }), true);
  blocked = true;
  assert.equal(writeDraft(storage, "pilot", { responses: {} }), false);
  assert.deepEqual(JSON.parse(stored).responses, { q01: "tie" });
  blocked = false;
  assert.equal(writeDraft(storage, "pilot", { responses: {} }), true);
  assert.deepEqual(JSON.parse(stored).responses, {});
});
