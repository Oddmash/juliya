import { engineLocale, languagePath } from "./locales";
import type { SiteLocale } from "./locales";

const descriptions = {
	en: [
		["Getting started", "Install Juliya, select a language, and wrap text using actual layout measurements. Korean remains the default when locale is omitted."],
		["Project configuration", "Import juliya.json and validate it with parseConfig. JuliyaProvider shares defaults; explicit options override them. Selectors are reserved for scoped DOM integration. The packaged JSON Schema supports editor validation."],
		["Scoped DOM","Initialize an explicit root with mountJuliyaScope, selector rules and optional CSS properties. Code blocks and controls remain excluded; inline code is protected."],
		["React scope","Use JuliyaScope with trusted or sanitized HTML, or useJuliyaScope for DOM owned by an external renderer. Ordinary JSX should use JuliyaText."],
		["Framework scopes","Vue and Svelte expose scope directives and actions with the shared JSON settings."],
		["Diagnostics","wrapWithDiagnostics returns selected boundaries and costs. Scope events are opt-in, with no telemetry."],
		["Performance","Measure representative pages before broad activation. Run the browser benchmark to compare individual mounts and scopes."],
		["Core engine", "Pass a positive width and a non-negative measurement function in matching units. Balanced wrapping minimizes line count first, then considers remaining space and language boundaries; greedy selects the furthest fitting boundary."],
		["Forced breaks", "Offsets are UTF-16 positions at internal grapheme boundaries. Forced breaks do not alter the original text; explicit newlines remain in breakAfter."],
		["Inline markup", "Use inline mode for plain text elements with links or emphasis. Existing nested text markup is preserved. Late client mounting can show native wrapping first. Mount visible text early, and allow enough margin for lazy mounts before entering the viewport. Preload necessary fonts and choose a fallback; waiting for document.fonts.ready may reduce font-related reflows but delays enhancement. Keep fallback text accessible."],
		["HTML and DOM", "Mount the adapter on an element to measure its font and container width. Call destroy when removing the element; update to change options."],
		["React and Next.js", "Set the active language once with JuliyaProvider. JuliyaText and useJuliya inherit it unless their own locale is specified. With no provider, Korean remains the default. Map your application's i18n language tags to ko, en, ja, zh or zh-Hans. Import the provider and consumers from the same package."],
		["Vue", "Register the directive and pass a text and locale. For existing inline content, use inline: true instead."],
		["Svelte", "Use the action on an element. Reactive options update the measured wrapping; removing the element cleans up the controller."],
		["SSR and hydration", "The server cannot know the browser's actual font or width. JuliyaSentenceText groups sentences without browser APIs and requires an explicit locale for languages other than Korean. It cannot read the client JuliyaProvider. JuliyaText measures after hydration."],
		["API reference", "Core exports wrap, splitLines and segmentSentences. Browser and DOM paths are aliases. React adds JuliyaText, useJuliya and JuliyaProvider. Existing React, Vue and Svelte exports remain compatible."],
		["Troubleshooting", "Check the selected locale, resolved container width, font load and actual text. A single grapheme or protected punctuation sequence may exceed an extremely narrow width."],
	],
	ja: [
		["はじめる", "Juliyaをインストールし、言語を指定して実際の画面幅に合わせて改行します。localeを省略すると従来どおり韓国語が選択されます。"],
		["プロジェクト設定", "juliya.jsonを読み込みparseConfigで検証します。Providerの既定値より個別のオプションが優先されます。JSON Schemaでエディターの入力を検証できます。"],
		["DOMの範囲設定","mountJuliyaScopeで対象範囲を指定します。コードブロックや操作要素は除外し、インラインコードを保護します。"],
		["Reactの範囲設定","信頼できるHTMLにはJuliyaScopeを使用します。通常のJSXにはJuliyaTextを使用します。"],
		["フレームワークの範囲設定","VueとSvelteのディレクティブやアクションで同じJSON設定を使用します。"],
		["診断","wrapWithDiagnosticsで境界とコストを確認できます。診断は明示的に有効化します。"],
		["パフォーマンス","ブラウザーのベンチマークで大量の段落を測定します。"],
		["コアエンジン", "正の幅と同じ単位の測定関数を指定します。balancedは行数を優先し、余白や言語ごとの境界を考慮します。greedyは入る範囲で最も遠い境界を選びます。"],
		["強制改行", "文字列内部の書記素境界に対応するUTF-16位置を指定します。原文を変更せず、明示的な改行はbreakAfterに保持されます。"],
		["インラインマークアップ", "リンクや強調を含むテキスト要素にはinlineモードを使用します。入れ子のテキストマークアップを保持します。クライアントでのマウントが遅い場合、先にブラウザー標準の改行が表示されます。画面内のテキストは早めにマウントし、遅延マウントは表示領域に入る前に余裕を持って行います。必要なフォントをプリロードし、代替フォントを指定してください。document.fonts.readyを待つと再計算を減らせますが、適用が遅れます。代替テキストを隠さないでください。"],
		["HTMLとDOM", "要素にアダプターを適用するとフォントとコンテナ幅を測定します。要素削除時はdestroy、設定変更時はupdateを使用します。"],
		["ReactとNext.js", "JuliyaProviderで使用言語を一度設定すると、JuliyaTextとuseJuliyaに継承されます。個別のlocaleを指定した場合はそちらが優先され、Providerがなければ韓国語になります。i18nの言語タグはko、en、ja、zh、zh-Hansに変換してください。Providerとその利用側は同じパッケージから読み込みます。"],
		["Vue", "ディレクティブを登録し、textとlocaleを指定します。既存のインライン内容にはinline: trueを使用します。"],
		["Svelte", "要素にアクションを指定します。リアクティブな設定変更に対応し、要素の削除時に後処理されます。"],
		["SSRとハイドレーション", "サーバーは最終的な幅やフォントを測定できません。JuliyaSentenceTextはブラウザーAPIなしで文をグループ化します。クライアントのJuliyaProviderを参照できないため、韓国語以外ではlocaleを明示してください。JuliyaTextはハイドレーション後に測定します。"],
		["APIリファレンス", "コアはwrap、splitLines、segmentSentencesを提供します。browserとdomは互換パスです。ReactではJuliyaText、useJuliya、JuliyaProviderを提供し、既存のフレームワークAPIも維持されます。"],
		["トラブルシューティング", "言語、コンテナ幅、フォント読み込み、原文を確認してください。極端に狭い幅では単一の書記素や句読点の組がはみ出すことがあります。"],
	],
	zh: [
		["快速开始", "安装 Juliya，选择语言，并根据实际排版宽度计算换行。省略 locale 时仍使用原来的韩语规则。"],
		["项目配置", "导入 juliya.json 并通过 parseConfig 验证。Provider 共享默认值，显式选项优先。使用 JSON Schema 在编辑器内验证配置。"],
		["DOM 范围","使用 mountJuliyaScope 显式指定范围。排除代码块和控件，并保护内联代码。"],
		["React 范围","对可信或已净化的 HTML 使用 JuliyaScope，普通 JSX 使用 JuliyaText。"],
		["框架范围","Vue 和 Svelte 的指令与 action 共享 JSON 配置。"],
		["诊断","wrapWithDiagnostics 返回选定的边界和成本。诊断需要显式启用。"],
		["性能","使用浏览器基准测试比较批量段落的挂载和更新。"],
		["核心引擎", "传入正数宽度和相同单位的测量函数。balanced 优先最小化行数，再考虑剩余空间与语言边界；greedy 选择当前行最远的可用边界。"],
		["强制换行", "使用字符串内部字素边界对应的 UTF-16 偏移量。强制换行不修改原文，显式换行保存在 breakAfter 中。"],
		["内联标记", "含有链接和强调的文本元素使用 inline 模式，保留现有嵌套文本标记。客户端延迟挂载时可能先显示浏览器默认换行。可见文本应尽早挂载，延迟挂载应在进入视口前留出足够时间。预加载必要字体并指定备用字体；等待 document.fonts.ready 可以减少字体变化引起的重新计算，但会延迟增强。请保持备用文本可访问。"],
		["HTML 和 DOM", "在元素上挂载适配器以测量字体和容器宽度。移除元素时调用 destroy，更改设置时调用 update。"],
		["React 和 Next.js", "使用 JuliyaProvider 统一设置语言，JuliyaText 与 useJuliya 会继承该设置。单独指定的 locale 优先，没有 Provider 时默认使用韩语。请将 i18n 的语言标签映射到 ko、en、ja、zh 或 zh-Hans。Provider 和使用它的组件应从同一软件包导入。"],
		["Vue", "注册指令并传入 text 和 locale。对于已有的内联内容，使用 inline: true。"],
		["Svelte", "在元素上使用 action，响应式选项会更新换行结果，元素移除时清理控制器。"],
		["SSR 与 hydration", "服务端无法得知浏览器实际宽度和字体。JuliyaSentenceText 无需浏览器 API 即可按句子分组。它无法读取客户端 JuliyaProvider，因此非韩语内容需要显式传入 locale。JuliyaText 在 hydration 后进行测量。"],
		["API 参考", "核心导出 wrap、splitLines 和 segmentSentences。browser 与 dom 是兼容入口。React 新增 JuliyaText、useJuliya 和 JuliyaProvider，原有框架 API 保持兼容。"],
		["问题排查", "检查所选语言、容器实际宽度、字体加载和原文。极窄宽度下，单个字素或受保护的标点组合可能超出容器。"],
	],
} as const;

