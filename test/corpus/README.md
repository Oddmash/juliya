# Multilingual prose corpus

This test-only corpus contains one short original-language excerpt from each of 40 public-domain works (10 each for Korean, English, Japanese and Simplified Chinese), and eight original contemporary UI/technical fixtures. It is a seed evaluation corpus, not a collection of complete books or an assertion of linguistic fluency.

## Rights and provenance

- Review date: 2026-11-27. Each item records the work, author, original publication, author death where known, exact source edition or revision, source rights evidence, credit, license and any transformation.
- The seed deliberately uses old originals published before 1931 and authors whose economic rights have expired under the relevant Korean life-plus-70 rule. Do not infer clearance from a free download, the title alone, or a US public-domain tag. Check the exact edition, publication history, any translators/editors and all relevant distribution jurisdictions before adding material.
- Wikisource excerpts keep the credited author and source revision or edition link. Any copyrightable source transcription is retained under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), not relicensed under the project's MIT code license; excerpting and the Simplified Chinese display conversion are disclosed.
- Aozora Bunko excerpts follow its [file handling policy](https://www.aozora.gr.jp/guide/kijyunn.html), with the supplied edition, input/proofing and date credits. Only original prose is used, with ruby readings and editorial notes excluded.
- Project Gutenberg excerpts are from original prose, not ebook packaging or modern annotations. See its [permission guidance](https://www.gutenberg.org/policy/permission.html), [source terms](https://www.gutenberg.org/policy/license.html), and [linking guidance](https://www.gutenberg.org/policy/linking.html). Use the ebook catalog URL rather than a direct link to an ebook file; the manifest records the edition/file identifier separately. The source name is attribution only; no endorsement or trademark license is implied.
- For Korean rights consult the [Korea Copyright Commission's public-domain guidance](https://gongu.copyright.or.kr/gongu/main/contents.do?menuNo=200091); the [US Copyright Office](https://www.copyright.gov/what-is-copyright/index.html) explains the US publication cutoff. The above is a conservative corpus selection policy, not a guarantee in every jurisdiction. Exclude any uncertain work until its source and rights are established.
- Keep this directory out of library runtime imports, generated dist and npm tarballs. Do not bulk scrape source websites or add modern translations, copyrighted illustrations, covers or novel text without revision-specific clearance. Source links are for manual verification; none of the tests require network access.

### Exact-excerpt provenance review (2026-11-27)

- All 40 literary passages were checked against their recorded original-language source editions. Korean Wikisource (10), English Wikisource (2), and Chinese Wikisource (10) were matched against pinned revisions; Chinese display conversion is explicit. Aozora Bunko (10) matched after excluding ruby readings, and edition/input/proofing credits were inspected.
- The Gutenberg origin served a maintenance response. Seven excerpts matched the corresponding ebook IDs on the independent public OSS Planet mirror; the remaining `en-pride` excerpt matched the indexed 1998 text version of ebook 1342. The newer illustrated mirror edition differs in punctuation, so the manifest identifies the older text version instead. Ebook catalog records and available credit notices supported the recorded provenance. The live Gutenberg file URLs were unavailable on the review date; do not represent the mirror or cached check as a live-origin check.
- No excerpt text or development/holdout assignment changed during this audit. Rights conclusions concern original prose only, not translations, annotations, illustrations or the source sites' branding. Source-specific license obligations are retained.
- The repository package allowlist and tarball verification restrict distribution to `dist/`, package metadata, README, NOTICE and LICENSE. Corpus fixtures are test-only and excluded from npm output and runtime imports.

## Evaluation

The development and holdout splits are disjoint by author and work. Use only development fixtures and provisional phrase preferences when proposing a scoring change. Run the holdout once after a candidate is frozen; do not tune to its results. Each fixture is pinned as text in the manifest so regression checks do not depend on live websites.

```sh
pnpm test
node test/corpus/benchmark.mjs --development
node test/corpus/benchmark.mjs
pnpm --dir test/next-app install --frozen-lockfile
pnpm --dir test/next-app exec playwright install chromium
node test/corpus/benchmark.mjs --browser --development
node test/corpus/benchmark.mjs --browser
```

Build the library before running the standalone benchmark. The deterministic benchmark uses two proportional/monospace models and six widths. The optional canvas benchmark uses three CSS font stacks and five pixel widths; installed fonts and fallback differ by environment, so record the actual font environment. The optional path-scoped Corpus Benchmark workflow runs development-split Canvas measurements in the pinned Playwright container and preserves the JSON report for seven days. Its report includes browser/platform metadata and requested font stacks, not physical fallback-face resolution. It measures the engine with precomputed Canvas widths, not DOM painting or reflow. Runtime values are medians of five calls and are informational only, not CI pass/fail criteria.

The CI test covers source restoration, contiguous UTF-16 ranges and grapheme-safe boundaries, zero overflow at tested widths, and a balanced line count no greater than greedy. It also checks explicit newlines and a longer paragraph batch per language/split.

Reported metrics:

- Normalized line slack standard deviation (lower is more even, not inherently more readable).
- Word-interior breaks according to the runtime's Intl.Segmenter (a heuristic, not a linguistic gold standard).
- Split/eligible provisional preferred phrases, on development examples only. A phrase fitting by itself does not prove it can fit with the same total line count; inspect those examples before calling a split a defect.
- Same-line-budget feasible phrases and avoidable splits: for each occurrence, the evaluator searches the legal line-candidate graph with all internal boundaries of that occurrence forbidden. It reports the exact UTF-16 span and observed automatic and forced break offsets separately. Occurrences intersecting an explicit source break are never feasible, even when no automatic split occurred. A fitting phrase that requires an extra line is not an avoidable split. Per-phrase feasibility is not proof that all preferences can be met simultaneously.
- Per-strategy engine duration and line count.

The preferred phrases are candidate annotations for human language review, not asserted grammatical truth. To certify a linguistic regression, annotate exact preferred/unwanted boundaries and check feasibility against the same line-count budget with independent language review. Review development-only failures and open scoped engine issues; keep the corpus separate from scoring logic.

### Linguistic review rubric

Review the original paragraph in context, without showing the engine identity or its score. For each potential boundary, record the fixture ID, UTF-16 offset, adjacent words or characters, language, grammatical relation, preferred/acceptable/disfavored label, severity (minor or meaning-disrupting), rationale, reviewer and adjudication status. Unlabeled boundaries are unknown, not automatically correct. Two independent fluent reviewers should annotate the frozen development and holdout sets; reconcile disagreements before treating labels as reviewed gold data. Report agreement and annotation coverage per language, with unresolved items excluded from gold scores.

| Locale | Disfavored boundaries to inspect | Acceptable or preferred alternatives |
| --- | --- | --- |
| Korean | Inside an eojeol; adverbial and directly modified predicate; determiner/attributive and noun; numeral and counter; auxiliary constructions | Clause boundaries, punctuation, complete syntactic phrases; allow separation when intervening arguments or width make adjacency inappropriate |
| English | Determiner and noun phrase; preposition and complement; auxiliary and main verb; fixed multiword expressions | Clause and phrase boundaries; punctuation; ordinary inter-word breaks where the relation remains clear |
| Japanese | Inside a lexical unit; noun and following particle; predicate and auxiliary; forbidden line-start/end punctuation | Bunsetsu or larger phrase boundaries, punctuation; avoid treating every character boundary as equally natural |
| Simplified Chinese | Inside a lexical unit; modifier and head; numeral and classifier; fixed expressions; forbidden line-start/end punctuation | Word and clause boundaries; punctuation; allow alternative valid word segmentations |

Keep integrity, overflow and minimum line count as hard gates. Report avoidable meaning-disrupting splits, minor splits, preferred-boundary usage, and coverage separately from visual slack, short final lines and runtime. Compare strategies at identical widths, fonts and line-count budgets. Do not rank language quality using a single aggregate across locales or infer independent human validation from automated tests. Freeze the engine candidate before inspecting holdout results. Explicit source breaks take precedence over preferences. Korean inflection heuristics are deliberately conservative: recognizing an open-syllable predicate stem plus attributive ㄴ/ㄹ is not full morphological analysis, and homographic nouns remain ambiguous.

### Initial engine evaluation (2026-11-27)

The existing develop core passed all 57 provenance, per-fixture and paragraph-batch tests. A local offline font check measured 1,900 layouts using Pillow and installed macOS fonts (16/20px at 160, 240, 320, 390 and 693px with both strategies). One historical Korean grapheme was not supported by Apple SD Gothic Neo, so its 20 combinations were excluded rather than measured with a missing-glyph box; Arial Unicode covered the fixture. This is not browser-rendering evidence. The optional Canvas benchmark still needs its own browser run.

The development-only deterministic observations include a potential Korean preference gap: at width 12 with the monospace model, the fixture `ko-mill` splits the annotated adverbial/predicate pair in balanced mode while greedy keeps it intact with the same number of lines. The existing #185 candidate still produces the same preference counts on this development set. Do not tune that active change against holdout data; investigate the inflected predicate pattern separately after the current review completes.

## Expansion

Add new rights-verified passages across genres and lengths with a stable source revision or edition and a distinct author-level split. For full-book stress tests, keep unneeded editions outside the npm package and use independently approved, pinned texts only. The seed includes short excerpts rather than entire novels; repetition and concatenation exercise longer paragraph batches but do not substitute for full-book quality assessment.

## Independent annotation packet

Generate an unlabeled packet with `node test/corpus/review-packet.mjs`. It includes every internal grapheme boundary expressed as UTF-16 offsets, the exact source text, and the existing split. It intentionally omits engine predictions and previous preference annotations. Reviewers should independently label boundaries as preferred, acceptable, minor-disruption, or major-disruption and record reasons for disputed boundaries. Keep reviewer identity and review date in the returned packet; reconcile disagreements before marking a fixture gold. Do not use holdout annotations for tuning. Generating this packet does not establish human-validated gold labels.

### Submit, reconcile and evaluate independent reviews

Generate separate packets per language and split and share only the unlabeled packet with each reviewer:

```sh
node test/corpus/review-packet.mjs --development --locale=ko > ko-development.json
node test/corpus/review-packet.mjs --holdout --locale=ko > ko-holdout.json
node test/corpus/review-report.mjs --packet=review-a.json --packet=review-b.json
```

Use a stable, consented pseudonymous reviewer ID (lowercase ASCII letters/digits, underscore or hyphen) in `reviewer`, and an ISO date (`YYYY-MM-DD`) in `reviewedAt`. Leave offsets, text, fixture IDs, locale and split unchanged. Label each reviewed boundary with one of the four rubric choices and a nonblank reason. An unreviewed boundary must have both label and reason null. Reviewers may submit distinct fixture subsets, but a reviewer cannot submit a fixture twice. Keep personal details and reviewer qualifications outside the repository; the importer validates packet consistency, not a person's identity, independence or fluency.

The report includes per-language counts of total, at-least-one, multiple reviewers (two or more distinct IDs), unanimous, adjudicated, unresolved and usable reviewed boundaries. Unreviewed or single-review boundaries and unresolved disagreements are excluded from linguistic scoring. Review packets and adjudications are external inputs, never generated as gold labels or committed by this workflow.

A third independent adjudicator can reconcile a disputed boundary by supplying a JSON array of records containing `fixtureId`, `offset`, `label`, `adjudicator` (a distinct ID), `reviewedAt`, `reason`, and `votes` copied exactly from that boundary's report disagreement. Include the file as `--adjudications=decisions.json`. Reconciliation is rejected if the votes have changed or the original reviewers did not disagree.

To score the existing deterministic or optional Canvas benchmark against imported reconciled annotations:

```sh
pnpm build
node test/corpus/benchmark.mjs --development --packet=review-a.json --packet=review-b.json
node test/corpus/benchmark.mjs --browser --development --packet=review-a.json --packet=review-b.json
node test/corpus/benchmark.mjs --packet=holdout-a.json --packet=holdout-b.json --candidate=FULL_FROZEN_COMMIT_SHA
```

Development reports never emit holdout labels or disagreement records. Holdout reports require `--holdout --candidate=FULL_FROZEN_COMMIT_SHA` (the benchmark defaults to holdout when development is not selected). Replace the placeholder with the actual frozen 40-character commit SHA, rebuild at that clean revision before evaluating, and keep an independent record of the candidate. The benchmark verifies the stated SHA against the clean tracked checkout before evaluating imported holdout annotations, but cannot attest that a binary came from that revision or that the candidate was not previously tuned on holdout results. The benchmark reports unknown, preferred, acceptable, minor and major chosen automatic breaks, plus avoidable minor/major breaks under the same line-count budget. Forced source breaks are never counted as automatic linguistic decisions. Keep results separated by locale and split; these counts do not claim gold quality in the absence of human review.

### Model-assisted audit (not human gold)

The [frozen v0.6.0 audit](assisted-audit.md) contains 192 explicitly model-assisted boundary annotations covering all 48 fixtures and deterministic scores for 1,152 layouts. These labels are stored separately from independent reviewer packets and cannot be treated as human consensus. Use development observations only for future investigation; the released candidate's holdout evaluation is frozen and must not be used for tuning.
