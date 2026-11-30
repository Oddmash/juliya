# Model-assisted boundary audit, v0.6.0

This is a frozen, sparse, model-assisted linguistic assessment, not independent human gold. ChatGPT selected four specific boundaries per original source fixture and recorded a rationale before running the engine. The label files are separate from human-review packet inputs. Unknown boundaries remain unknown. No engine scoring, original text, or split assignments changed.

Candidate: `6060373b6a97c41eb33a71e03d12f72142d05711` (v0.6.0). All listed core source blobs were verified against the release Git tree; the engine was freshly built with pinned TypeScript 6.0.3 before evaluation; all 12 executable core artifacts are hash-checked before import.

## Results

112 development and 80 holdout annotations cover all 48 fixtures (192 of 3,321 internal grapheme boundaries). The deterministic two-model, six-width, two-strategy evaluation covered 672 development and 480 holdout layouts. All layouts passed source, UTF-16 range, grapheme and overflow checks.

Counts below are occurrences across layouts, not unique grammatical defects. Unknown means an automatic break had no model-assisted annotation. Avoidability is per-boundary feasibility with the same line count under the legal candidate graph.

| Split | Locale | Selected / total | Strategy | Layouts | Unknown / automatic | Avoidable minor | Avoidable major |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: |
| development | en | 28 / 899 | balanced | 84 | 351 / 454 | 19 | 2 |
| development | en | 28 / 899 | greedy | 84 | 360 / 454 | 21 | 16 |
| development | ja | 28 / 327 | balanced | 84 | 136 / 155 | 3 | 0 |
| development | ja | 28 / 327 | greedy | 84 | 149 / 155 | 3 | 2 |
| development | ko | 28 / 476 | balanced | 84 | 209 / 259 | 8 | 1 |
| development | ko | 28 / 476 | greedy | 84 | 221 / 259 | 10 | 1 |
| development | zh | 28 / 318 | balanced | 84 | 133 / 165 | 0 | 5 |
| development | zh | 28 / 318 | greedy | 84 | 148 / 165 | 2 | 9 |
| holdout | en | 20 / 569 | balanced | 60 | 215 / 283 | 3 | 6 |
| holdout | en | 20 / 569 | greedy | 60 | 226 / 283 | 4 | 9 |
| holdout | ja | 20 / 208 | balanced | 60 | 83 / 102 | 6 | 1 |
| holdout | ja | 20 / 208 | greedy | 60 | 98 / 102 | 2 | 0 |
| holdout | ko | 20 / 282 | balanced | 60 | 92 / 136 | 9 | 0 |
| holdout | ko | 20 / 282 | greedy | 60 | 100 / 136 | 22 | 0 |
| holdout | zh | 20 / 242 | balanced | 60 | 111 / 126 | 0 | 2 |
| holdout | zh | 20 / 242 | greedy | 60 | 115 / 126 | 2 | 5 |

## Development observations

The balanced strategy has fewer avoidable major occurrences than greedy in English and Chinese in this sparse sample, equal in Korean and fewer in Japanese. This is not a language-quality ranking. Concrete same-line-budget observations for future development investigation:

- English: article-noun split in `en-frankenstein` at proportional width 12 (7 lines).
- Korean: historical eojeol split in `ko-samryong` at proportional width 8 (4 lines); also adverbial/predicate examples in modern technical text and `ko-mill`.
- Japanese: noun/particle split in `ja-modern-technical` at proportional width 20 (3 lines).
- Simplified Chinese: lexical splits in `zh-liaozhai`, `zh-modern-technical` and `zh-modern-ui` with feasible alternative boundaries.

The holdout scores are a one-time evaluation of the already published frozen v0.6.0 core, not tuning evidence. Do not use the holdout labels or observations to optimize subsequent candidates. A new independently prepared holdout is required for later tuning. Independent fluent human reviews and adjudication remain a different evidence source; do not promote these model labels into gold or submit them as independent human packets.

## Reproduction

```sh
pnpm build
node test/corpus/assisted-audit.mjs --development
node test/corpus/assisted-audit.mjs --holdout
```

The script verifies the frozen core source and executable blob hashes and validates explicit UTF-16 offsets, exact unique contexts, labels, rationale, split and fixture coverage. Build from the matching core before running. The output identifies itself as `model-assisted`, `gold: false`, and keeps unknown counts. Runtime and published package are unaffected.
