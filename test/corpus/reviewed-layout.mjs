import { minimumLinesKeeping, graphemes } from "./evaluate.mjs";

export const scoreReviewedLayout = (fixture, result, measure, records) => {
  const reviewed = new Map(records.filter(record => record.fixtureId === fixture.id && record.locale === fixture.locale).map(record => [record.offset, record.label]));
  const points = [...graphemes(fixture.text).map(unit => unit.index), fixture.text.length];
  const counts = { automatic: result.automaticBreaks.length, unknown: 0, preferred: 0, acceptable: 0, minor: 0, major: 0, avoidableMinor: 0, avoidableMajor: 0 };
  for (const offset of result.automaticBreaks) {
    const label = reviewed.get(offset);
    if (label === undefined) counts.unknown++;
    else if (label === "preferred" || label === "acceptable") counts[label]++;
    else {
      const severity = label === "minor-disruption" ? "minor" : "major";
      counts[severity]++;
      const index = points.indexOf(offset);
      if (index > 0 && index < points.length - 1 && minimumLinesKeeping(fixture.text, result.width, measure, fixture.locale, [{ start: points[index - 1], end: points[index + 1] }]) <= result.lineCount) {
        counts[severity === "minor" ? "avoidableMinor" : "avoidableMajor"]++;
      }
    }
  }
  return counts;
};
