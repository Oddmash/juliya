import { getGuides, guideHref } from "../../lib/guides";
import { languages, languagePath } from "../../lib/locales";
import { translatedGuides } from "../../lib/translated-guides";
import type { SiteLocale } from "../../lib/locales";

export const dynamic = "force-static";

const origin = "https://oddmash.github.io/juliya";
const publishedGuideLinks = (body: string, locale: SiteLocale) => {
  let fenced = false;
  return body.split("\n").map(line => {
    if (/^\s*```/.test(line)) {
      fenced = !fenced;
      return line;
    }
    return fenced ? line : line.replace(/\]\((?:\.\/)?([a-z0-9-]+)\.md(#[\p{L}\p{N}_-]+)?\)/gu, (_, slug: string, hash: string | undefined) => `](${origin}${languagePath(locale)}${guideHref(slug)}${hash ?? ""})`);
  }).join("\n");
};

export const GET = () => {
  const sections = languages.map(locale => {
    const guides = locale === "ko"
      ? getGuides().map(guide => guide.body.trim())
      : translatedGuides(locale).map(guide => guide.markdown);
    return [`# Juliya (${locale})`, ...guides.map(body => publishedGuideLinks(body, locale))].join("\n\n");
  });
  return new Response(sections.join("\n\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
