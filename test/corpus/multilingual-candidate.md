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
- Existing core tests (34) and five new tests passed with an isolated core build. Full package, adapters, browser/native CSS comparison and exact-head independent review are still required. The attempted local Chromium launch failed at a macOS permission boundary.

Reproduce after building both revisions using `node --expose-gc test/corpus/compare-candidate.mjs /absolute/baseline/dist/core/wrap.js development`. Run the holdout only after freezing the candidate. Do not tune against its output.
