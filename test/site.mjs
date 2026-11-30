import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { rewriteGuideLinks } from "../site/lib/published-guide-links.mjs";
import { renderMarkdown } from "../site/lib/markdown.mjs";
import { standaloneExample, standaloneVersion } from "../site/lib/standalone-example.mjs";

const output = new URL("../site/out/", import.meta.url);
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const read = (path) => readFileSync(new URL(path, output), "utf8");

test("Next export includes actual native and Juliya examples and synchronized code", () => {
	const html = read("index.html");
	assert.match(html, /id="native-preview"/);
	assert.match(html, /id="kowrap-preview"/);
	assert.doesNotMatch(html, /id="inline-preview"/);
	assert.match(html, /class="integration-links"/);
	assert.ok(html.includes(`${basePath}/docs/inline/`));
	assert.match(html, /<section id="editor"/);
	assert.match(html, /id="demo-width"/);
	assert.match(html, /id="demo-text"/);
	assert.doesNotMatch(html, /Oddmash에서 만든 한국어 줄바꿈 라이브러리/);
	assert.match(html, /--paper:#09090b/);
	assert.match(html, /--ink:#fafafa/);
	assert.match(html, /내 문장으로 확인하기/);
	assert.match(html, /data-om-theme="dark"/);
	assert.match(html, /aria-keyshortcuts="Meta\+K Control\+K"/);
	assert.match(html, /id="hero-title"[^>]*>줄이야/);
	assert.doesNotMatch(html, /한국어를 위한 오픈소스 줄바꿈 엔진/);
	assert.match(html, /기본 CSS/);
	assert.match(html, /Juliya/);
	assert.ok(html.includes(`${basePath}/_next/`));
	assert.ok(html.includes(`${basePath}/docs/`));
	assert.ok(html.includes(`https://github.com/Oddmash/${basePath.split("/").filter(Boolean).at(-1) ?? "juliya"}`));
	assert.ok(html.includes("@oddmash/juliya/react"));
	assert.ok(html.includes("JuliyaProvider"));
	assert.ok(html.includes("JuliyaText"));
	assert.ok(existsSync(new URL(".nojekyll", output)));
});

test("initial HTML declares the page language without client JavaScript", () => {
	const locales = [
		["", "ko", "본문 바로가기"],
		["en/", "en", "Skip to main content"],
		["ja/", "ja", "本文へ移動"],
		["zh/", "zh-Hans", "跳到主要内容"],
	];
	for (const [prefix, lang, skipLabel] of locales) {
		for (const route of ["index.html", "docs/index.html", "docs/core/index.html"]) {
			const path = prefix + route;
			const html = read(path);
			assert.equal(html.match(/<html\b[^>]*\blang="([^"]+)"/)?.[1], lang, path);
			assert.ok(html.includes(`href="#main">${skipLabel}</a>`), path);
		}
	}
});

test("the exported 404 retains a Korean document and home link", () => {
	const html = read("404.html");
	assert.match(html, /<html\b[^>]*\blang="ko"/);
	assert.match(html, /<h1>페이지를 찾을 수 없습니다<\/h1>/);
	assert.ok(html.includes(`href="${basePath}/">홈으로 돌아가세요.`));
});

test("translated landing and reference routes are exported", () => {
	for (const language of ["en", "ja", "zh"]) {
		assert.match(read(`${language}/index.html`), /Juliya/);
		const start = read(`${language}/docs/index.html`);
		assert.ok(start.includes("pnpm add @oddmash/juliya"));
		assert.ok(start.includes(`${basePath}/${language}/docs/`));
		assert.ok(start.includes(`${basePath}/${language}/docs/core/`));
		assert.match(start, /aria-current="page"/);
		assert.ok(read(`${language}/docs/core/index.html`).includes(`@oddmash/juliya/${language}`));
		for (const slug of ["forced-breaks", "inline", "dom", "react", "vue", "svelte", "ssr", "api", "troubleshooting"]) {
			assert.ok(existsSync(new URL(`${language}/docs/${slug}/index.html`, output)));
		}
	}
});

test("exported playground uses labeled shared Oddmash sliders", () => {
	for (const route of ["index.html", "en/index.html", "ja/index.html", "zh/index.html"]) {
		const html = read(route);
		for (const id of ["demo-width", "font-size"]) {
			const input = html.match(new RegExp(`<input[^>]*id="${id}"[^>]*>`))?.[0];
			assert.ok(input, `${route} contains ${id}`);
			assert.match(input, /\bclass="[^\"]*\bom-slider\b/);
			assert.match(input, /\btype="range"/);
			assert.match(html, new RegExp(`<label[^>]*for="${id}"`));
		}
	}
});

test("localized READMEs point to the matching exported documentation and editor", () => {
	const readmes = [
		["en", "../README.md"],
		["", "../docs/readme/ko.md"],
		["ja", "../docs/readme/ja.md"],
		["zh", "../docs/readme/zh.md"],
	];
	for (const [language, path] of readmes) {
		const source = readFileSync(new URL(path, import.meta.url), "utf8");
		const prefix = language ? `${language}/` : "";
		assert.ok(source.includes(`https://oddmash.github.io/juliya/${prefix}docs/`));
		assert.ok(source.includes(`https://oddmash.github.io/juliya/${prefix}#editor`));
		assert.ok(!source.includes("@oddmash/kowrap"));
		assert.ok(source.includes("@oddmash/juliya"));
		for (const locale of ["ko", "ja", "zh"]) {
			assert.ok(source.includes(`https://github.com/Oddmash/juliya/blob/main/docs/readme/${locale}.md`));
		}
		assert.match(read(`${prefix}index.html`), /id="editor"/);
		assert.ok(existsSync(new URL(`${prefix}docs/index.html`, output)));
	}
});

test("all README browser examples match their locale and published standalone template", () => {
  const readmes = { en: "../README.md", ko: "../docs/readme/ko.md", ja: "../docs/readme/ja.md", zh: "../docs/readme/zh.md" };
  for (const [locale, path] of Object.entries(readmes)) {
    const source = readFileSync(new URL(path, import.meta.url), "utf8");
    const lang = locale === "zh" ? "zh-Hans" : locale;
    const html = source.match(/^```html\r?\n([\s\S]+?)^```$/m)?.[1].trim();
    assert.equal(html, standaloneExample(locale));
    assert.ok(html.includes('<html lang="' + lang + '">'));
    assert.ok(html.includes("locale: '" + lang + "'"));
    assert.ok(html.includes("@oddmash/juliya@" + standaloneVersion + "/"));
    assert.ok(source.includes("import { wrap } from '@oddmash/juliya/" + locale + "'"));
    assert.ok(source.includes('<JuliyaText as="h1" locale="' + lang + '">'));
  }
  const koreanGuide = readFileSync(new URL("../docs/guide/dom.md", import.meta.url), "utf8");
  assert.equal(koreanGuide.match(/^```html\r?\n([\s\S]+?)^```$/m)?.[1].trim(), standaloneExample("ko"));
});

test("all Markdown guides are prerendered and have base-path-safe navigation", () => {
	for (const slug of [
		"core",
		"forced-breaks",
		"inline",
		"dom",
		"react",
		"vue",
		"svelte",
		"ssr",
		"api",
		"troubleshooting",
	]) {
		const html = read(`docs/${slug}/index.html`);
		assert.ok(html.includes("doc-content"));
		assert.ok(html.includes(`${basePath}/docs/`));
		assert.ok(html.includes("문서 검색"));
	}
	const start = read("docs/index.html");
	assert.ok(start.includes(`${basePath}/docs/core/`));
	assert.ok(start.includes("npm install @oddmash/juliya"));
	assert.match(start, /aria-label="패키지 매니저"/);
	assert.match(start, /data-copy-target="code-1-npm"/);
	assert.match(start, /id="code-1-pnpm-panel"[^>]*hidden/);
	assert.match(start, /id="code-1-yarn-panel"[^>]*hidden/);
});

test("Markdown escapes raw HTML and disallowed URLs and generates headings and code", () => {
	const result = renderMarkdown(
		"# 시작\n\n## 사용법\n\n<script>alert(1)</script> [코어](core.md) [bad](javascript://alert)\n\n```ts\nconst value = '<tag>';\n```",
		"/juliya",
	);
	assert.equal(result.title, "시작");
	assert.deepEqual(result.headings, [
		{ level: 2, text: "사용법", id: "사용법" },
	]);
	assert.match(result.html, /&lt;script&gt;/);
	assert.match(result.html, /href="\/juliya\/docs\/core\/"/);
	assert.doesNotMatch(result.html, /href="javascript:/);
	assert.match(result.html, /&lt;tag&gt;/);
	assert.match(result.html, /data-copy-target="code-1"/);
	assert.match(result.html, /class="syntax-keyword">const<\/span>/);
	assert.match(result.html, /class="syntax-string">&#39;&lt;tag&gt;&#39;<\/span>/);
});


test("shared site controls preserve prerendered native documentation and language links", () => {
	const html = read("index.html");
	assert.match(html, /om-site-header/);
	assert.match(html, /om-site-footer/);
	assert.match(html, /om-site-nav/);
	assert.match(html, /om-clipboard-button/);
	assert.match(html, /om-toast-viewport/);
	assert.match(html, /om-platform-link/);
	assert.match(html, /om-kbd/);
	assert.match(html, /om-locale-fallback/);
	assert.ok(html.includes(`href="${basePath}/en/"`));
	assert.match(html, new RegExp(`<a[^>]*class="[^"]*om-button[^"]*button-primary[^"]*"[^>]*href="${basePath}/docs/"|<a[^>]*href="${basePath}/docs/"[^>]*class="[^"]*om-button[^"]*button-primary[^"]*"`));
	const docs = read("docs/index.html");
	assert.match(docs, /om-docs-navigation/);
	assert.match(docs, /om-table-of-contents/);
	assert.match(docs, /om-prose/);
	assert.match(docs, /om-code-block-content/);
	assert.ok(docs.includes(`href="${basePath}/docs/core/"`));
});

test("localized brand links are prerendered on landing and documentation pages", () => {
	for (const [language, label, name] of [["", "줄이야 홈", "줄이야"], ["en", "Juliya home", "Juliya"], ["ja", "Juliya ホーム", "Juliya"], ["zh", "Juliya 首页", "Juliya"]]) {
		const prefix = language ? `${language}/` : "";
		const href = `${basePath}/${prefix}`;
		for (const path of [`${prefix}index.html`, `${prefix}docs/index.html`]) {
			const html = read(path);
			const links = [...html.matchAll(/<a\b[^>]*class="brand"[^>]*>[\s\S]*?<\/a>/g)].map(match => match[0]);
			assert.equal(links.length, 2);
			for (const link of links) {
				assert.ok(link.includes(`href="${href}"`));
				assert.ok(link.includes(`aria-label="${label}"`));
				assert.ok(link.includes(`class="brand-name">${name}</span>`));
			}
		}
	}
});


test("sitemap lists every public localized route and only exported pages", () => {
	const xml = read("sitemap.xml");
	const origin = "https://oddmash.github.io/juliya/";
	const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
	const expected = ["comparison/"];
	for (const prefix of ["", "en/", "ja/", "zh/"]) {
		expected.push(prefix, prefix + "docs/", prefix + "corpus/");
		for (const slug of ["configuration", "scope", "react-scope", "framework-scopes", "diagnostics", "performance", "core", "forced-breaks", "inline", "dom", "react", "vue", "svelte", "ssr", "api", "troubleshooting"]) {
			expected.push(prefix + "docs/" + slug + "/");
		}
	}
	assert.deepEqual(urls.sort(), expected.map(route => origin + route).sort());
	for (const route of expected) assert.ok(existsSync(new URL(route + "index.html", output)), route);
});

test("localized literature showcase and corpus routes preserve source fixtures", () => {
	const fixtures = JSON.parse(readFileSync(new URL("./corpus/fixtures.json", import.meta.url), "utf8"));
	for (const prefix of ["", "en/", "ja/", "zh/"]) {
		const landing = read(prefix + "index.html");
		assert.match(landing, /id="corpus-showcase"/);
		assert.match(landing, /id="corpus-width"/);
		assert.match(landing, /id="corpus-native"/);
		assert.match(landing, /id="corpus-juliya"/);
		assert.ok(landing.includes(basePath + "/" + prefix + "corpus/"));
		const corpus = read(prefix + "corpus/index.html");
		for (const fixture of fixtures) {
			const articleStart = corpus.indexOf('id="' + fixture.id + '"');
			assert.ok(articleStart >= 0, fixture.id);
			const article = corpus.slice(articleStart, corpus.indexOf("</article>", articleStart));
			const excerpt = article.match(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/)?.[1];
			assert.ok(excerpt, fixture.id);
			const decoded = excerpt.replace(/<[^>]*>/g, "").replace(/&(amp|lt|gt|quot|#x27|#39);/g, (_, entity) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#x27": "'", "#39": "'" })[entity]);
			assert.equal(decoded, fixture.text, fixture.id);
			if (fixture.source) assert.ok(corpus.includes(fixture.source.replaceAll("&", "&amp;")), fixture.id);
		}
		assert.ok(corpus.includes("https://creativecommons.org/licenses/by-sa/4.0/"));
	}
});

test("localized landing introduces project configuration and links to exported guides", () => {
  for (const prefix of ["", "en/", "ja/", "zh/"]) {
    const landing = read(prefix + "index.html");
    assert.match(landing, /id="configuration"/);
    assert.ok(landing.includes("juliya.json"));
    assert.ok(landing.includes("document.querySelector") && landing.includes("mountJuliyaScope"));
    assert.ok(landing.includes(basePath + "/" + prefix + "docs/configuration/"));
    const guide = read(prefix + "docs/configuration/index.html");
    assert.ok(guide.includes("parseConfig") && guide.includes("JuliyaProvider"));
  }
});

test("translated framework scope guides include actual directive and action bindings", () => {
  for (const prefix of ["en/", "ja/", "zh/"]) {
    const guide = read(prefix + "docs/framework-scopes/index.html");
    assert.ok(guide.includes("v-juliya-scope") && guide.includes("use:juliyaScope") && guide.includes("parseConfig"));
  }
});

test("agent-readable index points to exported public localized guides", () => {
  const index = read("llms.txt");
  assert.match(index, /^# Juliya/);
  const links = [...index.matchAll(/\]\(https:\/\/oddmash\.github\.io\/juliya\/([^)]*)\)/g)].map(match => match[1]);
  assert.ok(links.includes("docs/configuration/"));
  for (const prefix of ["en/", "ja/", "zh/"]) assert.ok(links.includes(prefix + "docs/scope/"));
  assert.ok(links.includes("llms-full.txt"));
  for (const link of links) assert.ok(existsSync(new URL(link.endsWith(".txt") ? link : link + "index.html", output)), link);
  const full = read("llms-full.txt");
  for (const locale of ["ko", "en", "ja", "zh"]) assert.ok(full.includes(`# Juliya (${locale})`));
  const configuration = readFileSync(new URL("../docs/guide/configuration.md", import.meta.url), "utf8").trim();
  assert.ok(full.includes(configuration));
  assert.ok(full.includes("juliyaScopeDirective") && full.includes("use:juliyaScope"));
  assert.ok(full.includes("https://oddmash.github.io/juliya/docs/dom/"));
  for (const prefix of ["", "en/", "ja/", "zh/"]) assert.ok(full.includes(`https://oddmash.github.io/juliya/${prefix}docs/core/`));
  const prose = full.replace(/^\s*```[\s\S]*?^\s*```\s*$/gm, "");
  assert.doesNotMatch(prose, /\]\((?:\.\/)?[a-z0-9-]+\.md(?:#[^)]*)?\)/);
});


test("every landing follows the same product-to-integration flow and grouped navigation", () => {
	for (const prefix of ["", "en/", "ja/", "zh/"]) {
		const html = read(prefix + "index.html");
		const ids = ["hero-title", "editor", "integration-title", "install", "configuration", "corpus-showcase"];
		const offsets = ids.map(id => html.indexOf(`id="${id}"`));
		assert.ok(offsets.every((offset, index) => offset >= 0 && (index === 0 || offset > offsets[index - 1])), prefix || "ko");
		assert.ok(html.includes('class="nav-primary"') && html.includes('class="nav-search"') && html.includes('class="nav-actions"'));
		assert.ok(html.includes(`href="${basePath}/${prefix}docs/inline/"`) && html.includes(`href="${basePath}/${prefix}docs/dom/"`) && html.includes(`href="${basePath}/${prefix}docs/ssr/"`));
	}
});

test("localized documentation shares section anchors, navigation and content structure", () => {
	const slugs = ["", "configuration/", "scope/", "react-scope/", "framework-scopes/", "diagnostics/", "performance/", "core/", "forced-breaks/", "inline/", "dom/", "react/", "vue/", "svelte/", "ssr/", "api/", "troubleshooting/"];
	const content = html => html.slice(html.indexOf('id="doc-content"'), html.indexOf('class="docs-bottom"'));
	const sections = html => [...content(html).matchAll(/<h([23]) id="([^"]+)"/g)].map(([, level, id]) => [level, id]);
	for (const slug of slugs) {
		const reference = read("docs/" + slug + "index.html");
		const expected = sections(reference);
		for (const prefix of ["", "en/", "ja/", "zh/"]) {
			const path = prefix + "docs/" + slug + "index.html";
			const html = read(path);
			assert.ok(html.includes('id="doc-content"'), path);
			assert.match(html, /om-docs-navigation/);
			if (expected.length || prefix) assert.match(html, /om-table-of-contents/);
			assert.match(html, /class="docs-bottom"/);
			assert.match(html, /class="docs-breadcrumb"/);
			assert.doesNotMatch(content(html), /@oddmash\/kowrap|Kowrap 0\.4\.0/i);
			if (slug === "api/") assert.match(content(html), /useKowrap/);
			else assert.doesNotMatch(content(html), /\buseKowrap\b/);
			if (expected.length) assert.deepEqual(sections(html), expected, path);
			if (!slug) {
				assert.match(content(html), /data-package-tabs/);
				assert.doesNotMatch(content(html), /https:\/\/oddmash\.github\.io\/juliya\/(?:en|ja|zh)\/docs\//);
				assert.ok(content(html).includes(basePath + "/" + prefix + "docs/core/"));
			}
		}
	}
	const full = read("llms-full.txt");
	for (const heading of ["## Installation", "## インストール", "## 安装"]) assert.ok(full.includes(heading));
});

test("header documentation link declares the current page only at the localized index", () => {
	for (const prefix of ["", "en/", "ja/", "zh/"]) {
		const current = (route) => read(prefix + route).match(/<a\b[^>]*class="nav-docs-link"[^>]*>/)?.[0];
		assert.match(current("docs/index.html") ?? "", /aria-current="page"/);
		for (const route of ["index.html", "docs/inline/index.html"]) {
			const link = current(route);
			assert.ok(link, prefix + route);
			assert.doesNotMatch(link, /aria-current="page"/);
		}
	}
});

test("explicit section IDs remain attached to their topic when headings move and preserve former fragments", () => {
	const aliases = { alpha: ["old-alpha"] };
	const first = renderMarkdown("# Guide\n\n## Alpha\n\n## Beta", "", "en", ["alpha", "beta"], aliases);
	const reordered = renderMarkdown("# Guide\n\n## Beta\n\n## Alpha", "", "en", ["beta", "alpha"], aliases);
	for (const result of [first, reordered]) {
		assert.match(result.html, /<h2 id="alpha" tabindex="-1"><span id="old-alpha" aria-hidden="true"><\/span>Alpha<\/h2>/);
		assert.match(result.html, /<h2 id="beta" tabindex="-1">Beta<\/h2>/);
	}
	for (const prefix of ["", "en/", "ja/", "zh/"]) {
		const start = read(prefix + "docs/index.html");
		const react = read(prefix + "docs/react/index.html");
		assert.match(start, /<h2 id="어떤-진입점을-사용하나요"[^>]*><span id="패키지-이름-전환"/);
		assert.match(react, /<h2 id="juliyatext"[^>]*><span id="기존-api에서-이전하기"[^>]*><\/span><span id="wraptext"/);
		assert.match(react, /<h2 id="usejuliya-사용법"[^>]*><span id="usekowrap-사용법"/);
	}
});

test("agent-readable export rewrites prose links but preserves inline and fenced examples", () => {
  const source = [
    "[Core](core.md#wrap)",
    "Literal: `[Core](core.md#wrap)`",
    "Multiple: ``[Core](core.md) `code` ``",
    "Multi-line: `[Core](core.md)",
    "literal`",
    "[`Provider`](react.md#juliyaprovider)",
    "```md",
    "[Core](core.md)",
    "```",
    "~~~md",
    "[DOM](dom.md)",
    "~~~",
    "",
    "Paragraph with a lone `",
    "",
    "[Core](core.md)",
    "",
    "Another lone `",
    "",
    "10. Nested code",
    "",
    "    ```md",
    "    [Core](core.md)",
    "    ```",
    "",
    "[DOM](dom.md)",
  ].join("\n");
  const result = rewriteGuideLinks(source, (slug, hash) => "https://oddmash.github.io/juliya/en/docs/" + slug + "/" + hash);
  assert.ok(result.includes("[Core](https://oddmash.github.io/juliya/en/docs/core/#wrap)"));
  assert.ok(result.includes("Literal: `[Core](core.md#wrap)`"));
  assert.ok(result.includes("Multiple: ``[Core](core.md) `code` ``"));
  assert.ok(result.includes("Multi-line: `[Core](core.md)\nliteral`"));
  assert.ok(result.includes("[`Provider`](https://oddmash.github.io/juliya/en/docs/react/#juliyaprovider)"));
  assert.ok(result.includes("```md\n[Core](core.md)\n```"));
  assert.ok(result.includes("~~~md\n[DOM](dom.md)\n~~~"));
  assert.ok(result.includes("Paragraph with a lone `\n\n[Core](https://oddmash.github.io/juliya/en/docs/core/)\n\nAnother lone `"));
  assert.ok(result.includes("    ```md\n    [Core](core.md)\n    ```"));
  assert.ok(result.endsWith("[DOM](https://oddmash.github.io/juliya/en/docs/dom/)"));
});

test("published guide links preserve indented code and rewrite heading and list prose", () => {
  const source = [
    "# [Core](core.md)",
    "- [DOM](dom.md)",
    "",
    "    [DOM](dom.md)",
    "",
    "        [API](api.md)",
    "",
    "[Core](core.md)",
    "",
    "    [API](api.md)",
    "    ```md",
    "    [Core](core.md)",
    "",
    "[DOM](dom.md)",
  ].join("\n");
  const result = rewriteGuideLinks(source, (slug, hash) => "https://example.org/" + slug + "/" + hash);
  assert.equal(result, [
    "# [Core](https://example.org/core/)",
    "- [DOM](https://example.org/dom/)",
    "",
    "    [DOM](https://example.org/dom/)",
    "",
    "        [API](api.md)",
    "",
    "[Core](https://example.org/core/)",
    "",
    "    [API](api.md)",
    "    ```md",
    "    [Core](core.md)",
    "",
    "[DOM](https://example.org/dom/)",
  ].join("\n"));
});

test("escaped backticks do not hide published prose links", () => {
  const source = [
    "\\` [API](api.md) \\`",
    "",
    "`[API](api.md)`",
    "",
    "\\``[Core](core.md)`",
    "",
    "\\\\`[DOM](dom.md)`",
  ].join("\n");
  assert.equal(rewriteGuideLinks(source, slug => "https://example.org/" + slug + "/"), source.replace("[API](api.md)", "[API](https://example.org/api/)"));
});

test("published guide links preserve code starting on a list marker", () => {
  const source = "-     [API](api.md)\n\n      [Core](core.md)\n\n  [DOM](dom.md)";
  assert.equal(rewriteGuideLinks(source, slug => "https://example.org/" + slug + "/"), source.replace("[DOM](dom.md)", "[DOM](https://example.org/dom/)"));
});
