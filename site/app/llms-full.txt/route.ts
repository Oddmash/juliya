import { getGuides } from "../../lib/guides";
import { languages } from "../../lib/locales";
import { translatedGuides } from "../../lib/translated-guides";

export const dynamic = "force-static";

export const GET = () => {
  const sections = languages.map(locale => {
    const guides = locale === "ko"
      ? getGuides().map(guide => guide.body.trim())
      : translatedGuides(locale).map(guide => [
          `# ${guide.title}`, guide.body, `\`\`\`${guide.format}\n${guide.snippet}\n\`\`\``,
        ].join("\n\n"));
    return [`# Juliya (${locale})`, ...guides].join("\n\n");
  });
  return new Response(sections.join("\n\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
