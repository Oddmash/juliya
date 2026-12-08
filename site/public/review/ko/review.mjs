import questions from "./questions.mjs";
import { writeDraft } from "./draft-storage.mjs";

const version = "juliya-ko-pilot-v1";
const form = document.querySelector("#review");
const progress = document.querySelector("#completion");
const progressText = document.querySelector("#progress-text");
const status = document.querySelector("#download-status");
const clearStatus = document.querySelector("#clear-status");
const container = document.querySelector("#questions");
const sampleFonts = new Set(["16px sans-serif", "18px serif", "20px monospace"]);
const validAnswer = (question, value) => value === "tie" || question.options.some(option => option.id === value);

const readDraft = () => {
  try {
    return JSON.parse(localStorage.getItem(version) ?? "{}") ?? {};
  } catch {
    return {};
  }
};

const saved = readDraft();
const responseId = /^[a-f0-9-]{36}$/u.test(saved.responseId) ? saved.responseId : crypto.randomUUID();
const firstOptions = {};
const responses = {};
for (const question of questions) {
  const previous = saved.firstOptions?.[question.id];
  firstOptions[question.id] = question.options.some(option => option.id === previous)
    ? previous
    : question.options[crypto.getRandomValues(new Uint8Array(1))[0] % question.options.length].id;
  if (validAnswer(question, saved.responses?.[question.id])) responses[question.id] = saved.responses[question.id];
}

let clearUnconfirmed = false;
const saveDraft = () => writeDraft(() => window.localStorage, version, { responseId, firstOptions, responses });
const syncResponses = (draft) => {
  if (clearUnconfirmed || draft.responseId !== responseId) return;
  for (const question of questions) {
    const value = draft.responses?.[question.id];
    if (validAnswer(question, value)) responses[question.id] = value;
    else delete responses[question.id];
  }
};
const updateProgress = () => {
  progress.value = Object.keys(responses).length;
  progressText.textContent = `${progress.value} / ${questions.length}개`;
};

const createOption = (question, value, labelText, lines) => {
  const label = document.createElement("label");
  label.className = lines ? "option" : "option tie";
  const input = document.createElement("input");
  input.type = "radio";
  input.name = question.id;
  input.value = value;
  input.required = true;
  input.checked = responses[question.id] === value;
  const description = document.createElement("span");
  description.textContent = labelText;
  label.append(input, description);
  if (lines) {
    const sample = document.createElement("pre");
    if (sampleFonts.has(question.font)) sample.style.font = question.font;
    sample.style.lineHeight = "1.65";
    sample.textContent = lines.join("\n");
    new ResizeObserver(() => {
      if (sample.scrollWidth > sample.clientWidth) sample.tabIndex = 0;
      else sample.removeAttribute("tabindex");
    }).observe(sample);
    label.append(sample);
  }
  return label;
};

for (const [index, question] of questions.entries()) {
  const field = document.createElement("fieldset");
  const legend = document.createElement("legend");
  legend.textContent = `문항 ${index + 1}`;
  field.append(legend);
  const options = document.createElement("div");
  options.className = "options";
  const ordered = [...question.options].sort((a, b) =>
    Number(b.id === firstOptions[question.id]) - Number(a.id === firstOptions[question.id]));
  for (const [position, option] of ordered.entries()) {
    options.append(createOption(question, option.id, position === 0 ? "보기 A" : "보기 B", option.lines));
  }
  field.append(options, createOption(question, "tie", "차이 없음"));
  container.append(field);
}
progress.max = questions.length;
updateProgress();
saveDraft();
document.querySelector("#loading").hidden = true;
form.hidden = false;

const refreshSelections = () => {
  for (const input of form.querySelectorAll('input[type="radio"]')) {
    input.checked = responses[input.name] === input.value;
  }
  updateProgress();
};

window.addEventListener("storage", event => {
  if (event.key !== version) return;
  syncResponses(readDraft());
  refreshSelections();
});

form.addEventListener("change", event => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || input.type !== "radio") return;
  syncResponses(readDraft());
  responses[input.name] = input.value;
  status.textContent = "";
  refreshSelections();
  if (!clearUnconfirmed) saveDraft();
});

form.addEventListener("submit", event => {
  event.preventDefault();
  const answers = questions.map(({ id }) => ({ id, firstOption: firstOptions[id], choice: responses[id] }));
  const blob = new Blob([JSON.stringify({ version, responseId, answers }, null, 2) + "\n"], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "korean-line-break-review.json";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  status.textContent = "응답 파일 저장을 요청했어요. 브라우저의 다운로드를 확인해 주세요.";
});

document.querySelector("#clear").addEventListener("click", () => {
  if (!window.confirm("이 브라우저에 저장된 답변을 모두 지울까요?")) return;
  for (const id of Object.keys(responses)) delete responses[id];
  clearUnconfirmed = !saveDraft();
  refreshSelections();
  status.textContent = "";
  clearStatus.textContent = clearUnconfirmed
    ? "화면의 답변은 지웠지만 브라우저에 저장된 답변은 지우지 못했어요. 자동 저장을 일시 중지했어요. 다시 지우기를 시도하거나 브라우저 설정에서 이 사이트의 데이터를 삭제해 주세요."
    : "브라우저에 저장된 답변을 지웠어요.";
});
