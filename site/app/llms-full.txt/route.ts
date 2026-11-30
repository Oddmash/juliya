import { getGuides, guideHref } from "../../lib/guides";
import { languages, languagePath } from "../../lib/locales";
import { translatedGuides } from "../../lib/translated-guides";
import { rewriteGuideLinks } from "../../lib/published-guide-links.mjs";

export const dynamic = "force-static";

const origin = "https://oddmash.github.io/juliya";

export const GET = () => {
  const sections = languages.map(locale => {
    const guides = locale === "ko"
      ? getGuides().map(guide => guide.body.trim())
      : translatedGuides(locale).map(guide => guide.markdown);
    return [`# Juliya (${locale})`, ...guides.map(body => rewriteGuideLinks(body, (slug: string, hash: string) => origin + languagePath(locale) + guideHref(slug) + hash))].join("\n\n");
  });
  return new Response(sections.join("\n\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
