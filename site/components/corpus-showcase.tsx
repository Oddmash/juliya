"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@oddmash/ui/button";
import { JuliyaText } from "@oddmash/juliya/react";
import { Card } from "@oddmash/ui/card";
import { Slider } from "@oddmash/ui/slider";
import { SelectDropdown } from "@oddmash/ui/select";
import { corpusCopy } from "../lib/corpus-copy";
import { contrastWidthLimit, corpusWidths, findContrastWidth, renderedLineStarts, sameLineStarts } from "../lib/corpus-layout";
import { engineLocale, languageNames, languagePath, languages, type SiteLocale } from "../lib/locales";
import type { CorpusFixture } from "../lib/corpus";
import tokens from "../theme/tokens.json";
import "../app/corpus.css";

export const CorpusShowcase = ({ locale, samples }: { locale: SiteLocale; samples: CorpusFixture[] }) => {
	const copy = corpusCopy[locale];
	const [language, setLanguage] = useState(locale);
	const [width, setWidth] = useState(corpusWidths.initial as number);
	const [layout, setLayout] = useState<{ native: number; juliya: number; equal: boolean }>();
	const [failedWidthLimit, setFailedWidthLimit] = useState<number>();
	const noContrast = failedWidthLimit !== undefined;
	const comparison = useRef<HTMLDivElement>(null);
	const autoWidth = useRef(true);
	const sample = samples.find(item => item.locale === language) ?? samples[0];
	const lang = engineLocale(language);
	const previewStyle = { width, maxWidth: "100%", fontSize: tokens.typography.corpusPreviewFontSize, lineHeight: tokens.typography.corpusPreviewLineHeight, margin: 0 } as const;
	const findDifference = () => {
		const native = comparison.current?.querySelector<HTMLElement>("#corpus-native");
		const juliya = comparison.current?.querySelector<HTMLElement>("#corpus-juliya");
		if (!native || !juliya) return;
		const next = findContrastWidth(native, juliya, sample.text, lang, width);
		setFailedWidthLimit(next === undefined ? contrastWidthLimit(native, juliya) : undefined);
		if (next !== undefined) setWidth(next);
	};

	useEffect(() => {
		let active = true;
		void document.fonts.ready.then(() => {
			if (!active || !autoWidth.current) return;
			autoWidth.current = false;
			findDifference();
		});
		return () => { active = false; };
	}, [sample.id]);

	useEffect(() => {
		const native = comparison.current?.querySelector<HTMLElement>("#corpus-native");
		const juliya = comparison.current?.querySelector<HTMLElement>("#corpus-juliya");
		if (!native || !juliya) return;
		let frame: number | undefined;
		let active = true;
		const measure = () => {
			frame = undefined;
			if (!active) return;
			const widthLimit = contrastWidthLimit(native, juliya);
			setFailedWidthLimit(previous => previous === widthLimit ? previous : undefined);
			const left = renderedLineStarts(native);
			const right = renderedLineStarts(juliya);
			if (!left.length || !right.length || Math.abs(native.getBoundingClientRect().width - juliya.getBoundingClientRect().width) > 0.5) {
				setLayout(undefined);
				return;
			}
			const next = { native: left.length, juliya: right.length, equal: sameLineStarts(left, right) };
			setLayout(previous => previous?.native === next.native && previous.juliya === next.juliya && previous.equal === next.equal ? previous : next);
		};
		const schedule = () => {
			if (active && frame === undefined) frame = requestAnimationFrame(measure);
		};
		const resize = new ResizeObserver(schedule);
		resize.observe(native);
		resize.observe(juliya);
		if (native.parentElement) resize.observe(native.parentElement);
		if (juliya.parentElement) resize.observe(juliya.parentElement);
		const mutations = new MutationObserver(schedule);
		mutations.observe(juliya, { childList: true, subtree: true, characterData: true });
		document.fonts.addEventListener("loadingdone", schedule);
		void document.fonts.ready.then(schedule);
		schedule();
		return () => {
			active = false;
			if (frame !== undefined) cancelAnimationFrame(frame);
			resize.disconnect();
			mutations.disconnect();
			document.fonts.removeEventListener("loadingdone", schedule);
		};
	}, [sample.id, width]);

	return (
		<section id="corpus-showcase" className="landing-capabilities corpus-showcase" aria-labelledby="corpus-title">
			<div className="landing-section-heading">
				<p className="section-label">{copy.eyebrow}</p>
				<h2 id="corpus-title">{copy.heading}</h2>
				<p>{copy.description}</p>
			</div>
			<div className="corpus-controls">
				<div className="control-range">
					<label htmlFor="corpus-language">{copy.textLanguage}</label>
					<SelectDropdown id="corpus-language" value={language} options={languages.map(value => ({ value, label: languageNames[value], lang: engineLocale(value) }))} onValueChange={value => { if (value !== language) { autoWidth.current = true; setFailedWidthLimit(undefined); setLayout(undefined); setLanguage(value as SiteLocale); } }} />
				</div>
				<div className="control-range">
					<div className="corpus-width-label"><label htmlFor="corpus-width">{copy.width}</label><output htmlFor="corpus-width">{width}px</output></div>
					<Slider id="corpus-width" min={corpusWidths.min} max={corpusWidths.max} step={corpusWidths.step} value={width} onChange={event => { autoWidth.current = false; setFailedWidthLimit(undefined); setWidth(Number(event.target.value)); }} />
				</div>
			</div>
			<p className="corpus-hint">{copy.widthHint}</p>
			<p className="corpus-credit"><cite lang={lang}>{sample.title}</cite> · <span lang={lang}>{sample.author}</span> · {sample.publication}</p>
			<div ref={comparison} className="comparison corpus-comparison">
				<Card role="article" className="comparison-card">
					<div className="comparison-top"><span className="comparison-label">{copy.native}</span>{layout && <span className="corpus-line-count">{copy.lineCount.replace("{count}", String(layout.native))}</span>}</div>
					<div className="preview-stage"><p id="corpus-native" lang={lang} style={{ ...previewStyle, whiteSpace: "pre-wrap", wordBreak: "normal", overflowWrap: "anywhere" }}>{sample.text}</p></div>
				</Card>
				<Card role="article" className="comparison-card comparison-featured">
					<div className="comparison-top"><span className="comparison-label">Juliya</span>{layout && <span className="corpus-line-count">{copy.lineCount.replace("{count}", String(layout.juliya))}</span>}</div>
					<div className="preview-stage"><JuliyaText key={sample.id} as="p" id="corpus-juliya" locale={lang} lang={lang} style={previewStyle}>{sample.text}</JuliyaText></div>
				</Card>
			</div>
			<div className="corpus-layout-feedback">
				<p id="corpus-layout-status" role="status" data-layout-match={layout ? (layout.equal ? "same" : "different") : "pending"} data-contrast-search={noContrast ? "unavailable" : "available"}>{layout ? (layout.equal ? copy.sameLayout : copy.differentLayout) : copy.measuring}{noContrast && <> {copy.noContrast}</>}</p>
				<Button id="corpus-find-contrast" variant="secondary" size="sm" aria-describedby="corpus-layout-status" onClick={() => { autoWidth.current = false; findDifference(); }}>{copy.findDifference}</Button>
			</div>
			<p className="corpus-hint">{sample.attribution} · {sample.license} · {sample.transformation} {sample.source && <a href={sample.source}>{copy.source}</a>} {sample.license?.includes("CC BY-SA") && <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>}</p>
			<Link className="text-link" href={languagePath(locale) + "/corpus/"}>{copy.explore}</Link>
		</section>
	);
};
