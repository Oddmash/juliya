import Link from "next/link";
import { Prose } from "@oddmash/ui/prose";
import { guideHref, getGuides } from "../lib/guides";
import type { Guide } from "../lib/guides";
import { engineLocale, landingCopy, languagePath } from "../lib/locales";
import type { SiteLocale } from "../lib/locales";
import { DocsNavigation } from "./docs-navigation";
import { DocsToc } from "./docs-toc";
import { MarkdownCopy } from "./markdown-copy";

type GuideLink = Pick<Guide, "slug" | "title" | "group"> & { href?: string };

const labels = {
	ko: { previous: "이전", next: "다음", corpus: "다국어 문학 코퍼스", comparison: "실제 UI 활용 예시" },
	en: { previous: "Previous", next: "Next", corpus: "Multilingual literature corpus" },
	ja: { previous: "前へ", next: "次へ", corpus: "多言語文学コーパス" },
	zh: { previous: "上一篇", next: "下一篇", corpus: "多语言文学语料库" },
} as const;

export const DocsPage = ({ guide, locale = "ko", allGuides }: { guide: Guide; locale?: SiteLocale; allGuides?: GuideLink[] }) => {
	const prefix = languagePath(locale);
	const copy = labels[locale];
	const sources: GuideLink[] = allGuides ?? getGuides();
	const items = sources.map(({ slug, group, title, href }) => ({
		slug,
		group,
		title,
		href: href ?? guideHref(slug),
	}));
	const index = items.findIndex((item) => item.slug === guide.slug);
	const previous = items[index - 1];
	const next = items[index + 1];
	return (
		<main id="main" lang={engineLocale(locale)} className="container docs-shell">
			<DocsNavigation items={items} current={guide.slug} locale={locale} />
			<DocsToc key={locale + guide.slug} headings={guide.headings} locale={locale} />
			<Prose className="docs-content">
				<p className="docs-breadcrumb"><Link href={prefix + "/docs/"}>{landingCopy[locale].docs}</Link><span aria-hidden="true">/</span><span>{guide.group}</span></p>
				<div
					id="doc-content"
					dangerouslySetInnerHTML={{ __html: guide.html }}
				/>
				<MarkdownCopy key={locale + guide.slug} locale={locale} />
				<div className="docs-bottom">
					{previous ? <Link href={previous.href}>{copy.previous}: {previous.title}</Link> : <span />}
					{next ? <Link href={next.href}>{copy.next}: {next.title}</Link> : <Link href={prefix + "/#editor"}>{landingCopy[locale].try}</Link>}
				</div>
				<p className="docs-technical-link"><Link href={prefix + "/corpus/"}>{copy.corpus}</Link>{locale === "ko" && <> · <Link href="/comparison/">{labels.ko.comparison}</Link></>}</p>
			</Prose>
		</main>
	);
};
