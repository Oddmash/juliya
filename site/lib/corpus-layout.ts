import { mountJuliya } from "@oddmash/juliya/dom";
import type { WrapLocale } from "@oddmash/juliya";

export const corpusWidths = { min: 160, max: 420, step: 4, initial: 260 } as const;

export const renderedLineStarts = (element: HTMLElement): number[] => {
	const lineHeight = Number.parseFloat(getComputedStyle(element).lineHeight);
	if (!lineHeight) return [];
	const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
	const segmenter = new Intl.Segmenter(element.lang || undefined, { granularity: "grapheme" });
	const range = document.createRange();
	const starts: number[] = [];
	let offset = 0;
	let firstTop: number | undefined;
	let line = -1;
	while (walker.nextNode()) {
		const node = walker.currentNode as Text;
		for (const { segment, index } of segmenter.segment(node.data)) {
			if (/^\s+$/u.test(segment)) continue;
			range.setStart(node, index);
			range.setEnd(node, index + segment.length);
			const rect = Array.from(range.getClientRects()).find(item => item.width > 0 && item.height > 0);
			if (!rect) continue;
			firstTop ??= rect.top;
			const nextLine = Math.round((rect.top - firstTop) / lineHeight);
			if (nextLine !== line) {
				starts.push(offset + index);
				line = nextLine;
			}
		}
		offset += node.length;
	}
	return starts;
};

export const sameLineStarts = (left: number[], right: number[]) =>
	left.length === right.length && left.every((start, index) => start === right[index]);

const availableWidth = (element: HTMLElement) => {
	const parent = element.parentElement;
	if (!parent) return 0;
	const style = getComputedStyle(parent);
	return parent.clientWidth - Number.parseFloat(style.paddingLeft) - Number.parseFloat(style.paddingRight);
};

export const contrastWidthLimit = (native: HTMLElement, juliya: HTMLElement) =>
	Math.min(availableWidth(native), availableWidth(juliya), corpusWidths.max);

const createProbe = (element: HTMLElement, text: string) => {
	const probe = element.cloneNode(false) as HTMLElement;
	probe.removeAttribute("id");
	probe.removeAttribute("data-juliya-managed");
	probe.setAttribute("aria-hidden", "true");
	probe.textContent = text;
	Object.assign(probe.style, { position: "absolute", visibility: "hidden", pointerEvents: "none", maxWidth: "none", insetInlineStart: "0", insetBlockStart: "0" });
	element.parentElement?.append(probe);
	return probe;
};

export const findContrastWidth = (native: HTMLElement, juliya: HTMLElement, text: string, locale: WrapLocale, preferred: number): number | undefined => {
	const cap = contrastWidthLimit(native, juliya);
	const widths = Array.from({ length: Math.floor((cap - corpusWidths.min) / corpusWidths.step) + 1 }, (_, index) => corpusWidths.min + index * corpusWidths.step);
	widths.sort((left, right) => Math.abs(left - preferred) - Math.abs(right - preferred));
	if (!widths.length) return undefined;

	const left = createProbe(native, text);
	const right = createProbe(juliya, text);
	let controller: ReturnType<typeof mountJuliya> | undefined;
	try {
		controller = mountJuliya(right, { text, locale });
		for (const width of widths) {
			left.style.width = right.style.width = `${width}px`;
			controller.refresh();
			const leftStarts = renderedLineStarts(left);
			const rightStarts = renderedLineStarts(right);
			if (leftStarts.length && rightStarts.length && !sameLineStarts(leftStarts, rightStarts)) return width;
		}
		return undefined;
	} finally {
		controller?.destroy();
		left.remove();
		right.remove();
	}
};
