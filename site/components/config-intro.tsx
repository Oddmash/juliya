"use client";

import Link from "next/link";
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@oddmash/ui/tabs";
import { JuliyaText } from "@oddmash/juliya/react";
import { CopyButton } from "./copy-button";
import { engineLocale, languagePath } from "../lib/locales";
import type { SiteLocale } from "../lib/locales";

const copy = {
  ko: { title: "프로젝트마다 한 번 설정하세요.", description: "JSON에 언어와 줄바꿈 전략을 선언하고 Provider에 전달하세요. 기존 컴포넌트의 개별 설정은 그대로 우선합니다.", guide: "프로젝트 설정 가이드" },
  en: { title: "Configure once per project.", description: "Declare language and wrapping defaults in JSON, then pass them to your provider. Explicit component options still take precedence.", guide: "Project configuration guide" },
  ja: { title: "プロジェクトごとに一度設定。", description: "JSONで言語と改行の既定値を宣言し、Providerに渡します。コンポーネントの個別設定が優先されます。", guide: "プロジェクト設定ガイド" },
  zh: { title: "每个项目只需配置一次。", description: "在 JSON 中声明语言和换行默认值，再传给 Provider。组件的显式选项仍然优先。", guide: "项目配置指南" },
};

export const ConfigIntro = ({ locale }: { locale: SiteLocale }) => {
  const lang = engineLocale(locale);
  const text = copy[locale];
  const [active, setActive] = useState("juliya.json");
  const json = JSON.stringify({ locale: lang, strategy: "balanced", breakLongWords: true, include: ["h1", ".article p"], exclude: ["pre"] }, null, 2);
  const usage = "import config from './juliya.json';\nimport { parseConfig } from '@oddmash/juliya';\nimport { JuliyaProvider } from '@oddmash/juliya/react';\n\n<JuliyaProvider config={parseConfig(config)}>\n  <App />\n</JuliyaProvider>";
  const scopeUsage = "import { mountJuliyaScope } from '@oddmash/juliya/dom';\nimport { parseConfig } from '@oddmash/juliya';\nimport config from './juliya.json';\n\nconst root = document.querySelector<HTMLElement>(\'.article\');\nconst scope = root ? mountJuliyaScope(root, parseConfig(config)) : undefined;\n// On teardown: scope?.destroy();";
  const examples = [
    { file: "juliya.json", code: json },
    { file: "app.tsx", code: usage },
    { file: "scope.ts", code: scopeUsage },
  ];
  const selected = examples.find(example => example.file === active) ?? examples[0];
  const tabLabel = { ko: "설정 예제", en: "Configuration examples", ja: "設定例", zh: "配置示例" }[locale];
  return <section id="configuration" className="landing-install landing-config" aria-labelledby="configuration-title">
    <div className="section-copy">
      <p className="section-label">juliya.json</p>
      <h3 id="configuration-title">{text.title}</h3>
      <JuliyaText as="p" locale={lang}>{text.description}</JuliyaText>
      <Link className="text-link" href={languagePath(locale) + "/docs/configuration/"}>{text.guide}</Link>
    </div>
    <Tabs value={active} onValueChange={setActive} className="code-window om-code-block">
      <div className="code-toolbar om-code-block-header">
        <TabsList className="code-tabs" aria-label={tabLabel}>
          {examples.map(({ file }) => <TabsTrigger key={file} value={file}>{file}</TabsTrigger>)}
        </TabsList>
        <CopyButton key={selected.file} className="copy-code" value={selected.code} icon />
      </div>
      {examples.map(({ file, code }) => <TabsContent key={file} value={file} forceMount hidden={active !== file} className="framework-panel">
        <div className="code-body"><pre className="om-code-block-content"><code>{code}</code></pre></div>
      </TabsContent>)}
    </Tabs>
  </section>;
};
