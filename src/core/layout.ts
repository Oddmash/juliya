import { boundariesOf, candidatesFrom } from "./boundaries.js";
import { isBreakableSpace, visibleText } from "./segmentation.js";
import { boundaryCost, lineCost } from "./scoring.js";
import type { Boundary, LineCandidate, ParagraphOptions, PlannedLine, WrapDecision } from "./types.js";

interface Choice {
  count: number;
  orphans: number;
  cost: number;
  next: number;
  width: number;
}

const punctuationBefore = (text: string, offset: number) => {
  let end = offset;
  while (end > 0 && isBreakableSpace(text[end - 1]!)) end--;
  let start = end;
  while (start > 0 && /[”’"')\]]/u.test(text[start - 1]!)) start--;
  return text.slice(Math.max(0, start - 1), end);
};

const greedyPlan = (text: string, points: Boundary[], options: ParagraphOptions, trace?: (decision: WrapDecision) => void): PlannedLine[] => {
  const lines: PlannedLine[] = [];
  for (let start = 0; start < points.length - 1;) {
    let chosen: LineCandidate | undefined;
    for (const candidate of candidatesFrom(text, points, start, options)) chosen = candidate;
    if (!chosen) throw new Error("No line candidate");
    const line = { start: points[start]!.offset, end: points[chosen.next]!.offset, width: chosen.width };
    lines.push(line);
    trace?.({ ...line, reason: "greedy" });
    start = chosen.next;
  }
  return lines;
};

const balancedPlan = (text: string, points: Boundary[], options: ParagraphOptions, trace?: (decision: WrapDecision) => void): PlannedLine[] => {
  const last = points.length - 1;
  const choices: Choice[] = [];
  const cjk = options.locale === "ja" || options.locale === "zh" || options.locale === "zh-Hans";
  const spans = cjk ? [] : Array.from(text.matchAll(/\S+/gu));
  let spanIndex = 0;
  const costs = points.map((point) => {
    if (point.emergency) return cjk ? 1.8 : 0.75;
    if (cjk) return boundaryCost({ fragment: point.leftWord ?? "", emergency: false }, point.rightWord ?? "", options.locale, "", punctuationBefore(text, point.offset));
    while (spanIndex + 1 < spans.length && spans[spanIndex + 1]!.index < point.offset) spanIndex++;
    const preceding = spans[spanIndex];
    const fragment = preceding && preceding.index < point.offset ? preceding[0] : "";
    const rightIndex = preceding?.index === point.offset ? spanIndex : spanIndex + 1;
    const right = spans[rightIndex];
    const following = options.locale === "en" ? "" : [spans[rightIndex + 1]?.[0], spans[rightIndex + 2]?.[0]].filter(Boolean).join(" ");
    return boundaryCost({ fragment, emergency: false }, right?.index === point.offset ? right[0] : "", options.locale, following);
  });
  const avoidOrphans = options.locale === "en" && spans.length >= 3;
  const singleWord = (fragment: string) => {
    let words = 0;
    for (const token of fragment.matchAll(/\S+/gu)) {
      if (/[\p{L}\p{N}]/u.test(token[0]) && ++words > 1) return false;
    }
    return words === 1;
  };
  choices[last] = { count: 0, orphans: 0, cost: 0, next: last, width: 0 };
  for (let start = last - 1; start >= 0; start--) {
    let best: Choice | undefined;
    for (const candidate of candidatesFrom(text, points, start, options)) {
      const tail = choices[candidate.next]!;
      // This is a two-line heading preference. Longer prose keeps phrase scoring.
      const orphans = avoidOrphans && start === 0 && tail.count === 1 && !candidate.emergency
        ? Number(singleWord(candidate.fragment)) + Number(singleWord(visibleText(text.slice(points[candidate.next]!.offset))))
        : 0;
      const choice = {
        count: tail.count + 1,
        orphans,
        cost: tail.cost + lineCost(candidate, options.width, candidate.next === last, "", options.locale, costs[candidate.next]),
        next: candidate.next,
        width: candidate.width,
      };
      if (!best || choice.count < best.count || (choice.count === best.count &&
        (choice.orphans < best.orphans || (choice.orphans === best.orphans && choice.cost < best.cost)))) best = choice;
    }
    if (!best) throw new Error("No line candidate");
    choices[start] = best;
  }
  const lines: PlannedLine[] = [];
  for (let start = 0; start < last;) {
    const choice = choices[start]!;
    const line = { start: points[start]!.offset, end: points[choice.next]!.offset, width: choice.width };
    lines.push(line);
    trace?.({ ...line, reason: "balanced", cost: choice.cost - choices[choice.next]!.cost, remainingCost: choice.cost });
    start = choice.next;
  }
  return lines;
};

export const planParagraph = (text: string, options: ParagraphOptions, trace?: (decision: WrapDecision) => void): PlannedLine[] => {
  const visible = visibleText(text);
  const fullWidth = options.measureRange ? options.measureRange(0, visible.length) : options.measure(visible);
  if (!text || fullWidth <= options.width) {
    const line = { start: 0, end: text.length, width: fullWidth };
    trace?.({ ...line, reason: "fits" });
    return [line];
  }
  const points = boundariesOf(text, options);
  return options.strategy === "greedy" ? greedyPlan(text, points, options, trace) : balancedPlan(text, points, options, trace);
};