const sections = {
	en: {
		"start": [["설치","Installation","Install one package with the package manager you use. Node.js 20 or newer and modern browsers with `Intl.Segmenter` are supported. React requires 18.2 or newer."],["1분-만에-적용하기","Apply in one minute","Replace a text heading with `JuliyaText`. It measures the element's content width and font and recalculates when either changes. Use `JuliyaProvider` to configure a language for descendants."],["어떤-진입점을-사용하나요","Choose an entry point","Use the core engine for measured strings and the adapter for your framework when the DOM should be measured automatically."],["어떤-방식으로-적용할까요","#Choose an integration","For existing HTML use `mountJuliyaScope` on an explicit root; ordinary React JSX uses `JuliyaText`. For custom rendering use `wrap` or `observeJuliya`. See [project configuration](configuration.md) and [scoped DOM](scope.md)."],["javascript-첫-예제","First JavaScript example","This example counts Unicode code points instead of pixels; pass a measurement in matching units for real layouts."],["다음-단계","Next steps","Read [the core engine](core.md), [forced breaks](forced-breaks.md), [React](react.md), [Vue](vue.md), [Svelte](svelte.md) or [SSR](ssr.md) for your use case."]],
		"configuration": [["json으로-설정하기","JSON configuration","Import `juliya.json` explicitly and validate with `parseConfig`. The optional JSON schema is packaged as `dist/juliya.schema.json`. A Provider supplies defaults but does not automatically mutate arbitrary HTML; use [scoped DOM](scope.md) for selector rules."],["typescript로-설정하기","TypeScript configuration","Use `defineConfig` for typed defaults and selectors. `include` and `exclude` belong to a mounted scope."],["중첩-설정과-개별-옵션","Nested configuration and explicit options","Defaults inherit from the nearest Provider. Explicit component options override inherited values without changing global state."]],
		"scope": [["마운트와-해제","Mount and cleanup","Only `include` selectors or `data-juliya` opted-in elements are managed. Call `refresh` for external stylesheet changes, `update` for new configuration, and `destroy` when removing the container."],["대상과-제외","Targets and exclusions","Use `exclude` or `data-juliya-ignore` to opt out. Nested scopes belong to the nearest owner; code blocks, editable elements and controls are excluded. Inline code is protected; if a planned break crosses it, the paragraph uses native wrapping. Existing inline nodes and styles are preserved on cleanup."],["css-옵션","CSS options","After scope initialization, `--juliya-locale`, `--juliya-strategy` and `--juliya-break-long-words` override selector rules; valid `data-juliya-*` attributes take precedence. CSS alone does not start the engine."]],
		"react-scope": [["소유한-html-렌더링","Render owned HTML","Use trusted or sanitized HTML with `JuliyaScope`. Juliya is not an HTML sanitizer. SSR first renders original HTML, then enhancement occurs after hydration."],["react-소유권","React ownership","Use `useJuliyaScope(config)` on DOM owned by an external renderer. For ordinary React-managed JSX, use `JuliyaText` or `useJuliya`; do not mutate React-owned children with a scope."]],
		"framework-scopes": [["vue-3","Vue 3","The scope directive removes prior DOM mutations before Vue updates and reapplies after the update. Validate the same JSON settings as the DOM API."],["svelte","Svelte","The scope action is for externally owned markup or trusted `{@html}` content. For dynamic strings rendered by Svelte use the individual action. The caller sanitizes the HTML."]],
		"diagnostics": [["코어-진단","Core diagnostics","`wrapWithDiagnostics` returns the same lines plus selected UTF-16 boundaries, width, strategy, duration and balanced costs. Costs are heuristic, not grammatical ground truth."],["적용-범위의-옵션-확인","Inspect scope options","Pass an opt-in `onDecision` callback to `mountJuliyaScope` for mount, update, exclusion and teardown decisions. Callback errors are isolated; original text is not logged or sent automatically."]],
		"performance": [["실행","Run the benchmark","Build first, install the Playwright test dependencies and browsers, then execute the benchmark on Chromium, Firefox and WebKit. CI also builds the pinned v0.4.4 release (commit 1f90a0a) separately and compares individual controllers on 100 short and 24 long paragraphs. JULIYA_BASELINE_DIST optionally points to a built v0.4.4 dist directory for local comparisons. The old version has no scope API; same-version individual mode remains the scope baseline, and the historical correctness results are observational."],["측정-항목","Measurements","Compare individual controllers with scopes for 10, 100 and 500 short paragraphs and 24 long paragraphs in four languages. Interleave the two modes across three repetitions and report median timings, measurements, Canvas allocations, mutation/resize deliveries, scope scans, listener cleanup and supported long task/layout shift observations. The long workload exercises a real font load, inline style, locale and content changes, unchanged refresh and remount. Source, width and restored markup are correctness checks. Short workloads verify that the generated break positions change on resize and match a fresh scope at that width, outside the timed phases. They enforce at most eight scans through resize and a paired median measurement-count ratio no higher than 1.10. The 500-paragraph paired median timing budget is 2× the individual mode and reported as an observation, not a time-based CI failure. Optional nonstandard usedJSHeapSize snapshots are not proof of retained memory or garbage collection; cleanup is verified through deterministic observer/listener counts and zero work after destroy. Chromium also reports CDP heap and DOM counters after explicit garbage collection, with three warm-up cycles and ten measured mount/destroy/DOM-removal cycles; this is a bounded observation, not a cross-engine memory guarantee. In [CI run 46368371287](https://github.com/Oddmash/juliya/actions/runs/46368371287), the 500-paragraph scope-to-individual resize ratios were Chromium 1.04×, Firefox 1.01× and WebKit 1.02×; scope scans had a median of four. This is not a speed guarantee."]],
		"core": [["wrap","wrap","Pass a positive finite width and a measurement function returning finite, nonnegative values. Options include locale, strategy, breakLongWords and forcedBreaks."],["폭과-측정-함수의-단위","#Width and measurement units","The example counts code points; CSS pixels require a canvas or DOM measurement in pixels with the same font and spacing."],["전략-선택","Choose a strategy","Balanced minimizes line count, then considers boundary costs and remaining width. Greedy chooses the furthest fitting legal boundary on each line."],["반환값","Return value","A `WrappedLine` contains text, UTF-16 start/end offsets, measured width and source breakAfter. Join text and breakAfter to restore source exactly."],["빈-문자열과-긴-어절","Empty strings and long words","Empty text returns one zero-width line. With breakLongWords false, a long word can overflow; a grapheme wider than available width can overflow in either mode."],["문장-분리","Sentence segmentation","`segmentSentences(text, locale)` returns source-preserving segments with UTF-16 offsets. Use `splitLines` for explicit and forced breaks without measurement."],["제한-사항","Limitations","Language scoring is heuristic, not complete morphological analysis. Measurements should generally grow with appended text."]],
		"forced-breaks": [["원문에-개행이-있는-경우","Existing line breaks","Source CRLF and LF are retained in `breakAfter`. Automatic wraps do not insert characters into the original string."],["forcedbreaks","forcedBreaks","Provide source UTF-16 positions to force a boundary even when more content fits. Locations are sorted and duplicates removed; long segments still wrap automatically."],["유효한-위치","Valid positions","Only internal grapheme boundaries are accepted. Index zero, end-of-string and positions inside combined emoji or graphemes throw RangeError."],["ssr-초기-개행","SSR initial line breaks","`splitLines` preserves explicit and forced breaks without measuring width. Use the same initial result on server and client."],["react에서-동적으로-제어","Dynamic React control","Use `useJuliya` with `initialForcedBreaks`, then `setForcedBreaks` or `clearForcedBreaks`. Recalculate indices when text changes."]],
		"inline": [["react와-nextjs","React and Next.js","Use `JuliyaText` for supported inline text children. Links and emphasis remain available; arbitrary components and block children are not measured."],["일반-html","Plain HTML","Mount inline mode on an existing element. Cleanup preserves author nodes and removes generated breaks."],["개행과-측정","Line breaks and measurement","Explicit source breaks take priority. The adapter measures inline font styles; protected code can fall back to browser wrapping."],["첫-화면과-글꼴-로딩","First paint and fonts","Mount visible text early. Preload required fonts and keep fallback text accessible. Waiting for fonts may reduce reflow but delays enhancement."]],
		"dom": [["번들러-없는-정적-html","Static HTML without a bundler","Serve an ESM distribution through a pinned version URL, import it as a module, and mount after selecting a measurable element."],["npm과-빌드-도구를-사용하는-경우","npm and build tools","Install the package and import the DOM adapter. Supply either `text` in string mode or `inline: true` for existing markup."],["언어-선택","Language selection","Pass locale as `ko`, `en`, `ja`, `zh` or `zh-Hans`. The default is Korean."],["인라인-마크업","Inline markup","Use `inline: true` to preserve links and emphasis rather than replacing children. Do not pass text simultaneously."],["옵션","Options","Common options include locale, strategy, breakLongWords and forcedBreaks. The DOM adapter measures font and content width."],["업데이트와-해제","Update and cleanup","Use controller.update for options, controller.refresh to remeasure and controller.destroy on removal."],["폭과-텍스트가-바뀔-때","#Width and text changes","Resize and font events trigger fresh measurements; update the controller when its source text changes."],["dom을-직접-관리하지-않는-관찰-api","Observe without owning DOM","Use `observeJuliya(element, options, onLayout)` when the caller wants to render lines. The layout contains `lines` and `measured`."],["canvas-측정","Canvas measurement","Use `createCanvasMeasure` with a matching font and spacing, then pass the function to the core `wrap`."]],
		"react": [["juliyatext","JuliyaText","Render text with an explicit element via `as`. The component measures client width; ordinary JSX and inline strings are appropriate."],["juliyaprovider","JuliyaProvider","Pass locale or validated configuration once for descendants. Explicit props override inherited settings."],["i18n-연동","#Connect i18n","Map application language tags to ko, en, ja, zh or zh-Hans and re-render the Provider when language changes."],["동적-텍스트","Dynamic text","Pass new children; the component recomputes from the updated source without manually changing DOM."],["인라인-jsx","Inline JSX","Supported links and emphasis retain semantics. Use an externally owned scope for trusted rendered HTML."],["usejuliya-사용법","useJuliya","The hook returns ref, lines, measured, locale and forced-break controls. Attach the ref to a measurable element and render lines yourself."],["훅-옵션","#Hook options","Pass text, locale, strategy, breakLongWords and forcedBreaks as appropriate. Width is measured in the browser."],["제어형과-비제어형","#Controlled and uncontrolled","Use forcedBreaks to control positions externally, or initialForcedBreaks and the setters for local state."],["nextjs-app-router","Next.js App Router","Client components measure after hydration; `JuliyaSentenceText` can group source sentences in Server Components with an explicit locale."]],
		"vue": [["로컬-디렉티브","Local directive","Import `juliyaDirective` using Vue's `v` directive naming convention and bind options to the text element."],["전역-등록","Global registration","Register the directive on the application if shared across components."],["필수-옵션","Required options","Supply `text` for string mode or `inline: true` for markup owned by the adapter."],["언어-선택","Language selection","Pass a locale directly; Korean is the default when omitted."],["인라인-마크업","Inline markup","Avoid Vue-managed dynamic children inside the directive's target. Use the scope directive for rendered HTML."],["반응형-옵션","Reactive options","Pass reactive text and options; directive lifecycle updates the controller and unmount cleans it up."],["nuxt와-ssr","Nuxt and SSR","Server output must remain deterministic. Measure only after mount in the browser."]],
		"svelte": [["기본-액션","Basic action","Attach the `juliya` action with options to an element that has a measurable width."],["언어-선택","Language selection","Pass the locale explicitly for multilingual apps; omitted locale is Korean."],["필수-옵션","Required options","Pass `text` or `inline: true`, not both."],["인라인-마크업","Inline markup","For trusted externally rendered HTML use `juliyaScope`; do not mutate Svelte-owned dynamic text from both paths."],["상태-변경과-강제-경계","State changes and forced boundaries","Reactive action parameters call update; removal calls destroy. Keep forced UTF-16 offsets in sync with the text."],["sveltekit와-ssr","SvelteKit and SSR","Render consistent server content first and enhance after browser hydration."]],
		"ssr": [["react와-nextjs","React and Next.js","`JuliyaText` initially preserves original text and explicit breaks. The client measures the actual layout after hydration."],["server-component-전용-api","Server Component API","`JuliyaSentenceText` groups sentences without browser APIs and cannot inherit a client Provider. Pass the locale directly."],["강제-개행과-초기-화면","Forced breaks and first paint","Use the same `splitLines` result from source and forced break positions on server and client."],["프레임워크-독립-ssr","Framework-independent SSR","Render source text and explicit breaks first, then mount the chosen browser adapter."],["주의할-점","Cautions","Actual font and width are unavailable on the server. Font loading can reflow content; keep the original text accessible."]],
		"api": [["코어","Core","Use wrap, splitLines and segmentSentences for measured wrapping, explicit/forced lines and source-preserving sentence segments."],["dom","DOM","Import createCanvasMeasure, observeJuliya, mountJuliya and mountJuliyaScope from `/dom`. DOM controllers expose update, refresh and destroy."],["mountjuliya과-observejuliya","#mountJuliya and observeJuliya","Mount applies breaks to an element; observe instead returns lines and measured state through a callback without replacing child nodes."],["react","React","Use JuliyaText and useJuliya for measured JSX, JuliyaProvider for defaults and JuliyaScope for trusted owned HTML. The separate `/react/server` entry exports JuliyaSentenceText. Existing aliases `WrapText`, `useKowrap` and `SentenceText` still work; new code should use the Juliya names. Import the Provider and its consumers from the same package."],["vue와-svelte","Vue and Svelte","Import juliyaDirective from `/vue` and juliya from `/svelte`; both delegate to the shared DOM adapter."]],
		"troubleshooting": [["줄바꿈이-적용되지-않아요","Wrapping does not apply","Check positive content width, visibility and display type; a hidden or inline element may not report measurable width."],["줄이-예상보다-많아요","#More lines than expected","Compare actual content width, padding, font, size and letter spacing against the CSS baseline."],["긴-단어가-넘쳐요","Long words overflow","Use breakLongWords true for grapheme splitting when a word is too wide. A single oversize grapheme can still overflow."],["다른-언어의-규칙으로-줄이-나뉘어요","The wrong language rules are applied","Explicit locale overrides inherited Provider defaults; Korean is the fallback. Map i18n tags to supported locales."],["강제-개행에서-rangeerror가-발생해요","RangeError with forced breaks","Check positions are internal UTF-16 grapheme boundaries and update old offsets after source changes."],["canvas-결과와-실제-화면이-조금-달라요","Canvas and DOM differ","Fonts, spacing and browser measurement may differ. Set lang, wait for relevant fonts and inspect the measured content box."],["ssr에서-처음-줄-위치가-달라져요","Initial SSR lines change","Final line widths are only known after client measurement. Preserve source and initial forced breaks during hydration."],["vue-또는-svelte에서-텍스트가-중복돼요","Duplicate Vue or Svelte text","Do not let the framework render children and the DOM adapter mutate them simultaneously; choose the correct ownership model."],["디자인-시스템에서-사용하기","Design system integration","Use Juliya as a dependency rather than copying its engine. Keep consuming lockfiles updated."],["지원-범위","Supported cases","Plain text, headings and supported inline markup in Korean, English, Japanese and Simplified Chinese are the focus. Blocks and arbitrary rendered components are not measured."]],
	},
	ja: {
		"start": [["설치","インストール","利用するパッケージマネージャーで導入してください。Node.js 20以上とIntl.Segmenter対応ブラウザーに対応し、Reactは18.2以上が必要です。"],["1분-만에-적용하기","1分で使う","見出しに`JuliyaText`を使うと、要素の実際の幅とフォントを測定します。多言語アプリでは`JuliyaProvider`で共通の言語を指定できます。"],["어떤-진입점을-사용하나요","エントリーポイントを選ぶ","文字列と測定関数がある場合はコアを、DOMの幅を自動測定する場合はフレームワーク別のアダプターを使います。"],["어떤-방식으로-적용할까요","#統合方法を選ぶ","既存HTMLには`mountJuliyaScope`、Reactの通常のJSXには`JuliyaText`を指定します。独自レンダラーには`wrap`や`observeJuliya`を使います。[プロジェクト設定](configuration.md)と[DOMの範囲設定](scope.md)も参照してください。"],["javascript-첫-예제","最初のJavaScript例","この例はピクセルではなくコードポイント数を幅として使っています。実際の画面では同じ単位の測定関数を渡します。"],["다음-단계","次のステップ","[コアエンジン](core.md)、[強制改行](forced-breaks.md)、[React](react.md)、[Vue](vue.md)、[Svelte](svelte.md)、[SSR](ssr.md)から用途に合う内容を確認してください。"]],
		"configuration": [["json으로-설정하기","JSON設定","`juliya.json`を読み込み`parseConfig`で検証します。スキーマは`dist/juliya.schema.json`にあります。Providerは既定値を渡し、セレクター適用は[DOMの範囲設定](scope.md)が担当します。"],["typescript로-설정하기","TypeScript設定","`defineConfig`を使用して型付きの設定を書けます。includeとexcludeはマウントした範囲に適用されます。"],["중첩-설정과-개별-옵션","入れ子の設定と個別オプション","近いProviderの設定を継承し、明示したオプションが優先されます。グローバル状態は変更しません。"]],
		"scope": [["마운트와-해제","マウントと解除","includeまたはdata-juliyaに該当する要素のみ管理します。設定変更はupdate、スタイルの再取得はrefresh、解除はdestroyを呼びます。"],["대상과-제외","対象と除外","excludeやdata-juliya-ignoreで除外します。最も近い範囲が所有し、フォーム、編集可能要素、コードブロックは除外されます。インラインコードを分割する必要がある場合はブラウザーの改行に戻ります。"],["css-옵션","CSSオプション","--juliya-locale、--juliya-strategy、--juliya-break-long-wordsがセレクター設定より優先され、有効なdata-juliya-*がCSSより優先されます。CSSだけでは起動しません。"]],
		"react-scope": [["소유한-html-렌더링","所有するHTMLを描画","信頼済みまたはサニタイズしたHTMLを`JuliyaScope`へ渡します。初回SSRは元のHTMLを表示し、ハイドレーション後に処理します。JuliyaはHTMLサニタイザーではありません。"],["react-소유권","Reactの所有権","外部レンダラーのDOMには`useJuliyaScope(config)`を使います。Reactが管理するJSXには`JuliyaText`または`useJuliya`を使い、範囲で直接変形しません。"]],
		"framework-scopes": [["vue-3","Vue 3","ディレクティブはVueの更新前に変更を解除し、更新後に再適用します。共通JSON設定をparseConfigで検証してください。"],["svelte","Svelte","外部DOMや信頼済み{@html}には範囲アクションを使います。Svelte自身が描画する動的な文字列には個別アクションを使います。HTMLのサニタイズは呼び出し側で行います。"]],
		"diagnostics": [["코어-진단","コア診断","wrapWithDiagnosticsは通常の行に加えてUTF-16境界、幅、戦略、処理時間、balancedのコストを返します。コストはヒューリスティックであり文法的正解ではありません。"],["적용-범위의-옵션-확인","範囲オプションの確認","mountJuliyaScopeに明示的なonDecisionを渡すとマウント、更新、除外、解除を確認できます。既定では原文を記録・送信しません。診断コールバックの例外は処理から分離されます。"]],
		"performance": [["실행","ベンチマークを実行","ビルド後、Playwrightの依存関係とブラウザーをインストールし、Chromium、Firefox、WebKitで計測します。CIでは固定したv0.4.4（コミット1f90a0a）を別途ビルドし、短い100段落と長い24段落の個別処理も比較します。ローカルではJULIYA_BASELINE_DISTにv0.4.4のビルド済みdistを指定できます。旧版に範囲APIはないため、範囲処理の比較基準は同じバージョンの個別処理であり、旧版の正確性の結果は参考値です。"],["측정-항목","計測項目","10、100、500の短い段落と4言語の長い24段落で、個別処理と範囲処理を比較します。3回の交互実行から時間、測定回数、Canvas生成、Mutation/Resize通知、範囲探索、リスナー解除、対応ブラウザーの長時間タスクとレイアウトシフトの中央値を報告します。長い段落では実際のフォント読み込み、インラインスタイル、言語、内容の変更、変更なしの更新、再マウントを検証します。元の文章、幅、マークアップ復元も検証します。短い段落では幅変更によって生成された改行位置が変わり、同じ幅で新たにマウントした範囲と一致することを時間計測の外で検証します。リサイズまでの範囲探索は8回以下、対応する測定回数比の中央値は1.10以下とします。500段落の時間比の目安は2倍であり、時間そのものはCIの失敗条件ではありません。非標準のusedJSHeapSizeは任意の参考値であり、メモリ保持やGCの証明ではありません。オブザーバーとリスナーの解除、解除後の測定なしを決定的に確認します。Chromiumでは準備3回、計測10回のマウント・解除・DOM削除を行い、明示的GC後のCDPヒープとDOMカウンターの差を報告します。他のブラウザーに共通するメモリ保証ではありません。[CI計測 46368371287](https://github.com/Oddmash/juliya/actions/runs/46368371287)では500段落の範囲処理と個別処理のリサイズ時間比はChromium 1.04倍、Firefox 1.01倍、WebKit 1.02倍、範囲の再探索回数は中央値4回でした。速度の保証ではありません。"]],
		"core": [["wrap","wrap","正の有限幅と有限かつ非負の測定関数を渡します。locale、strategy、breakLongWords、forcedBreaksを指定できます。"],["폭과-측정-함수의-단위","#幅と測定の単位","文字数の例はピクセルではありません。ピクセル幅には同じフォントや間隔のCanvasまたはDOM測定を使います。"],["전략-선택","戦略を選ぶ","balancedは行数を最小化し、余白や言語境界を考慮します。greedyは各行で最も遠い入る境界を選びます。"],["반환값","戻り値","WrappedLineにはtext、UTF-16のstart/end、width、breakAfterがあります。textとbreakAfterを結合すると元の文字列になります。"],["빈-문자열과-긴-어절","空文字と長い語","空文字は幅0の1行を返します。breakLongWordsがfalse、または単一書記素が幅を超える場合ははみ出すことがあります。"],["문장-분리","文の分割","segmentSentences(text, locale)は原文とUTF-16位置を保持します。測定なしの強制改行にはsplitLinesを使います。"],["제한-사항","制限事項","言語判定はヒューリスティックで、完全な形態素解析ではありません。測定幅は通常、文字の追加に伴って増える必要があります。"]],
		"forced-breaks": [["원문에-개행이-있는-경우","原文に改行がある場合","CRLFとLFはbreakAfterに保存されます。自動改行は原文に文字を追加しません。"],["forcedbreaks","forcedBreaks","原文のUTF-16位置を指定して改行を強制します。値は整列・重複排除され、長い部分には自動改行も入ります。"],["유효한-위치","有効な位置","文字列内部の書記素境界だけが有効です。0、末尾、結合絵文字内部ではRangeErrorになります。"],["ssr-초기-개행","SSRの初期改行","splitLinesは幅を測定せず原文と強制境界を処理します。サーバーとクライアントで同じ結果を用います。"],["react에서-동적으로-제어","Reactで動的に制御","useJuliyaのinitialForcedBreaksやsetForcedBreaks、clearForcedBreaksを使います。原文変更時には位置を再計算します。"]],
		"inline": [["react와-nextjs","ReactとNext.js","対応するインラインテキストにはJuliyaTextを使います。リンクや強調を保持し、任意の子コンポーネントやブロックは測定しません。"],["일반-html","一般HTML","既存要素にinline: trueを指定します。解除時に作者のノードを保持し生成した改行を除去します。"],["개행과-측정","改行と測定","明示的改行を優先し、インラインのフォントを測ります。保護対象のコードを分割する場合はブラウザーの改行に戻ります。"],["첫-화면과-글꼴-로딩","初回描画とフォント","早期マウントとフォントの事前読み込みを検討してください。フォント準備を待つと再描画は減る場合がありますが適用は遅れます。"]],
		"dom": [["번들러-없는-정적-html","バンドラーなしの静的HTML","バージョンを固定したESM配布URLをインポートし、測定可能な要素にマウントします。"],["npm과-빌드-도구를-사용하는-경우","npmとビルドツール","パッケージからDOMアダプターをインポートし、textまたはinline: trueを渡します。"],["언어-선택","言語選択","localeはko、en、ja、zh、zh-Hansに対応し、省略時は韓国語です。"],["인라인-마크업","インラインマークアップ","inline: trueでリンクや強調を保ちます。textと同時指定しないでください。"],["옵션","オプション","locale、strategy、breakLongWords、forcedBreaksを指定できます。幅とフォントはDOMから測定します。"],["업데이트와-해제","更新と解除","updateで設定を更新、refreshで再測定、destroyで解除します。"],["폭과-텍스트가-바뀔-때","#幅や文章の変更","画面幅やフォントの変化は再計測されます。文字列が変わる場合はコントローラーを更新します。"],["dom을-직접-관리하지-않는-관찰-api","DOMを所有しない観測API","observeJuliyaでコールバックにlinesとmeasuredを受け取り、独自に描画できます。"],["canvas-측정","Canvas測定","createCanvasMeasureでフォントと間隔に一致する測定関数を作り、wrapに渡します。"]],
		"react": [["juliyatext","JuliyaText","asで要素を指定して文字列を描画します。実際のコンテンツ幅を測定します。"],["juliyaprovider","JuliyaProvider","localeまたは検証済み設定を下位に渡します。個別指定が既定値より優先されます。"],["i18n-연동","#i18n連携","言語タグをko、en、ja、zh、zh-HansへマッピングしProviderを更新します。"],["동적-텍스트","動的な文章","childrenが変わると再計算します。自分でDOMを書き換える必要はありません。"],["인라인-jsx","インラインJSX","対応するリンクや強調を保持します。信頼済みの外部HTMLに範囲を使えます。"],["usejuliya-사용법","useJuliyaの使い方","ref、lines、measured、locale、強制境界の操作を返します。refを測定可能な要素に付けて自分で描画します。"],["훅-옵션","#フックのオプション","text、locale、strategy、breakLongWords、forcedBreaksを渡せます。幅はブラウザーで測ります。"],["제어형과-비제어형","#制御・非制御","forcedBreaksを外部管理するか、initialForcedBreaksとセッターでローカル状態を管理します。"],["nextjs-app-router","Next.js App Router","クライアントコンポーネントはハイドレーション後に測定します。Server Componentでは明示locale付きJuliyaSentenceTextを利用できます。"]],
		"vue": [["로컬-디렉티브","ローカルディレクティブ","juliyaDirectiveをVueのv命名規則で読み込み、対象要素へ設定をバインドします。"],["전역-등록","グローバル登録","全体で使う場合はアプリにディレクティブを登録できます。"],["필수-옵션","必須オプション","文字列にはtext、既存マークアップにはinline: trueを指定します。"],["언어-선택","言語選択","localeを指定し、省略時は韓国語です。"],["인라인-마크업","インラインマークアップ","同じ要素でVue自身とアダプターが子要素を更新しないようにします。"],["반응형-옵션","リアクティブなオプション","リアクティブな値を変更するとコントローラーが更新され、削除時は解除されます。"],["nuxt와-ssr","NuxtとSSR","初期サーバー出力を一致させ、ブラウザーでマウント後に測定します。"]],
		"svelte": [["기본-액션","基本アクション","測定可能な要素にjuliyaアクションとオプションを適用します。"],["언어-선택","言語選択","localeを明示し、省略時は韓国語になります。"],["필수-옵션","必須オプション","textまたはinline: trueのどちらかを渡します。"],["인라인-마크업","インラインマークアップ","信頼済み外部HTMLにはjuliyaScopeを使用し、Svelteが管理する動的文字列を二重に処理しません。"],["상태-변경과-강제-경계","状態と強制境界","リアクティブな値はupdateで反映され、削除時はdestroyで解除します。文章変更時にUTF-16位置を同期します。"],["sveltekit와-ssr","SvelteKitとSSR","サーバーでは一致する原文を描画し、ブラウザーのハイドレーション後に処理します。"]],
		"ssr": [["react와-nextjs","ReactとNext.js","JuliyaTextは初回に原文と明示的改行を保持し、ハイドレーション後に幅を測ります。"],["server-component-전용-api","Server Component専用API","JuliyaSentenceTextはブラウザーAPIを使わず、クライアントProviderを参照しません。localeを明示します。"],["강제-개행과-초기-화면","強制改行と初回描画","サーバーとクライアントで同じsplitLinesの結果を使用します。"],["프레임워크-독립-ssr","フレームワーク非依存SSR","原文と明示的改行を描画してからブラウザーアダプターをマウントします。"],["주의할-점","注意点","実際の画面幅やフォントはサーバーでは分かりません。フォント読み込みによる再配置を考慮し原文の可読性を保ちます。"]],
		"api": [["코어","コア","測定するwrap、明示・強制改行のsplitLines、文分割のsegmentSentencesを使用します。"],["dom","DOM","/domからcreateCanvasMeasure、observeJuliya、mountJuliya、mountJuliyaScopeを読み込みます。update、refresh、destroyを利用できます。"],["mountjuliya과-observejuliya","#mountJuliyaとobserveJuliya","mountは要素へ改行を適用し、observeは子要素を変更せずコールバックでlinesとmeasuredを返します。"],["react","React","JuliyaText、useJuliya、JuliyaProvider、JuliyaScopeを提供し、/react/serverからJuliyaSentenceTextを読み込みます。 既存の別名 `WrapText`、`useKowrap`、`SentenceText` は引き続き利用できます。新規コードではJuliyaの名前を使い、Providerと利用側を同じパッケージから読み込んでください。"],["vue와-svelte","VueとSvelte","/vueからjuliyaDirective、/svelteからjuliyaを読み込みます。共通DOMアダプターを使用します。"]],
		"troubleshooting": [["줄바꿈이-적용되지-않아요","改行が適用されない","要素の幅、表示状態、displayを確認します。非表示やinline要素では測定幅を得られない場合があります。"],["줄이-예상보다-많아요","#予想より行数が多い","実際のコンテンツ幅、余白、フォント、サイズ、文字間隔を揃えて比較してください。"],["긴-단어가-넘쳐요","長い語がはみ出す","breakLongWordsをtrueにすると書記素単位で分割します。単一書記素が幅より広ければはみ出す場合があります。"],["다른-언어의-규칙으로-줄이-나뉘어요","別の言語規則になる","個別localeがProviderより優先され、省略時は韓国語です。i18nタグを対応言語へ変換してください。"],["강제-개행에서-rangeerror가-발생해요","強制改行でRangeError","内部UTF-16書記素境界を指定し、原文変更前の古い位置を使用していないか確認します。"],["canvas-결과와-실제-화면이-조금-달라요","CanvasとDOMの差","フォント読み込み、間隔、ブラウザー差を確認し、langと実際のコンテンツ幅を設定します。"],["ssr에서-처음-줄-위치가-달라져요","SSR初回の位置が変わる","最終的な幅はクライアントで分かります。初回は原文と強制境界を一致させます。"],["vue-또는-svelte에서-텍스트가-중복돼요","VueまたはSvelteで文字が重複する","同じ子DOMをフレームワークとアダプターの両方で変更しないよう所有モデルを選びます。"],["디자인-시스템에서-사용하기","デザインシステムで使用","エンジンをコピーせず依存パッケージとして使用し、利用側のlockfileを更新します。"],["지원-범위","対応範囲","韓国語、英語、日本語、中国語簡体字の通常テキスト、見出し、対応インライン要素が対象です。ブロックや任意の描画コンポーネントは測定しません。"]],
	},
	zh: {
		"start": [["설치","安装","选择你的包管理器。支持 Node.js 20 及以上版本和支持 Intl.Segmenter 的现代浏览器；React 需要 18.2 或以上版本。"],["1분-만에-적용하기","一分钟开始使用","使用 JuliyaText 渲染标题。组件测量元素的实际宽度和字体，并在变化时重新计算。多语言应用可用 JuliyaProvider 设置子组件的语言。"],["어떤-진입점을-사용하나요","选择入口点","已有字符串和测量函数时使用核心引擎，需要自动测量 DOM 时使用相应的框架适配器。"],["어떤-방식으로-적용할까요","#选择集成方式","已有 HTML 使用 mountJuliyaScope，普通 React JSX 使用 JuliyaText。自定义渲染器可用 wrap 或 observeJuliya。参见[项目配置](configuration.md)和[DOM 范围](scope.md)。"],["javascript-첫-예제","第一个 JavaScript 示例","此例用 Unicode 码点数表示宽度而非像素。实际页面需提供相同单位的测量函数。"],["다음-단계","下一步","阅读[核心引擎](core.md)、[强制换行](forced-breaks.md)、[React](react.md)、[Vue](vue.md)、[Svelte](svelte.md)或[SSR](ssr.md)。"]],
		"configuration": [["json으로-설정하기","JSON 配置","导入 juliya.json 并通过 parseConfig 验证。包中包含 dist/juliya.schema.json。Provider 提供默认选项，选择器应用由[DOM 范围](scope.md)负责。"],["typescript로-설정하기","TypeScript 配置","使用 defineConfig 编写类型化配置。include 和 exclude 用于已挂载的范围。"],["중첩-설정과-개별-옵션","嵌套配置与显式选项","默认值继承最近的 Provider，组件显式选项优先，不会改变全局状态。"]],
		"scope": [["마운트와-해제","挂载与清理","仅管理 include 选择器或 data-juliya 指定的元素。使用 refresh 重新读取样式，update 更新配置，移除容器时调用 destroy。"],["대상과-제외","目标与排除","exclude 和 data-juliya-ignore 可排除元素。最近的范围拥有元素，表单、可编辑元素和代码块不会处理。如果计划的换行穿过内联代码，段落将使用浏览器的默认换行。"],["css-옵션","CSS 选项","--juliya-locale、--juliya-strategy 和 --juliya-break-long-words 优先于选择器规则，有效的 data-juliya-* 优先于 CSS。仅声明 CSS 不会启动引擎。"]],
		"react-scope": [["소유한-html-렌더링","渲染受控 HTML","将可信或已净化的 HTML 传给 JuliyaScope。服务端先渲染原始 HTML，hydration 后再增强。Juliya 不是 HTML 净化器。"],["react-소유권","React 所有权","外部渲染器的 DOM 可使用 useJuliyaScope(config)。React 自己管理的 JSX 应使用 JuliyaText 或 useJuliya，而不是直接通过范围修改。"]],
		"framework-scopes": [["vue-3","Vue 3","指令在 Vue 更新前撤销旧 DOM 修改，更新后重新应用。使用 parseConfig 验证共享 JSON 配置。"],["svelte","Svelte","范围 action 用于外部 DOM 或可信的 {@html} 内容。Svelte 自己渲染的动态字符串使用单独的 action。调用者负责净化 HTML。"]],
		"diagnostics": [["코어-진단","核心诊断","wrapWithDiagnostics 返回原有行数据，以及 UTF-16 边界、宽度、策略、耗时和 balanced 成本。成本是启发式指标，不是语法正确性的证明。"],["적용-범위의-옵션-확인","检查范围选项","为 mountJuliyaScope 显式提供 onDecision，可查看挂载、更新、排除与清理原因。默认不会记录或传输原文。回调异常会与换行处理隔离。"]],
		"performance": [["실행","运行基准测试","构建后安装 Playwright 测试依赖与浏览器，在 Chromium、Firefox 和 WebKit 中运行基准测试。CI 还单独构建固定的 v0.4.4（提交 1f90a0a），比较 100 个短段落和 24 个长段落的单独挂载。在本地可通过 JULIYA_BASELINE_DIST 指向 v0.4.4 构建后的 dist。旧版没有范围 API，范围处理仍与同版本单独挂载比较，旧版正确性结果只供参考。"],["측정-항목","测量项目","比较 10、100、500 个短段落及 4 种语言的 24 个长段落，交替执行两种模式三次。报告时间、测量次数、Canvas 创建次数、Mutation/Resize 通知、范围扫描、监听器清理、浏览器支持的长任务和布局偏移中位数。长段落测试真实字体加载、内联样式、语言和内容变化，以及无变化刷新和重新挂载。验证原文、宽度与标记恢复。短段落在计时阶段外验证调整尺寸改变了生成的换行位置，且与相同宽度下重新挂载的范围一致。截至调整尺寸时扫描不超过 8 次，配对测量次数比的中位数不超过 1.10。500 段落的时间比参考上限为 2 倍，仅作观测，不按绝对耗时判定 CI 失败。可选的非标准 usedJSHeapSize 快照不证明内存留存或垃圾回收；通过确定性的观察器、监听器和销毁后零测量验证清理。Chromium 另行执行 3 次预热和 10 次测量的挂载、销毁、DOM 删除循环，在显式 GC 后报告 CDP 堆和 DOM 计数变化。这只是有限的观测，并不代表跨浏览器内存保证。[CI 测量 46368371287](https://github.com/Oddmash/juliya/actions/runs/46368371287)中，500 段落范围与单独挂载的调整尺寸时间比分别为 Chromium 1.04 倍、Firefox 1.01 倍、WebKit 1.02 倍，范围重新扫描次数中位数为 4。不代表任何速度保证。"]],
		"core": [["wrap","wrap","传入有限正宽度和返回有限非负数的测量函数。可选 locale、strategy、breakLongWords 和 forcedBreaks。"],["폭과-측정-함수의-단위","#宽度和测量单位","示例中的宽度是码点数而非像素。像素测量需使用相同字体、字号和间距的 Canvas 或 DOM 测量。"],["전략-선택","选择策略","balanced 优先最小化行数，再考虑剩余空间和语言边界；greedy 每次选择能容纳的最远合法边界。"],["반환값","返回值","WrappedLine 包含 text、UTF-16 start/end、width 和 breakAfter。将 text 与 breakAfter 拼接即可恢复原始字符串。"],["빈-문자열과-긴-어절","空字符串和长词","空字符串返回一个宽度为零的行。breakLongWords 为 false 时长词可能溢出；单个字素宽于容器时也可能溢出。"],["문장-분리","句子分割","segmentSentences(text, locale) 保留原文与 UTF-16 位置。无需测量的强制换行使用 splitLines。"],["제한-사항","限制","语言评分属于启发式规则，并非完整形态分析。测量宽度通常应随字符串增长而增加。"]],
		"forced-breaks": [["원문에-개행이-있는-경우","原文已有换行","CRLF 和 LF 保存在 breakAfter 中。自动换行不修改原始字符串。"],["forcedbreaks","forcedBreaks","指定原文 UTF-16 位置强制换行。位置会排序和去重，过长片段仍可自动换行。"],["유효한-위치","有效位置","只能指定字符串内部的字素边界。位置零、字符串末尾或组合表情内部会抛出 RangeError。"],["ssr-초기-개행","SSR 初始换行","splitLines 无需测量宽度即可处理显式与强制边界。服务端与客户端使用相同初始结果。"],["react에서-동적으로-제어","React 动态控制","使用 useJuliya 的 initialForcedBreaks、setForcedBreaks 和 clearForcedBreaks。原文变化后重新计算偏移量。"]],
		"inline": [["react와-nextjs","React 和 Next.js","使用 JuliyaText 渲染支持的内联文本，保留链接和强调。任意子组件和块元素不参与测量。"],["일반-html","普通 HTML","使用 inline: true 挂载现有元素。清理时保留原始节点并移除生成的换行。"],["개행과-측정","换行和测量","原文显式换行优先，适配器测量内联字体样式。若受保护代码需要被拆分，则回退至浏览器换行。"],["첫-화면과-글꼴-로딩","首屏和字体加载","尽早挂载可见文本并预加载必要字体。等待字体加载可减少重排但会延迟增强，需保留可读原文。"]],
		"dom": [["번들러-없는-정적-html","无需打包工具的静态 HTML","使用固定版本的 ESM 模块 URL，找到可测量的元素后进行挂载。"],["npm과-빌드-도구를-사용하는-경우","npm 和构建工具","导入 DOM 适配器，根据字符串模式传入 text，已有标记则传入 inline: true。"],["언어-선택","语言选择","locale 支持 ko、en、ja、zh、zh-Hans，省略时为韩语。"],["인라인-마크업","内联标记","使用 inline: true 保留链接和强调，不要同时传入 text。"],["옵션","选项","可指定 locale、strategy、breakLongWords、forcedBreaks；DOM 适配器测量字体与内容宽度。"],["업데이트와-해제","更新与清理","使用 update 更新选项、refresh 重新测量，移除元素时调用 destroy。"],["폭과-텍스트가-바뀔-때","#宽度和文本变化","观察字体与容器宽度变化，文本改变时更新控制器。"],["dom을-직접-관리하지-않는-관찰-api","不拥有 DOM 的观察 API","通过 observeJuliya 回调获取 lines 与 measured，由调用者自行渲染。"],["canvas-측정","Canvas 测量","使用 createCanvasMeasure 创建与字体和间距一致的测量函数，再传给 wrap。"]],
		"react": [["juliyatext","JuliyaText","使用 as 指定元素来渲染字符串，组件会测量实际内容宽度。"],["juliyaprovider","JuliyaProvider","向子组件提供 locale 或已验证配置，显式组件属性优先。"],["i18n-연동","#连接 i18n","将应用语言标签映射到 ko、en、ja、zh 或 zh-Hans，并在语言变化时更新 Provider。"],["동적-텍스트","动态文本","children 改变时重新计算，不需要手动修改 DOM。"],["인라인-jsx","内联 JSX","支持的链接与强调保留语义。可信外部 HTML 可以使用范围 API。"],["usejuliya-사용법","useJuliya 的用法","返回 ref、lines、measured、locale 和强制换行控制项。将 ref 连接到可测量元素并自行渲染。"],["훅-옵션","#Hook 选项","传入 text、locale、strategy、breakLongWords 和 forcedBreaks 等选项。宽度在浏览器中测量。"],["제어형과-비제어형","#受控与非受控","使用 forcedBreaks 外部控制，或通过 initialForcedBreaks 和设置函数管理本地状态。"],["nextjs-app-router","Next.js App Router","客户端组件在 hydration 后测量；Server Component 可使用显式 locale 的 JuliyaSentenceText。"]],
		"vue": [["로컬-디렉티브","局部指令","按 Vue 的 v 指令命名惯例导入 juliyaDirective，并绑定目标元素选项。"],["전역-등록","全局注册","跨组件使用时可将指令注册到应用。"],["필수-옵션","必填选项","字符串模式提供 text，已有标记使用 inline: true。"],["언어-선택","语言选择","传入 locale；省略时为韩语。"],["인라인-마크업","内联标记","避免 Vue 和适配器同时更新同一元素的子节点。"],["반응형-옵션","响应式选项","响应式值变化时更新控制器，卸载时清理。"],["nuxt와-ssr","Nuxt 和 SSR","保持服务端初始输出一致，在浏览器挂载后测量。"]],
		"svelte": [["기본-액션","基本 action","在可测量元素上使用 juliya action 并传入选项。"],["언어-선택","语言选择","显式指定 locale，省略时为韩语。"],["필수-옵션","必填选项","提供 text 或 inline: true，不能同时提供两者。"],["인라인-마크업","内联标记","可信外部 HTML 使用 juliyaScope，避免重复处理 Svelte 自己管理的动态文本。"],["상태-변경과-강제-경계","状态与强制边界","响应式值更新会调用 update，移除时调用 destroy。文本修改后同步 UTF-16 偏移量。"],["sveltekit와-ssr","SvelteKit 和 SSR","先渲染一致的原始文本，在浏览器 hydration 后增强。"]],
		"ssr": [["react와-nextjs","React 和 Next.js","JuliyaText 初始保留原文与显式换行，hydration 后测量实际宽度。"],["server-component-전용-api","Server Component API","JuliyaSentenceText 无需浏览器 API，也不能读取客户端 Provider；需显式 locale。"],["강제-개행과-초기-화면","强制换行与首屏","服务端和客户端使用相同的 splitLines 初始结果。"],["프레임워크-독립-ssr","独立于框架的 SSR","先渲染原文和显式换行，然后挂载浏览器适配器。"],["주의할-점","注意事项","服务端不知道实际宽度和字体；考虑字体加载后的重排，并保持原文可读。"]],
		"api": [["코어","核心","使用 wrap 计算换行、splitLines 处理显式和强制换行、segmentSentences 保留原文的句子分段。"],["dom","DOM","从 /dom 导入 createCanvasMeasure、observeJuliya、mountJuliya 和 mountJuliyaScope。控制器提供 update、refresh 和 destroy。"],["mountjuliya과-observejuliya","#mountJuliya 和 observeJuliya","mount 将换行应用到元素，observe 通过回调返回 lines 和 measured 而不替换子节点。"],["react","React","提供 JuliyaText、useJuliya、JuliyaProvider 和 JuliyaScope；/react/server 导出 JuliyaSentenceText。 现有别名 `WrapText`、`useKowrap` 和 `SentenceText` 仍可使用。新代码使用 Juliya 名称，Provider 和使用它的组件应从同一个包导入。"],["vue와-svelte","Vue 和 Svelte","从 /vue 导入 juliyaDirective，从 /svelte 导入 juliya，共用 DOM 适配器。"]],
		"troubleshooting": [["줄바꿈이-적용되지-않아요","未应用换行","检查有效宽度、可见性和 display；隐藏或 inline 元素可能没有可测量的宽度。"],["줄이-예상보다-많아요","#行数超过预期","比较实际内容宽度、内边距、字体、字号、字间距等是否一致。"],["긴-단어가-넘쳐요","长词溢出","breakLongWords 为 true 时按字素分割，单个过宽字素仍可能溢出。"],["다른-언어의-규칙으로-줄이-나뉘어요","使用了其他语言的规则","显式 locale 优先于 Provider；默认韩语。将 i18n 标签映射到支持的语言。"],["강제-개행에서-rangeerror가-발생해요","强制换行出现 RangeError","检查偏移量指向内部 UTF-16 字素边界，而不是修改前的旧位置。"],["canvas-결과와-실제-화면이-조금-달라요","Canvas 与 DOM 不同","字体加载、间距和浏览器支持存在差异。指定 lang 并检查实际内容区域。"],["ssr에서-처음-줄-위치가-달라져요","SSR 初始行位置变化","客户端测量后才能确定最终行位置。首次渲染应保留原文和强制换行。"],["vue-또는-svelte에서-텍스트가-중복돼요","Vue 或 Svelte 文本重复","不要让框架和适配器同时修改同一子 DOM；选择正确的所有权模式。"],["디자인-시스템에서-사용하기","设计系统集成","将 Juliya 作为依赖使用，而非复制引擎代码，并更新消费项目锁文件。"],["지원-범위","支持范围","主要支持韩语、英语、日语和简体中文普通文本、标题以及支持的内联标记，不测量块元素与任意渲染组件。"]],
	},
} as const;

