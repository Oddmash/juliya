"use client";

import { useEffect, useState } from "react";
import { TableOfContents } from "@oddmash/ui/docs-navigation";
import type { Guide } from "../lib/guides";
import type { SiteLocale } from "../lib/locales";

const tocLabels = { ko: "이 문서의 내용", en: "On this page", ja: "このページの内容", zh: "本页内容" };

export const DocsToc = ({ headings, locale = "ko" }: { headings: Guide["headings"]; locale?: SiteLocale }) => {
	const [activeId, setActiveId] = useState<string>();

	useEffect(() => {
		const content = document.getElementById("doc-content");
		if (!content) return;
		const sections = Array.from(content.querySelectorAll<HTMLHeadingElement>("h2[id], h3[id]"));
		let frame = 0;
		const update = () => {
			const atBottom = scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
			const section = sections.findLast((heading) => {
				const margin = parseFloat(getComputedStyle(heading).scrollMarginTop);
				// Near the end, a heading can stay below its scroll margin because the page cannot scroll further.
				const readingLine = atBottom ? Math.max(margin + 24, innerHeight / 4) : margin + 24;
				return heading.getBoundingClientRect().top <= readingLine;
			});
			setActiveId(section?.id);
		};
		const schedule = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(update);
		};
		const syncHash = () => {
			let heading = sections.find(({ id }) => `#${encodeURIComponent(id)}` === location.hash || `#${id}` === location.hash);
			if (!heading && location.hash) {
				try {
					const alias = document.getElementById(decodeURIComponent(location.hash.slice(1)));
					const section = alias?.closest<HTMLHeadingElement>("h2[id], h3[id]");
					if (section && sections.includes(section)) heading = section;
				} catch { /* A malformed URL fragment is not a section. */ }
			}
			if (heading) setActiveId(heading.id);
			else schedule();
		};
		const resize = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(schedule);
		resize?.observe(content);
		window.addEventListener("scroll", schedule, { passive: true });
		window.addEventListener("resize", schedule);
		window.addEventListener("hashchange", syncHash);
		syncHash();
		return () => {
			cancelAnimationFrame(frame);
			resize?.disconnect();
			window.removeEventListener("scroll", schedule);
			window.removeEventListener("resize", schedule);
			window.removeEventListener("hashchange", syncHash);
		};
	}, [headings]);

	const current = headings.find(({ id }) => id === activeId);
	const label = tocLabels[locale];
	return <TableOfContents className="toc" label={label} contentId="doc-content"
		activeId={activeId ?? null} mobileLabel={current ? `${label} ${current.text}` : label}
		headings={headings.map(({ id, text, level }) => ({ id, label: text, level }))}
		onNavigate={heading => setActiveId(heading.id)} />;
};
