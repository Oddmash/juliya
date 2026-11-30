import { DocsPage } from "./docs-page";
import { languagePath } from "../lib/locales";
import type { SiteLocale } from "../lib/locales";
import { getGuide } from "../lib/guides";
import type { Guide } from "../lib/guides";
import { renderMarkdown } from "../lib/markdown.mjs";
import { translatedGuides } from "../lib/translated-guides";

export const TranslatedDocs = ({ locale, slug }: { locale: Exclude<SiteLocale, "ko">; slug: string }) => {
	const guides = translatedGuides(locale);
	const guide = guides.find(item => item.slug === slug)!;
	const sectionIds = getGuide(slug)?.headings.map(heading => heading.id) ?? [];
	const rendered = renderMarkdown(guide.markdown, (process.env.NEXT_PUBLIC_BASE_PATH ?? "") + languagePath(locale), locale, sectionIds) as Pick<Guide, "title" | "html" | "headings">;
	return <DocsPage guide={{ ...guide, ...rendered }} locale={locale} allGuides={guides} />;
};
