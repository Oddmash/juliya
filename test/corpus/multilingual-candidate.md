# Multilingual balanced scoring candidate

Baseline: v0.6.1 source tree synchronized at develop `0875603d72025a2cd3b873fe8e5f722cea417110`. Actual measurements use Node 24.14.0 on macOS arm64. The core was compiled in an isolated source snapshot, not a full package checkout. The candidate's graph legality and public API are unchanged. No model or external morphology dependency was added.

## Development results

28 development fixtures, two deterministic width measures, six widths, two strategies (672 layouts per implementation). The table reports balanced results only. Lower provisional phrase splits and word-interior splits are desirable; slack is a trade-off, not a linguistic accuracy score.

| Locale | Avoidable provisional phrase splits | Word-interior breaks | Mean normalized slack deviation | Stress median ms | Heap growth median KiB |
| --- | --- | --- | --- | --- | --- |
| ko | 1 / 1 | 4 / 4 | 0.0726 / 0.0733 | 116.5 / 107.5 | 3500 / 1821 |
| en | 10 / 6 | 20 / 19 | 0.0972 / 0.1044 | 184.4 / 179.3 | 5041 / 7443 |
| ja | 2 / 2 | 6 / 6 | 0.0596 / 0.0653 | 520.0 / 506.9 | 11186 / 30738 |
| zh | 1 / 1 | 3 / 3 | 0.0471 / 0.0470 | 534.0 / 522.4 | 1746 / 4354 |

Each cell is baseline / candidate. All 672 layouts preserve source, UTF-16, graphemes and width; line counts are identical, as are all greedy break offsets. Stress workload is concatenated and paragraph-batched prose repeated three times, measured over widths 20/32/48/64 in five runs. Heap growth is the change in live process heap before and after the workload (not peak or retained heap); GC timing makes that number noisy. The Japanese heap result warrants further profiling. The latency results are local and do not establish browser resize speed.

## Frozen holdout

The core source hashes were recorded before evaluating the holdout. No rules were changed afterward. All 480 layouts per implementation pass the same integrity and line-count checks, and greedy offsets are unchanged. The balanced word-interior counts remain ko 0, en 10, ja 6, zh 5. Holdout phrase preferences are deliberately absent. No independent human labels were received; provisional model-assisted phrase counts must not be interpreted as gold linguistic scores.

## Scope and limitations

- Korean: bounded dependent-noun context and auxiliary preferences, existing numeral and modifier rules.
- English: determiner, preposition, auxiliary, common phrasal/fixed pairs and unit preferences.
- Japanese: particle and auxiliary attachment, limited attributive preference and stronger word-interior cost.
- Simplified Chinese: numeral/classifier and modifier preferences, stronger word-interior cost.
- Punctuation candidate legality is unchanged. This candidate does not add full dictionary segmentation, complete idiom recognition, or exhaustive kinsoku coverage.
- Existing core tests (34) and six new tests passed with an isolated core build. Full package, adapters and framework browser tests passed in [CI](https://github.com/Oddmash/juliya/actions/runs/46574120330) on the same engine source (the failed site check was a standalone example version mismatch). Independent review and exact-head CI remain required. The attempted local Chromium launch failed at a macOS permission boundary; remote CI supplies the browser comparison below.

Reproduce after building both revisions using `node --expose-gc test/corpus/compare-candidate.mjs /absolute/baseline/dist/core/wrap.js development`. Run the holdout only after freezing the candidate. Do not tune against its output.

## Actual Chromium comparison

[Corpus Benchmark](https://github.com/Oddmash/juliya/actions/runs/46574627965), Chromium 159.0.8154.6, 28 development fixtures, three font stacks and five widths. Each locale and mode has 105 layouts. CSS uses normal word breaking, normal whitespace and emergency overflow wrapping. The two engines use the same Canvas font and container as the native sample. All three modes had zero DOM overflow in the measured layouts.

| Locale | Lines (CSS / 0.6.1 / candidate) | Intl word-interior breaks (CSS / 0.6.1 / candidate) | Kinsoku violations (CSS / 0.6.1 / candidate) | Mean normalized width deviation (CSS / 0.6.1 / candidate) |
| --- | --- | --- | --- | --- |
| ko | 439 / 459 / 459 | 194 / 3 / 3 | n/a | 0.2009 / 0.0812 / 0.0817 |
| en | 472 / 473 / 473 | 0 / 0 / 0 | n/a | 0.1948 / 0.0832 / 0.0934 |
| ja | 367 / 379 / 379 | 102 / 7 / 7 | 6 / 0 / 0 | 0.1894 / 0.0665 / 0.0731 |
| zh | 370 / 370 / 370 | 84 / 7 / 7 | 0 / 0 / 0 | 0.2194 / 0.0622 / 0.0621 |

Native CSS may fit more words by splitting lexical units, notably in Korean and Japanese. The candidate does not add lines relative to v0.6.1. The Japanese and Chinese counts are not independent judgments of meaning or comprehensive kinsoku compliance. The comparison deliberately reports the trade-off in English and Japanese visual slack rather than claiming a win on every metric.

## Review follow-up

Lead's independent review identified punctuation scoring after whitespace in mixed-script Japanese and Chinese. The fix separates visible punctuation from the locale token pair, adds a regression for the reported sentence and a quoted sentence with multiple spaces, and leaves the candidate graph unchanged. The strict core build and all 40 isolated tests pass. The revised engine was frozen before rechecking holdout invariants; all 672 development and 480 holdout layouts passed, with identical metrics to the prior deterministic candidate. No tuning was based on holdout results.

Separate fresh-process memory checks after five stress batches and explicit GC showed Japanese retained heap growth of 215,872 / 252,536 bytes and process maximum RSS of 106,832 / 107,824 KiB (baseline / candidate). RSS includes the whole Node process. This is a single run and does not establish a general peak-memory improvement; the higher transient heap delta above is retained as an observed trade-off.