const primaryExampleSections = {
  "start": "설치",
  "configuration": "json으로-설정하기",
  "scope": "마운트와-해제",
  "react-scope": "소유한-html-렌더링",
  "framework-scopes": "vue-3",
  "diagnostics": "코어-진단",
  "performance": "실행",
  "core": "wrap",
  "forced-breaks": "원문에-개행이-있는-경우",
  "inline": "react와-nextjs",
  "dom": "번들러-없는-정적-html",
  "react": "juliyatext",
  "vue": "로컬-디렉티브",
  "svelte": "기본-액션",
  "ssr": "react와-nextjs",
  "api": "코어",
  "troubleshooting": "줄바꿈이-적용되지-않아요"
} as const;

const groups = {
	en: ["Getting started", "Core concepts", "Frameworks", "Advanced"],
	ja: ["はじめる", "基本機能", "フレームワーク", "応用"],
	zh: ["开始使用", "核心功能", "框架", "进阶"],
} as const;
const groupIndexes = [0, 0, 1, 2, 2, 3, 3, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3] as const;

const fence = (format: string, snippet: string) => "\x60\x60\x60" + format + "\n" + snippet + "\n\x60\x60\x60";
const packageCommands = fence("package-managers", "npm install @oddmash/juliya\npnpm add @oddmash/juliya\nyarn add @oddmash/juliya");
const entryTable = (locale: Exclude<SiteLocale, "ko">) => {
	const labels = { en: ["Environment", "Import", "Main API"], ja: ["環境", "インポート", "主要API"], zh: ["环境", "导入路径", "主要 API"] }[locale];
	return [
		"| " + labels.join(" | ") + " |", "| --- | --- | --- |",
		"| JavaScript / TypeScript | `@oddmash/juliya` | `wrap`, `splitLines`, `segmentSentences` |",
		"| HTML / DOM | `@oddmash/juliya/dom` | `mountJuliya`, `mountJuliyaScope` |",
		"| React / Next.js | `@oddmash/juliya/react` | `JuliyaText`, `useJuliya`, `JuliyaProvider` |",
		"| React Server Component | `@oddmash/juliya/react/server` | `JuliyaSentenceText` |",
		"| Vue 3 | `@oddmash/juliya/vue` | `juliyaDirective` |",
		"| Svelte | `@oddmash/juliya/svelte` | `juliya` |",
	].join("\n");
};

