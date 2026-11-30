import Link from "next/link";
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
  const json = JSON.stringify({ locale: lang, strategy: "balanced", breakLongWords: true, include: ["h1", ".article p"], exclude: ["pre"] }, null, 2);
  const usage = "import config from './juliya.json';\nimport { parseConfig } from '@oddmash/juliya';\nimport { JuliyaProvider } from '@oddmash/juliya/react';\n\n<JuliyaProvider config={parseConfig(config)}>\n  <App />\n</JuliyaProvider>";
  const scopeUsage = "import { mountJuliyaScope } from '@oddmash/juliya/dom';\nimport { parseConfig } from '@oddmash/juliya';\nimport config from './juliya.json';\n\nconst root = document.querySelector<HTMLElement>(\'.article\');\nconst scope = root ? mountJuliyaScope(root, parseConfig(config)) : undefined;\n// On teardown: scope?.destroy();";
  return <section id="configuration" className="landing-install landing-config" aria-labelledby="configuration-title">
    <div className="section-copy">
      <p className="section-label">juliya.json</p>
      <h3 id="configuration-title">{text.title}</h3>
      <JuliyaText as="p" locale={lang}>{text.description}</JuliyaText>
      <Link className="text-link" href={languagePath(locale) + "/docs/configuration/"}>{text.guide}</Link>
    </div>
    <div className="code-window om-code-block">
      <div className="om-code-block-header"><code>juliya.json</code><CopyButton value={json} icon /></div>
      <div className="code-body"><pre className="om-code-block-content"><code>{json}</code></pre></div>
      <div className="om-code-block-header"><code>app.tsx</code><CopyButton value={usage} icon /></div>
      <div className="code-body"><pre className="om-code-block-content"><code>{usage}</code></pre></div>
      <div className="om-code-block-header"><code>scope.ts</code><CopyButton value={scopeUsage} icon /></div>
      <div className="code-body"><pre className="om-code-block-content"><code>{scopeUsage}</code></pre></div>
    </div>
  </section>;
};
