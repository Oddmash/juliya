# Changelog

## [0.7.1](docs/releases/v0.7.1.md)

- Preserve selected text, selection direction and boundaries around inline elements during responsive reflow.
- Account for inline padding, borders and margins, including cloned decoration and empty inline boxes.

## [0.7.0](docs/releases/v0.7.0.md)

- Extend balanced wrapping with contextual Korean predicate and auxiliary preferences, English grammatical and unit preferences, Japanese particle and auxiliary preferences, and Simplified Chinese modifier and classifier preferences.
- Reuse bounded Intl.Segmenter caches and precompute boundary scores while maintaining source integrity, line counts, width limits and the existing greedy strategy.
- Add deterministic baseline and real Chromium comparisons, mixed-script regressions, and synchronized multilingual documentation.

- Avoid feasible single-word English heading edges, including standalone symbols; preserve longer prose phrase scoring.
- Recognize common Korean imperative and propositive endings, conservative homographs and ㄹ-deletion contractions.
- Respect consumer CSS across React, DOM, Vue and Svelte, preserving explicit source breaks and providing scoped Shadow DOM and external CSP-compatible fallback styles.

## [0.6.1](docs/releases/v0.6.1.md)

- Recognize common Korean lexical and derived adverbs and conservative predicate inflections in balanced wrapping.
- Preserve contracted predicate pairs while rejecting nominal and particle homographs.
- Preserve source, explicit breaks, width constraints, minimum line count, greedy behavior and other locales.

## [0.6.0](docs/releases/v0.6.0.md)

- Add opt-in runtime diagnostics for DOM and React wrapping and scope configuration.
- Compare measured browser line breaks in the multilingual literature demo and report genuine differences or equality.
- Test installed npm artifacts, real Markdown/MDX, performance and lifecycle restoration across browser engines.
- Stabilize documentation anchors and add reproducible corpus evaluation and independent annotation tooling.

## [0.5.1](docs/releases/v0.5.1.md)

- Coalesce automatic scope invalidations while preserving immediate structural updates, explicit controller operations, hidden-tab fallback and original DOM/style restoration.
- Add three-browser performance and responsive CSS regression coverage, rich article hydration checks, and independent corpus annotation tooling.
- Unify localized documentation structure, navigation, section anchors and searchable content; publish agent-readable guide artifacts.
- Reorganize the shared landing and header, and retire obsolete legacy maintenance and migration-facing copy while retaining compatible exports.

## [0.5.0](docs/releases/v0.5.0.md)

- Add typed project configuration and a bundled JSON Schema, opt-in DOM scopes, CSS overrides, React/Vue/Svelte scope adapters and diagnostics.
- Preserve legacy export aliases and existing markup; protect inline and fenced code in scoped prose.
- Add localized configuration and scope guides and a multilingual literature showcase.
- Improve Korean predicate-boundary evaluation and add a comparative scope benchmark harness.

## [0.4.4](docs/releases/v0.4.4.md)

- Preserve Korean adverbial modifier and predicate pairs when the same line count and width allow it.
- Avoid protecting dative and topic-marked nouns as predicates; cover narrow widths and explicit breaks.

## [0.4.3](docs/releases/v0.4.3.md)

- Revalidate inline author styles on viewport resize when generated breaks mask structural selector changes.

## [0.4.2](docs/releases/v0.4.2.md)

- Preserve Korean technical noun phrases and deduplicate plain-text resize measurements.
- Preserve unchanged inline break nodes and coalesce font and resize notifications.
- Add package discovery metadata and a localized documentation sitemap.
- Document first-paint and font-readiness tradeoffs and expand browser regression coverage.
- Adopt Oddmash UI 0.10.0 in the documentation site, stabilize the landing demonstration, improve mobile layout and localize site branding.
- Expand locale source-range and mobile browser coverage; reduce redundant build work in CI.

## [0.4.1](docs/releases/v0.4.1.md)

- Complete the migration to the Juliya package and repository.
- Switch future npm releases to Juliya trusted publishing and update package metadata and examples.
- Preserve the public API and locale behavior.

## [0.4.0](docs/releases/v0.4.0.md)

- Introduce the Juliya brand and locale-aware text wrapping for Korean, English, Japanese, and Simplified Chinese.
- Add locale subpath exports, React locale inheritance, and compatible Juliya component and hook aliases.
- Localize the landing and guides, refine measured reflow demonstrations, and retain existing Korean and framework behavior.
- License the implementation under MIT and prepare equivalent Kowrap and Juliya package artifacts.
- `@oddmash/kowrap@0.4.0` is the final legacy package release. Future updates are published as `@oddmash/juliya` only.

## [0.3.4](docs/releases/v0.3.4.md)

- Add ESLint checks for source, scripts, tests, and the documentation site.
- Require lint and contribution metadata verification in CI.
- Preserve public exports, wrapping behavior, and supported consumer runtimes.

## [0.3.3](docs/releases/v0.3.3.md)

- Prefer keeping common Korean counting expressions together when a layout with the same line count fits.
- Preserve original text, width constraints, greedy behavior, and the public API.
- Add regression cases from real Boundra documentation and constrained-width layouts.

## [0.3.2](docs/releases/v0.3.2.md)

- Improve balanced wrapping around common Korean modifiers, nouns, and mixed-language technical phrases such as `CSS import`.
- Keep the minimum-line-count constraint and preserve existing greedy behavior, source text, and public API compatibility.
- Add eight real portfolio paragraphs with 88 proportional-width regression cases, plus Chromium, Firefox, and WebKit integration coverage.

## [0.3.1](docs/releases/v0.3.1.md)

- Refresh the README with a screenshot of the public landing and a standalone HTML example pinned to Kowrap 0.3.0 on jsDelivr.
- Keep the README, landing, and HTML guide examples in sync and run the copied HTML in three browser engines.
- Install all three browser engines during npm release verification.

## [0.3.0](docs/releases/v0.3.0.md)

- Preserve nested inline markup when wrapping text in React, plain HTML, Vue, and Svelte.
- Improve Korean modifier–noun grouping and measure browser content widths more accurately, including before the first resize observation.
- Refresh the landing editor and add a copy-ready HTML example, expanded guides, and a table of contents that follows the current section.

## [0.2.0](docs/releases/v0.2.0.md)

- HTML, Vue, Svelte 지원과 React 훅을 추가했습니다.
- 강제 줄바꿈과 SSR 초기 줄 분리를 지원합니다.
- 코어, DOM, 프레임워크 어댑터 구조를 재구성했습니다.
- 기존 공개 import 경로를 유지하고 `/dom`을 추가했습니다.

## [0.1.1](docs/releases/v0.1.1.md)

- 0.1.0 기반의 배포 자동화 유지보수 릴리스입니다.
- GitHub Release·npm OIDC 연결, 버전 검증, 중복 발행 방지를 추가합니다.

## [0.1.0](docs/releases/v0.1.0.md)

- 초기 한국어 줄바꿈 엔진, 브라우저 측정 및 React/Next.js SSR 지원을 공개했습니다.
