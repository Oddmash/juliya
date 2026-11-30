"use client";

import Link from "next/link";
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@oddmash/ui/tabs";
import { CopyButton } from "./copy-button";
import { specimenText } from "../lib/specimen";
import { standaloneExample } from "../lib/standalone-example.mjs";
import { landingCopy, languagePath, engineLocale } from "../lib/locales";
import type { SiteLocale } from "../lib/locales";

const localeLabels = {
	ko: { tabs: "환경별 예제", html: "npm 설치 없이 index.html로 저장해 열기", core: "픽셀 단위로 측정하고 줄 데이터 받기" },
	en: { tabs: "Framework examples", html: "Save as index.html without npm", core: "Measure pixels and return line data" },
	ja: { tabs: "フレームワーク別の例", html: "npm なしで index.html として保存", core: "ピクセルで測定し行データを取得" },
	zh: { tabs: "框架示例", html: "无需 npm，保存为 index.html", core: "按像素测量并返回行数据" },
};

const examples = [
	{
		tab: "React",
		label: "React / Next.js",
		doc: "react",
		code: `import { JuliyaProvider, JuliyaText } from '@oddmash/juliya/react';\n\n<JuliyaProvider locale="ko">\n  <JuliyaText as="h1">\n    ${specimenText}\n  </JuliyaText>\n</JuliyaProvider>`,
	},
	{
		tab: "Vue",
		label: "Vue 3",
		doc: "vue",
		code: `<script setup>\nimport { juliyaDirective as vJuliya } from '@oddmash/juliya/vue';\nconst text = ${JSON.stringify(specimenText)};\n</script>\n\n<template>\n  <p v-juliya="{ text }"></p>\n</template>`,
	},
	{
		tab: "Svelte",
		label: "Svelte 5",
		doc: "svelte",
		code: `<script>\n  import { juliya } from '@oddmash/juliya/svelte';\n  let text = $state(${JSON.stringify(specimenText)});\n</script>\n\n<p use:juliya={{ text }}></p>`,
	},
	{
		tab: "HTML",
		label: localeLabels.ko.html,
		doc: "dom",
		code: standaloneExample("ko"),
	},
	{
		tab: "Core",
		label: localeLabels.ko.core,
		doc: "core",
		code: `import { wrap } from '@oddmash/juliya';\nimport { createCanvasMeasure } from '@oddmash/juliya/dom';\n\nawait document.fonts.ready;\nconst measure = createCanvasMeasure({ font: '400 24px sans-serif' });\nconst lines = wrap(${JSON.stringify(specimenText)}, {\n  width: 280,\n  measure,\n});\n\nconsole.log(lines.map(line => line.text));`,
	},
];

export const FrameworkExamples = ({ locale = "ko" }: { locale?: SiteLocale }) => {
	const [active, setActive] = useState("React");
	const samples = { ko: specimenText, en: "Make every line easier to read.", ja: "文章をもっと読みやすく。", zh: "让每一行更容易阅读。" };
	const localized = locale === "ko" ? examples : examples.map(example => ({
		...example,
		label: example.tab === "HTML" ? localeLabels[locale].html : example.tab === "Core" ? localeLabels[locale].core : example.label,
		code: example.tab === "HTML"
			? standaloneExample(locale)
			: example.code.replaceAll(specimenText, samples[locale]).replace('<JuliyaProvider locale="ko">', `<JuliyaProvider locale="${engineLocale(locale)}">`).replace("{ text }", `{ text, locale: '${engineLocale(locale)}' }`).replace("{{ text }}", `{{ text, locale: '${engineLocale(locale)}' }}`).replace("  width: 280,", `  locale: '${engineLocale(locale)}',\n  width: 280,`),
	}));
	const selected = localized.find(example => example.tab === active) ?? localized[0];
	return (
		<Tabs value={active} onValueChange={setActive} className="code-window om-code-block">
			<div className="code-toolbar om-code-block-header">
			<TabsList className="code-tabs" aria-label={localeLabels[locale].tabs}>
				{examples.map(({ tab }) => <TabsTrigger key={tab} value={tab}>{tab}</TabsTrigger>)}
			</TabsList>
			<CopyButton key={selected.tab} className="copy-code" value={selected.code} icon />
			</div>
			{localized.map((example) => <TabsContent key={example.tab} value={example.tab} className="framework-panel">
				<div className="code-body"><pre className="om-code-block-content"><code>{example.code}</code></pre></div>
				<div className="code-foot"><span>{example.label}</span><Link href={`${languagePath(locale)}/docs/${example.doc}/`}>{locale === "ko" ? "사용 문서" : landingCopy[locale].docs}</Link></div>
			</TabsContent>)}
		</Tabs>
	);
};
