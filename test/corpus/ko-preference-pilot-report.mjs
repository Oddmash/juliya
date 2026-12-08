import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const key = JSON.parse(await readFile(new URL("./ko-preference-pilot-key.json", import.meta.url), "utf8"));
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/u;
const totals = () => ({ css: 0, juliya: 0, tie: 0 });

export const summarize = (submissions) => {
  const questions = new Map(key.questions.map(question => [question.id, question]));
  const report = { version: key.version, responses: 0, total: totals(), byQuestion: {}, byRespondent: [], firstShown: totals() };
  const responseIds = new Set();
  for (const { id, fixture } of key.questions) report.byQuestion[id] = { fixture, ...totals() };
  for (const { version, responseId, answers } of submissions) {
    if (typeof responseId !== "string" || !uuid.test(responseId)) throw new Error("Invalid response ID.");
    if (version !== key.version || responseIds.has(responseId) || !Array.isArray(answers) || answers.length !== questions.size) {
      throw new Error("Wrong pilot version, duplicate response, or incomplete response.");
    }
    const answered = new Set();
    const respondent = totals();
    for (const { id, firstOption, choice } of answers) {
      const question = questions.get(id);
      if (!question || answered.has(id) || !Object.hasOwn(question.options, firstOption)
         || (choice !== "tie" && !Object.hasOwn(question.options, choice))) {
        throw new Error(`Invalid answer for ${id}.`);
      }
      answered.add(id);
      const result = choice === "tie" ? choice : question.options[choice];
      respondent[result]++;
      report.byQuestion[id][result]++;
      report.total[result]++;
      report.firstShown[question.options[firstOption]]++;
    }
    responseIds.add(responseId);
    report.byRespondent.push(respondent);
    report.responses++;
  }
  return report;
};

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const files = process.argv.slice(2);
  if (files.length === 0) throw new Error("Pass at least one actual response JSON file.");
  const submissions = await Promise.all(files.map(async file => JSON.parse(await readFile(file, "utf8"))));
  process.stdout.write(`${JSON.stringify(summarize(submissions), null, 2)}\n`);
}
