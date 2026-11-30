import Link from "next/link";
import { ButtonLink } from "@oddmash/ui/button";
import { JuliyaText } from "@oddmash/juliya/react";
import { LandingSpecimen } from "./landing-specimen";
import { FrameworkExamples } from "./framework-examples";
import { Playground } from "./playground";
import { CopyButton } from "./copy-button";
import { SiteButtonLink } from "./site-navigation";
import { engineLocale, landingCopy, languagePath } from "../lib/locales";
import type { SiteLocale } from "../lib/locales";
import { ConfigIntro } from "./config-intro";
import { CorpusShowcase } from "./corpus-showcase";
import { representativeFixtures } from "../lib/corpus";
import "../app/landing.css";

const playgroundScrollLabel = { ko: "체험 영역으로 이동", en: "Scroll to playground", ja: "体験エリアに移動", zh: "跳到体验区域" } as const;

const integrationCopy = {
	ko: { title: "기존 코드에 연결하기", description: "프레임워크에 맞는 방법으로 시작하고, 프로젝트 전체에는 공유 설정을 적용하세요.", guide: "적용할 때 참고할 가이드" },
	en: { title: "Integrate into your project", description: "Start with the API for your framework, then share defaults across the project.", guide: "Guides for your integration" },
	ja: { title: "既存のプロジェクトに導入する", description: "フレームワークに合うAPIから始め、プロジェクト全体で設定を共有できます。", guide: "導入時の参考ガイド" },
	zh: { title: "集成到现有项目", description: "先选择适合框架的 API，再为整个项目共享默认配置。", guide: "集成参考指南" },
} as const;

export const TranslatedLanding = ({ locale, displayClass }: { locale: SiteLocale; displayClass?: string }) => {
	const copy = landingCopy[locale];
	const integration = integrationCopy[locale];
	const lang = engineLocale(locale);
	const docs = `${languagePath(locale)}/docs/`;
	const command = "pnpm add @oddmash/juliya";
	return (
		<main id="main" lang={lang} className={`container landing${displayClass ? " " + displayClass : ""}`}>
			<header className="landing-intro">
				<div className="hero-copy">
					<h1 id="hero-title">{copy.title}{locale === "ko" && <span className="sr-only"> 다국어 줄바꿈 라이브러리</span>}</h1>
					<p className="hero-description">{copy.description}</p>
					<div className="hero-actions">
						<SiteButtonLink className="button button-primary" href={docs}>{copy.start}</SiteButtonLink>
						<ButtonLink className="button hero-secondary" variant="secondary" href="#editor">{copy.try}</ButtonLink>
					</div>
				</div>
				<LandingSpecimen key={locale} initialLocale={locale} />
				<a className="hero-scroll" href="#editor" aria-label={playgroundScrollLabel[locale]}><span aria-hidden="true" /></a>
			</header>

			<section id="editor" className="landing-editor" aria-labelledby="playground-title" tabIndex={-1}>
				<div className="landing-section-heading">
					<h2 id="playground-title">{copy.editor}</h2>
					<JuliyaText as="p" locale={lang}>{copy.editorDescription}</JuliyaText>
				</div>
				<Playground key={locale} initialLocale={lang} />
			</section>

			<section className="landing-integration" aria-labelledby="integration-title">
				<div className="landing-section-heading">
					<h2 id="integration-title">{integration.title}</h2>
					<JuliyaText as="p" locale={lang}>{integration.description}</JuliyaText>
				</div>
				<section id="install" className="landing-install" aria-labelledby="install-title">
					<div className="section-copy">
						<h3 id="install-title">{copy.install}</h3>
						<JuliyaText as="p" locale={lang}>{copy.installDescription}</JuliyaText>
						<div className="install-command"><span className="command-prefix" aria-hidden="true">$</span><code>{command}</code><CopyButton value={command} className="icon-button" icon /></div>
					</div>
					<FrameworkExamples key={locale} locale={locale} />
				</section>
				<ConfigIntro locale={locale} />
				<div className="integration-reference">
					<h3>{integration.guide}</h3>
					<ul className="integration-links">
						<li><Link href={docs + "inline/"}>{copy.markup}</Link><JuliyaText as="p" locale={lang}>{copy.markupDescription}</JuliyaText></li>
						<li><Link href={docs + "dom/"}>{copy.responsive}</Link><JuliyaText as="p" locale={lang}>{copy.responsiveDescription}</JuliyaText></li>
						<li><Link href={docs + "ssr/"}>{copy.ssr}</Link><JuliyaText as="p" locale={lang}>{copy.ssrDescription}</JuliyaText></li>
					</ul>
				</div>
			</section>

			<CorpusShowcase locale={locale} samples={representativeFixtures} />
			<section className="landing-end"><h2>{copy.end}</h2><SiteButtonLink className="button button-primary" href={docs}>{copy.read}</SiteButtonLink></section>
		</main>
	);
};
