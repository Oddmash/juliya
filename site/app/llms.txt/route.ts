import { getGuides, guideHref } from "../../lib/guides";
import { languages, languagePath } from "../../lib/locales";
import { translatedGuides } from "../../lib/translated-guides";

export const dynamic = "force-static";

const origin = "https://oddmash.github.io/juliya";

export const GET = () => {
  const groups = languages.map(locale => {
    const guides = locale === "ko"
      ? getGuides().map(guide => ({ title: guide.title, href: guideHref(guide.slug) }))
      : translatedGuides(locale).map(guide => ({ title: guide.title, href: guide.href }));
    return [`## ${locale}`, ...guides.map(guide => `- [${guide.title.replaceAll("[", "").replaceAll("]", "")}](${origin}${guide.href})`), `- [Corpus](${origin}${languagePath(locale)}/corpus/)`].join("\n");
  });
  return new Response(["# Juliya", "", "> Locale-aware text wrapping for Korean, English, Japanese and Simplified Chinese.", "", "Use opt-in scopes for DOM-owned content; use components or hooks for React-owned JSX. See the guides for unsupported markup and performance limitations.", "", `- [Full Markdown documentation](${origin}/llms-full.txt)`, ...groups].join("\n\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
