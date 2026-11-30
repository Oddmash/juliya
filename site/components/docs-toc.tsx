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
		let alignmentFrame = 0;
		let quietTimer: ReturnType<typeof setTimeout> | undefined;
		let scrollSettleTimer: ReturnType<typeof setTimeout> | undefined;
		let scrolling = false;
		let alignmentTimeout: ReturnType<typeof setTimeout> | undefined;
		let historyTimer: ReturnType<typeof setTimeout> | undefined;
		let restoringHistory = false;
		let requestedHash: { value: string; at: number } | undefined;
		let pendingAnchor: { heading: HTMLHeadingElement; hash: string; fontsReady: boolean; force: boolean; waitForScroll: boolean } | undefined;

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
		const stopAlignment = () => {
			pendingAnchor = undefined;
			cancelAnimationFrame(alignmentFrame);
			alignmentFrame = 0;
			clearTimeout(quietTimer);
			clearTimeout(scrollSettleTimer);
			scrolling = false;
			clearTimeout(alignmentTimeout);
		};
		const scheduleAlignment = () => {
			if (!pendingAnchor || alignmentFrame || (pendingAnchor.waitForScroll && scrolling)) return;
			alignmentFrame = requestAnimationFrame(() => {
				alignmentFrame = 0;
				const anchor = pendingAnchor;
				if (!anchor || location.hash !== anchor.hash || !anchor.heading.isConnected) {
					stopAlignment();
					return;
				}
				const bounds = anchor.heading.getBoundingClientRect();
				// Native smooth fragment scrolling can finish against pre-hydration geometry.
				// Only realign a lost target, or an explicitly requested compatibility alias.
				if (anchor.force || bounds.bottom <= 0 || bounds.top >= innerHeight) {
					const margin = parseFloat(getComputedStyle(anchor.heading).scrollMarginTop) || 0;
					const maxScroll = Math.max(0, document.documentElement.scrollHeight - innerHeight);
					const top = Math.min(maxScroll, Math.max(0, scrollY + bounds.top - margin));
					if (Math.abs(top - scrollY) > 1) window.scrollTo({ top, behavior: "instant" });
				}
				anchor.force = false;
				setActiveId(anchor.heading.id);
				if (anchor.fontsReady && !scrolling) {
					clearTimeout(quietTimer);
					quietTimer = setTimeout(() => {
						if (pendingAnchor === anchor) {
							stopAlignment();
							schedule();
						}
					}, 160);
				}
			});
		};
		const deferScrollAlignment = () => {
			scrolling = true;
			clearTimeout(quietTimer);
			clearTimeout(scrollSettleTimer);
			// A target can be visible during a native animation that ends at stale geometry.
			// Recheck once scrolling settles instead of fighting every animation frame.
			scrollSettleTimer = setTimeout(() => {
				scrolling = false;
				if (pendingAnchor) pendingAnchor.waitForScroll = false;
				scheduleAlignment();
			}, 120);
		};
		const beginAlignment = (heading: HTMLHeadingElement, force: boolean, waitForScroll = false) => {
			stopAlignment();
			const anchor = { heading, hash: location.hash, fontsReady: false, force, waitForScroll };
			pendingAnchor = anchor;
			alignmentTimeout = setTimeout(() => {
				if (pendingAnchor === anchor) {
					stopAlignment();
					schedule();
				}
			}, 4000);
			if (waitForScroll) deferScrollAlignment();
			else scheduleAlignment();
			void Promise.resolve(document.fonts?.ready).then(() => {
				if (pendingAnchor !== anchor) return;
				anchor.fontsReady = true;
				scheduleAlignment();
			}, () => {
				if (pendingAnchor !== anchor) return;
				anchor.fontsReady = true;
				scheduleAlignment();
			});
		};
		const identifyHash = () => {
			if (!location.hash) return undefined;
			try {
				const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
				const heading = target?.closest<HTMLHeadingElement>("h2[id], h3[id]");
				return heading && sections.includes(heading) ? { heading, alias: target !== heading } : undefined;
			} catch { return undefined; }
		};
		const syncHash = (initial = false) => {
			stopAlignment();
			const clickedFragment = requestedHash?.value === location.hash && performance.now() - requestedHash.at < 1500;
			requestedHash = undefined;
			const target = identifyHash();
			if (!target) {
				schedule();
				return;
			}
			setActiveId(target.heading.id);
			const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
			if ((restoringHistory && !clickedFragment) || (initial && navigation?.type === "back_forward")) return;
			beginAlignment(target.heading, target.alias, !initial && !target.alias);
		};
		const cancelForInput = (event: Event) => {
			if (!event.isTrusted) return;
			requestedHash = undefined;
			// Some browsers emit popstate for a newly clicked fragment as well as traversal.
			// Remember ordinary same-document link intent before the default navigation.
			if (event.type === "click" && event instanceof MouseEvent && event.button === 0 &&
				!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && !event.defaultPrevented) {
				const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
				if (link && (!link.target || link.target === "_self") && !link.hasAttribute("download")) {
					if (link.origin === location.origin && link.pathname === location.pathname &&
						link.search === location.search && link.hash) {
						requestedHash = { value: link.hash, at: performance.now() };
					}
				}
			}
			if (!pendingAnchor) return;
			stopAlignment();
			schedule();
		};
		const onHistoryNavigation = () => {
			stopAlignment();
			restoringHistory = true;
			clearTimeout(historyTimer);
			historyTimer = setTimeout(() => { restoringHistory = false; }, 0);
			schedule();
		};
		const onHashChange = () => syncHash();
		const onScroll = () => {
			schedule();
			if (!pendingAnchor) return;
			deferScrollAlignment();
		};
		const onLayoutChange = () => {
			schedule();
			scheduleAlignment();
		};
		const inputEvents = ["wheel", "pointerdown", "touchstart", "keydown", "click"] as const;
		const resize = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(onLayoutChange);
		resize?.observe(content);
		for (const event of inputEvents) window.addEventListener(event, cancelForInput, { capture: true, passive: true });
		window.addEventListener("scroll", onScroll, { passive: true });
		window.addEventListener("resize", onLayoutChange);
		window.addEventListener("hashchange", onHashChange);
		window.addEventListener("popstate", onHistoryNavigation);
		syncHash(true);
		return () => {
			cancelAnimationFrame(frame);
			stopAlignment();
			clearTimeout(historyTimer);
			resize?.disconnect();
			for (const event of inputEvents) window.removeEventListener(event, cancelForInput, true);
			window.removeEventListener("scroll", onScroll);
			window.removeEventListener("resize", onLayoutChange);
			window.removeEventListener("hashchange", onHashChange);
			window.removeEventListener("popstate", onHistoryNavigation);
		};
	}, [headings]);

	const current = headings.find(({ id }) => id === activeId);
	const label = tocLabels[locale];
	return <TableOfContents className="toc" label={label} contentId="doc-content"
		activeId={activeId ?? null} mobileLabel={current ? `${label} ${current.text}` : label}
		headings={headings.map(({ id, text, level }) => ({ id, label: text, level }))}
		onNavigate={heading => setActiveId(heading.id)} />;
};
