import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const createReviewPacket = fixtures => ({
  schemaVersion: 1,
  reviewer: null,
  reviewedAt: null,
  offsetUnit: "UTF-16",
  fixtures: fixtures.map(({ id, locale, split, text }) => ({
    id, locale, split, text,
    boundaries: [...new Intl.Segmenter(locale, { granularity: "grapheme" }).segment(text)]
      .map(segment => segment.index)
      .filter(offset => offset > 0)
      .map(offset => ({ offset, label: null, reason: null })),
  })),
});

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const fixtures = JSON.parse(readFileSync(new URL("./fixtures.json", import.meta.url), "utf8"));
  process.stdout.write(JSON.stringify(createReviewPacket(fixtures), null, 2) + "\n");
}