const optionTable = (locale: Exclude<SiteLocale, "ko">, names: readonly (keyof typeof optionRows)[]) => {
	const labels = {
		en: { header: ["Option", "Required", "Default", "Purpose"], required: "Required", conditional: "Conditional", optional: "Optional" },
		ja: { header: ["オプション", "必須", "既定値", "役割"], required: "必須", conditional: "条件付き必須", optional: "任意" },
		zh: { header: ["选项", "必填", "默认值", "用途"], required: "必填", conditional: "条件必填", optional: "可选" },
	}[locale];
	return [
		"| " + labels.header.join(" | ") + " |", "| --- | --- | --- | --- |",
		...names.map(name => {
			const [requirement, defaultValue, descriptions] = optionRows[name];
			const displayName = name === "hookText" ? "text" : name === "serverChildren" ? "children" : name;
			return "| `" + displayName + "` | " + labels[requirement] + " | " + defaultValue + " | " + descriptions[locale] + " |";
		}),
	].join("\n");
};
const optionRows = {
	width: ["required", "-", { en: "Positive finite line width", ja: "正の有限行幅", zh: "有限正行宽" }],
	measure: ["required", "-", { en: "Measure text in matching units", ja: "同じ単位の測定関数", zh: "相同单位的测量函数" }],
	measureRange: ["optional", "-", { en: "Measure a source range directly", ja: "原文範囲を直接測定", zh: "直接测量原文范围" }],
	locale: ["optional", "`ko`", { en: "Language rules; React also reads the nearest Provider", ja: "言語規則、Reactは最も近いProviderも参照", zh: "语言规则；React 还读取最近的 Provider" }],
	strategy: ["optional", "`balanced`", { en: "Balanced or greedy layout", ja: "balancedまたはgreedy", zh: "balanced 或 greedy 布局" }],
	breakLongWords: ["optional", "`true`", { en: "Allow grapheme-safe splits for overlong words", ja: "長い語を書記素境界で分割", zh: "允许在字素边界拆分长词" }],
	forcedBreaks: ["optional", "-", { en: "Source UTF-16 boundary offsets", ja: "原文のUTF-16境界位置", zh: "原文 UTF-16 边界偏移量" }],
	text: ["conditional", "-", { en: "Source for string mode; omit in inline mode", ja: "文字列モードの原文、inlineでは省略", zh: "字符串模式原文；内联模式省略" }],
	inline: ["conditional", "`false`", { en: "Set true for existing inline markup", ja: "既存インライン要素ではtrue", zh: "已有内联标记时设为 true" }],
	children: ["required", "-", { en: "Text or supported inline children", ja: "文字列または対応するインライン子要素", zh: "文本或受支持的内联子节点" }],
	hookText: ["required", "-", { en: "Source string for the hook", ja: "フックで使う原文文字列", zh: "Hook 使用的原始字符串" }],
	serverChildren: ["required", "-", { en: "Original string (not JSX)", ja: "文字列の原文（JSXではない）", zh: "原始字符串（不接受 JSX）" }],
	as: ["optional", "`span`", { en: "Rendered element", ja: "描画要素", zh: "渲染元素" }],
	initialForcedBreaks: ["optional", "`[]`", { en: "Uncontrolled initial forced boundaries", ja: "非制御の初期強制境界", zh: "非受控初始强制边界" }],
	onForcedBreaksChange: ["optional", "-", { en: "Controlled boundaries callback", ja: "制御された境界の変更コールバック", zh: "受控边界变化回调" }],
} as const;

