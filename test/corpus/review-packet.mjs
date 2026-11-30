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
  let split = null;
  let locale = null;
  for (const arg of process.argv.slice(2)) {
    if (arg === "--development" || arg === "--holdout") {
      if (split !== null) throw new TypeError("Choose one review split");
      split = arg.slice(2);
    } else if (arg.startsWith("--locale=") && ["ko", "en", "ja", "zh"].includes(arg.slice(9))) {
      if (locale !== null) throw new TypeError("Choose one review locale");
      locale = arg.slice(9);
    } else throw new TypeError(`Unknown review packet argument: ${arg}`);
  }
  const selected = fixtures.filter(item => (split === null || item.split === split) && (locale === null || item.locale === locale));
  process.stdout.write(JSON.stringify(createReviewPacket(selected), null, 2) + "\n");
}