const slugs = ["start", "configuration", "scope", "react-scope", "framework-scopes", "diagnostics", "performance", "core", "forced-breaks", "inline", "dom", "react", "vue", "svelte", "ssr", "api", "troubleshooting"] as const;
export const translatedGuideSlugs = slugs;
export const translatedGuides = (locale: Exclude<SiteLocale, "ko">) => {
	const lang = engineLocale(locale);
	const sample = { en: "Read every line naturally.", ja: "文章を自然に読みやすく。", zh: "让每一行自然易读。" }[locale];
	const code = {
		start: ["bash", "pnpm add @oddmash/juliya"],
		configuration: ["tsx", `import { parseConfig } from '@oddmash/juliya';\nimport { JuliyaProvider } from '@oddmash/juliya/react';\nimport config from './juliya.json';\n\n<JuliyaProvider config={parseConfig(config)}><App /></JuliyaProvider>`],
		scope: ["ts", `import { mountJuliyaScope } from '@oddmash/juliya/dom';\nconst scope = mountJuliyaScope(root, { include: ['h1', 'p'], locale: '${lang}' });\nscope.destroy();`],
		"react-scope": ["tsx", `import { JuliyaScope } from '@oddmash/juliya/react';\n<JuliyaScope html={sanitizedHtml} config={{ include: ['p'] }} />`],
		 "framework-scopes": ["text", `<script setup>\nimport { parseConfig } from '@oddmash/juliya';\nimport { juliyaScopeDirective as vJuliyaScope } from '@oddmash/juliya/vue';\nimport raw from './juliya.json';\nconst config = parseConfig(raw);\n</script>\n<template><article v-juliya-scope="config"><p>Text</p></article></template>\n\n<script>\n  import { parseConfig } from '@oddmash/juliya';\n  import { juliyaScope } from '@oddmash/juliya/svelte';\n  import raw from './juliya.json';\n  const config = parseConfig(raw);\n</script>\n<article use:juliyaScope={config}>{@html sanitizedHtml}</article>`],
		diagnostics: ["ts", "import { wrapWithDiagnostics } from '@oddmash/juliya';\nconst { lines, diagnostics } = wrapWithDiagnostics(text, { width, measure });"],
		performance: ["bash", "node test/next-app/scope-benchmark.mjs"],
		core: ["ts", `import { wrap } from '@oddmash/juliya/${locale}';\n\nconst lines = wrap(${JSON.stringify(sample)}, {\n  width: 12,\n  measure: text => [...text].length,\n});`],
		"forced-breaks": ["ts", "import { splitLines } from '@oddmash/juliya';\n\nconst lines = splitLines('A👩‍💻B', [1]);"],
		inline: ["ts", `import { mountJuliya } from '@oddmash/juliya/dom';\n\nconst controller = mountJuliya(element, { inline: true, locale: '${lang}' });`],
		dom: ["ts", `import { mountJuliya } from '@oddmash/juliya/dom';\n\nconst controller = mountJuliya(element, { text: ${JSON.stringify(sample)}, locale: '${lang}' });\ncontroller.destroy();`],
		react: ["tsx", `import { JuliyaProvider, JuliyaText } from '@oddmash/juliya/react';\n\n<JuliyaProvider locale="${lang}">\n  <JuliyaText as="h1">${sample}</JuliyaText>\n</JuliyaProvider>`],
		vue: ["vue", `<script setup>\nimport { juliyaDirective as vJuliya } from '@oddmash/juliya/vue';\nconst text = ${JSON.stringify(sample)};\n</script>\n<template><p v-juliya="{ text, locale: '${lang}' }"></p></template>`],
		svelte: ["svelte", `<script>\nimport { juliya } from '@oddmash/juliya/svelte';\nlet text = ${JSON.stringify(sample)};\n</script>\n<p use:juliya={{ text, locale: '${lang}' }}></p>`],
		ssr: ["tsx", `import { JuliyaSentenceText } from '@oddmash/juliya/react/server';\n\n<JuliyaSentenceText locale="${lang}">${sample}</JuliyaSentenceText>`],
		api: ["ts", "import { wrap, splitLines, segmentSentences } from '@oddmash/juliya';\nimport type { WrapLocale, WrapOptions, WrappedLine } from '@oddmash/juliya';"],
		troubleshooting: ["ts", `const options = { locale: '${lang}', width, measure };`],
	};
	const examples: Partial<Record<typeof slugs[number], Record<string, string>>> = {
		start: { "설치": packageCommands, "1분-만에-적용하기": fence(code.react[0], code.react[1]), "어떤-진입점을-사용하나요": entryTable(locale), "javascript-첫-예제": fence(code.core[0], code.core[1]) },
		configuration: {
			"json으로-설정하기": fence("json", JSON.stringify({ locale: lang, strategy: "balanced", breakLongWords: true, include: ["h1", ".article p"], exclude: ["pre", "code"] }, null, 2)) + "\n\n" + fence(code.configuration[0], code.configuration[1]),
			"typescript로-설정하기": fence("ts", "import { defineConfig } from '@oddmash/juliya';\n\nexport const config = defineConfig({ locale: '" + lang + "', strategy: 'balanced', include: ['h1', 'p'] });"),
			"중첩-설정과-개별-옵션": fence("tsx", "<JuliyaProvider config={config}>\n  <JuliyaProvider locale=\"en\" strategy=\"greedy\">\n    <JuliyaText>" + sample + "</JuliyaText>\n    <JuliyaText locale=\"ja\">文章を自然に読みやすく。</JuliyaText>\n  </JuliyaProvider>\n</JuliyaProvider>"),
		},
		scope: { "css-옵션": fence("css", ".article p {\n  --juliya-strategy: balanced;\n  --juliya-break-long-words: true;\n}\n@media (max-width: 480px) {\n  .article p { --juliya-strategy: greedy; }\n}") },
		"framework-scopes": { "vue-3": fence("vue", code["framework-scopes"][1].split("\n\n<script>")[0]!), "svelte": fence("svelte", "<script>" + code["framework-scopes"][1].split("\n\n<script>")[1]!) },
		diagnostics: { "적용-범위의-옵션-확인": fence("ts", "import { mountJuliyaScope } from '@oddmash/juliya/dom';\nconst scope = mountJuliyaScope(root, { include: ['p'] }, {\n  onDecision: (_, event) => { if (event.status === 'updated') console.debug(event.options); },\n});") },
		performance: { "실행": fence("sh", "pnpm build\npnpm --dir test/next-app install --frozen-lockfile\npnpm --dir test/next-app exec playwright install chromium firefox webkit\nnode test/next-app/scope-benchmark.mjs") },
		core: {
			"wrap": fence(code.core[0], code.core[1]) + "\n\n" + optionTable(locale, ["width", "measure", "measureRange", "locale", "strategy", "breakLongWords", "forcedBreaks"]),
			"폭과-측정-함수의-단위": fence("ts", "import { createCanvasMeasure } from '@oddmash/juliya/dom';\nawait document.fonts.ready;\nconst measure = createCanvasMeasure({ font: '400 24px sans-serif' });"),
			"전략-선택": fence("ts", "const balanced = wrap(text, { width, measure, strategy: 'balanced' });\nconst greedy = wrap(text, { width, measure, strategy: 'greedy' });"),
			"반환값": fence("ts", "const restored = lines.map(line => line.text + line.breakAfter).join('');"),
			"문장-분리": fence("ts", "import { segmentSentences } from '@oddmash/juliya';\nconst segments = segmentSentences(text, '" + lang + "');"),
		},
		"forced-breaks": {
			"원문에-개행이-있는-경우": fence("tsx", "<JuliyaText as=\"h1\">{'First line\\nSecond line'}</JuliyaText>"),
			"forcedbreaks": fence("ts", "const lines = wrap(text, { width, measure, forcedBreaks: [1] });"),
			"ssr-초기-개행": fence(code["forced-breaks"][0], code["forced-breaks"][1]),
			"react에서-동적으로-제어": fence("tsx", "const { ref, lines, setForcedBreaks, clearForcedBreaks } = useJuliya({ text, initialForcedBreaks: [1] });"),
		},
		inline: { "react와-nextjs": fence("tsx", "<JuliyaText as=\"p\"><strong>" + sample + "</strong> <a href=\"/docs/\">Docs</a></JuliyaText>"), "일반-html": fence(code.inline[0], code.inline[1]) },
		dom: {
			"번들러-없는-정적-html": fence("html", "<p id=\"title\">" + sample + "</p>\n<script type=\"module\">\n  import { mountJuliya } from 'https://cdn.jsdelivr.net/npm/@oddmash/juliya@0.5.0/dist/dom/index.js/+esm';\n  const title = document.getElementById('title');\n  mountJuliya(title, { text: title.textContent, locale: '" + lang + "' });\n</script>"),
			"npm과-빌드-도구를-사용하는-경우": fence(code.dom[0], code.dom[1]), "인라인-마크업": fence(code.inline[0], code.inline[1]),
			"옵션": optionTable(locale, ["text", "inline", "locale", "strategy", "breakLongWords", "forcedBreaks"]),
			"업데이트와-해제": fence("ts", "controller.update({ text: " + JSON.stringify(sample) + ", locale: '" + lang + "' });\ncontroller.refresh();\ncontroller.destroy();"),
			"dom을-직접-관리하지-않는-관찰-api": fence("ts", "const controller = observeJuliya(element, { text, locale: '" + lang + "' }, ({ lines, measured }) => render(lines, measured));"),
			"canvas-측정": fence("ts", "import { createCanvasMeasure } from '@oddmash/juliya/dom';\nconst measure = createCanvasMeasure({ font: '400 24px sans-serif' });"),
		},
		react: {
			"juliyatext": fence("tsx", "import { JuliyaText } from '@oddmash/juliya/react';\n<JuliyaText as=\"h1\" locale=\"" + lang + "\">" + sample + "</JuliyaText>") + "\n\n" + optionTable(locale, ["children", "as", "locale", "strategy", "breakLongWords", "forcedBreaks"]),
			"juliyaprovider": fence(code.react[0], code.react[1]),
			"usejuliya-사용법": fence("tsx", "import { Fragment } from 'react';\nimport { useJuliya } from '@oddmash/juliya/react';\n\nconst { ref, lines, locale } = useJuliya({ text, locale: '" + lang + "' });\nreturn <p ref={ref} lang={locale} style={{ whiteSpace: 'pre-wrap' }}>{lines.map((line, index) => <Fragment key={line.start}>{line.text}{line.breakAfter || (index < lines.length - 1 ? <br /> : null)}</Fragment>)}</p>;"),
			"훅-옵션": optionTable(locale, ["hookText", "locale", "strategy", "breakLongWords", "forcedBreaks", "initialForcedBreaks", "onForcedBreaksChange"]),
			"nextjs-app-router": fence(code.ssr[0], code.ssr[1]),
		},
		vue: { "필수-옵션": optionTable(locale, ["text", "inline", "locale", "strategy", "breakLongWords", "forcedBreaks"]), "전역-등록": fence("ts", "import { juliyaDirective } from '@oddmash/juliya/vue';\napp.directive('juliya', juliyaDirective);"), "인라인-마크업": fence("vue", "<p v-juliya=\"{ inline: true }\"><strong>" + sample + "</strong></p>") },
		svelte: { "필수-옵션": optionTable(locale, ["text", "inline", "locale", "strategy", "breakLongWords", "forcedBreaks"]), "인라인-마크업": fence("svelte", "<p use:juliya={{ inline: true }}><strong>" + sample + "</strong></p>") },
		ssr: { "react와-nextjs": fence("tsx", "<JuliyaText as=\"h1\" locale=\"" + lang + "\">" + sample + "</JuliyaText>"), "server-component-전용-api": fence(code.ssr[0], code.ssr[1]) + "\n\n" + optionTable(locale, ["serverChildren", "as", "locale", "forcedBreaks"]), "강제-개행과-초기-화면": fence("ts", "const initialLines = splitLines(text, forcedBreaks);") },
		api: { "dom": fence("ts", "import { createCanvasMeasure, mountJuliya, observeJuliya, mountJuliyaScope } from '@oddmash/juliya/dom';"), "vue와-svelte": fence("ts", "import { juliyaDirective } from '@oddmash/juliya/vue';\nimport { juliya } from '@oddmash/juliya/svelte';") },
	};
	return slugs.map((slug, index) => {
		const [title, description] = descriptions[locale][index]!;
		const [format, snippet] = code[slug];
		const href = `${languagePath(locale)}/docs/${slug === "start" ? "" : slug + "/"}`;
		const markdown = [
			`# ${title}`,
			description,
			...sections[locale][slug].flatMap(([id, heading, body]) => {
				const title = heading.startsWith("#") ? "### " + heading.slice(1) : "## " + heading;
				const example = examples[slug]?.[id] ?? (id === primaryExampleSections[slug] ? fence(format, snippet) : undefined);
				return example ? [title, body, example] : [title, body];
			}),
		].join("\n\n");
		const sectionIds = sections[locale][slug].map(([id]) => id);
		return { slug, title, group: groups[locale][groupIndexes[index]!], href, body: description, markdown, sectionIds, format, snippet };
	});
};
