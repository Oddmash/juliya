import { manualLines } from "../core/segmentation.js";
import { wrap, wrapWithDiagnostics } from "../core/wrap.js";
import type { Measure, WrappedLine } from "../core/types.js";
import { createLocalizedCanvasMeasure, languageOf } from "./measure.js";
import { emitDiagnostic } from "./diagnostics.js";
import { fontOf, observeElementLayout } from "./observe-element.js";
import type { InlineKowrapOptions } from "./types.js";

export const inlineBreakAttribute = "data-kowrap-break";

interface Run {
  node: Text;
  start: number;
  end: number;
}

export const readInline = (element: HTMLElement) => {
  let text = "";
  const runs: Run[] = [];
  const visit = (node: Node) => {
    if (node.nodeType === 3) {
      const value = (node as Text).data;
      runs.push({ node: node as Text, start: text.length, end: text.length + value.length });
      text += value;
    } else if (node.nodeType === 1) {
      const child = node as HTMLElement;
      if (child.hasAttribute(inlineBreakAttribute)) return;
      if (child.tagName === "BR") text += "\n";
      else child.childNodes.forEach(visit);
    }
  };
  element.childNodes.forEach(visit);
  return { text, runs };
};

export const breakOffsets = (lines: WrappedLine[]) => lines.slice(0, -1).filter((line) => !line.breakAfter).map((line) => line.end);

interface SelectionPoint {
  node: Node;
  offset: number;
  sourceOffset?: number;
  previous?: ChildNode;
  next?: ChildNode;
}

const sourceLength = (node: Node): number => {
  if (node.nodeType === 3) return (node as Text).length;
  if (node.nodeType !== 1 || (node as Element).hasAttribute(inlineBreakAttribute)) return 0;
  if ((node as Element).tagName === "BR") return 1;
  return Array.from(node.childNodes).reduce((length, child) => length + sourceLength(child), 0);
};

const sourceOffsetAt = (element: HTMLElement, node: Node, offset: number) => {
  // Count the source before this point without cloning any author markup.
  let length = node.nodeType === 3 ? offset : 0;
  for (let index = 0; index < Math.min(offset, node.childNodes.length); index++) {
    length += sourceLength(node.childNodes[index]!);
  }
  for (let child = node; child !== element; child = child.parentNode!) {
    for (let sibling = child.previousSibling; sibling; sibling = sibling.previousSibling) {
      length += sourceLength(sibling);
    }
  }
  return length;
};

const restorePoint = (element: HTMLElement, point: SelectionPoint): [Node, number] => {
  const { node, offset, sourceOffset } = point;
  if (sourceOffset === undefined) return [node, offset];
  for (const [neighbor, after] of [[point.previous, true], [point.next, false]] as const) {
    if (neighbor?.parentNode !== node || !element.contains(node)) continue;
    const index = [...node.childNodes].indexOf(neighbor) + Number(after);
    if (sourceOffsetAt(element, node, index) === sourceOffset) return [node, index];
  }
  const length = node.nodeType === 3 ? (node as Text).length : node.childNodes.length;
  if (element.contains(node) && offset <= length && sourceOffsetAt(element, node, offset) === sourceOffset) {
    return [node, offset];
  }
  const { runs } = readInline(element);
  const run = runs.find(({ start, end }) => start <= sourceOffset && sourceOffset <= end);
  if (run) return [run.node, sourceOffset - run.start];
  // Offsets without a text run belong to an author break or an empty element.
  const breaks = [...element.querySelectorAll("br")].filter(br => !br.hasAttribute(inlineBreakAttribute));
  for (const br of breaks) {
    const parent = br.parentNode!;
    const index = [...parent.childNodes].indexOf(br);
    const before = sourceOffsetAt(element, parent, index);
    if (sourceOffset === before || sourceOffset === before + 1) return [parent, index + sourceOffset - before];
  }
  return [element, element.childNodes.length];
};

const preserveSelection = (element: HTMLElement, change: () => void) => {
  const selection = element.ownerDocument.getSelection();
  if (!selection || selection.rangeCount !== 1 || !selection.anchorNode || !selection.focusNode ||
    (!element.contains(selection.anchorNode) && !element.contains(selection.focusNode))) {
    change();
    return;
  }
  const capture = (node: Node, offset: number): SelectionPoint => {
    if (!element.contains(node)) return { node, offset };
    let previous: ChildNode | null = node.childNodes.item(offset - 1);
    let next: ChildNode | null = node.childNodes.item(offset);
    while (previous?.nodeType === 1 && (previous as Element).hasAttribute(inlineBreakAttribute)) previous = previous.previousSibling;
    while (next?.nodeType === 1 && (next as Element).hasAttribute(inlineBreakAttribute)) next = next.nextSibling;
    return { node, offset, sourceOffset: sourceOffsetAt(element, node, offset), previous: previous ?? undefined, next: next ?? undefined };
  };
  const anchor = capture(selection.anchorNode, selection.anchorOffset);
  const focus = capture(selection.focusNode, selection.focusOffset);
  const source = readInline(element).text;
  change();
  if (readInline(element).text !== source) return;
  const [anchorNode, anchorOffset] = restorePoint(element, anchor);
  const [focusNode, focusOffset] = restorePoint(element, focus);
  if (selection.anchorNode !== anchorNode || selection.anchorOffset !== anchorOffset ||
    selection.focusNode !== focusNode || selection.focusOffset !== focusOffset) {
    selection.setBaseAndExtent(anchorNode, anchorOffset, focusNode, focusOffset);
  }
};

type ReadAuthorMarkup = <T>(read: () => T) => T;

const inlineSize = (value: string) => Number.parseFloat(value) || 0;

const readStyledRuns = (element: HTMLElement) => {
  const { text, runs } = readInline(element);
  const view = element.ownerDocument.defaultView!;
  const styles = new Map<string, { font: ReturnType<typeof fontOf>; language: ReturnType<typeof languageOf> }>();
  const styled: { start: number; end: number; key: string }[] = [];
  const computed = new Map<Element, CSSStyleDeclaration>();
  const decoration = new Map<Element, { start: number; end: number; before: number; after: number; clone: boolean }>();
  const styleOf = (child: Element) => {
    const existing = computed.get(child);
    if (existing) return existing;
    const style = view.getComputedStyle(child);
    computed.set(child, style);
    return style;
  };
  const recordDecoration = (child: Element, start: number, end: number) => {
    const existing = decoration.get(child);
    if (existing) {
      existing.end = end;
      return;
    }
    const style = styleOf(child);
    if (style.display !== "inline" && style.display !== "inline-block") return;
    const before = inlineSize(style.paddingInlineStart) + inlineSize(style.borderInlineStartWidth) + inlineSize(style.marginInlineStart);
    const after = inlineSize(style.paddingInlineEnd) + inlineSize(style.borderInlineEndWidth) + inlineSize(style.marginInlineEnd);
    const clone = style.getPropertyValue("box-decoration-break") === "clone" ||
      style.getPropertyValue("-webkit-box-decoration-break") === "clone";
    decoration.set(child, { start, end, before, after, clone });
  };
  for (const run of runs) {
    const parent = run.node.parentElement!;
    const font = fontOf(styleOf(parent));
    const language = languageOf(parent);
    const key = JSON.stringify([font, language]);
    styles.set(key, { font, language });
    const last = styled.at(-1);
    if (last?.key === key && last.end === run.start) last.end = run.end;
    else styled.push({ start: run.start, end: run.end, key });
    if (run.start === run.end) continue;
    for (let child: Element | null = parent; child && child !== element; child = child.parentElement) {
      recordDecoration(child, run.start, run.end);
    }
  }
  // An empty authored box still takes space on the line at its source boundary.
  for (const child of element.querySelectorAll(":not(br)")) {
    if (decoration.has(child) || child.textContent || child.hasAttribute(inlineBreakAttribute)) continue;
    const offset = sourceOffsetAt(element, child, 0);
    recordDecoration(child, offset, offset);
  }
  return { text, styles, styled, decoration: [...decoration.values()].filter(({ before, after }) => before || after) };
};

export const observeInline = (element: HTMLElement, getOptions: () => InlineKowrapOptions, onBreaks: (offsets: number[]) => void, readAuthorMarkup?: ReadAuthorMarkup) => {
  let previous: { signature: string; authorSignature: string; measure: Measure; offsets: number[] } | undefined;
  let active = true;
  let forceAuthorRead = false;
  const observer = observeElementLayout(element, (layout, fromWindowResize) => {
    const options = getOptions();
    const diagnostic = options.onDiagnostic;
    if (!layout) {
      previous = undefined;
      onBreaks(breakOffsets(manualLines(readInline(element).text, options.forcedBreaks)));
      if (diagnostic) emitDiagnostic(diagnostic, { phase: "wrapping", status: "fallback", reason: "measurement-unavailable", locale: options.locale ?? "ko", strategy: options.strategy ?? "balanced" });
      return;
    }
    const { locale, strategy, breakLongWords, forcedBreaks, protectInlineCode } = options;
    const signatureOf = ({ text, styled, decoration }: ReturnType<typeof readStyledRuns>) => JSON.stringify([text, layout.width, locale, strategy, breakLongWords, forcedBreaks, protectInlineCode, styled, decoration]);
    const rendered = readStyledRuns(element);
    const signature = signatureOf(rendered);
    // Generated breaks can mask structural CSS changes during a viewport resize.
    if (!forceAuthorRead && !fromWindowResize && previous?.signature === signature && previous.measure === layout.measure) {
      onBreaks(previous.offsets);
      if (diagnostic) emitDiagnostic(diagnostic, { phase: "wrapping", status: "reused", locale: locale ?? "ko", strategy: strategy ?? "balanced", width: layout.width });
      return;
    }
    const author = readAuthorMarkup ? readAuthorMarkup(() => readStyledRuns(element)) : rendered;
    const authorSignature = signatureOf(author);
    const { text, styles, styled, decoration } = author;
    if (previous?.authorSignature === authorSignature && previous.measure === layout.measure) {
      onBreaks(previous.offsets);
      previous.signature = readAuthorMarkup ? signatureOf(readStyledRuns(element)) : signature;
      if (diagnostic) emitDiagnostic(diagnostic, { phase: "wrapping", status: "reused", locale: locale ?? "ko", strategy: strategy ?? "balanced", width: layout.width });
      return;
    }
    const measures = new Map<string, Measure>();
    for (const [key, { font, language }] of styles) {
      measures.set(key, createLocalizedCanvasMeasure(font, element.ownerDocument, language));
    }
    const measureRange = (start: number, end: number) => {
      let width = 0;
      for (const run of styled) {
        const left = Math.max(start, run.start);
        const right = Math.min(end, run.end);
        if (left < right) width += measures.get(run.key)!(text.slice(left, right));
      }
      for (const box of decoration) {
        if (box.start === box.end) {
          if (start <= box.start && (box.start < end || box.start === end && end === text.length)) width += box.before + box.after;
          continue;
        }
        if (box.end <= start || end <= box.start) continue;
        if (box.clone || start <= box.start) width += box.before;
        if (box.clone || box.end <= end) width += box.after;
      }
      return Math.max(0, width);
    };
    const wrapOptions = { ...options, ...layout, measureRange };
    const result = diagnostic ? wrapWithDiagnostics(text, wrapOptions) : undefined;
    let offsets = breakOffsets(result?.lines ?? wrap(text, wrapOptions));
    let protectedFallback = false;
    if (protectInlineCode) {
      const ranges = new Map<Element, { start: number; end: number }>();
      for (const run of readInline(element).runs) {
        const code = run.node.parentElement?.closest("code");
        if (!code || !element.contains(code)) continue;
        const range = ranges.get(code);
        if (range) range.end = run.end;
        else ranges.set(code, { start: run.start, end: run.end });
      }
      // If the planner chose a protected boundary, retain native wrapping for this paragraph.
      if (offsets.some(offset => [...ranges.values()].some(range => range.start < offset && offset <= range.end))) {
        protectedFallback = true;
        offsets = [];
      }
    }
    onBreaks(offsets);
    previous = { signature: readAuthorMarkup ? signatureOf(readStyledRuns(element)) : signature, authorSignature, measure: layout.measure, offsets };
    if (diagnostic) emitDiagnostic(diagnostic, { phase: "wrapping", status: protectedFallback ? "fallback" : "computed", reason: protectedFallback ? "protected-inline-code" : undefined, locale: locale ?? "ko", strategy: strategy ?? "balanced", width: layout.width, plan: result?.diagnostics });
  }, false, () => getOptions().onDiagnostic);
  return {
    ...observer,
    refresh: (force = true) => {
      if (!active) return;
      forceAuthorRead = force;
      try { observer.refresh(); } finally { forceAuthorRead = false; }
    },
    destroy: () => {
      if (!active) return;
      active = false;
      previous = undefined;
      observer.destroy();
    },
  };
};

export const mountInline = (element: HTMLElement, initial: InlineKowrapOptions) => {
  let options = initial;
  let active = true;
  let undo: (() => void)[] = [];
  let previous: number[] = [];
  const generated = new Set<HTMLBRElement>();
  let mutations: MutationObserver | undefined;
  const restoreBreaks = () => {
    undo.reverse().forEach((apply) => apply());
    undo = [];
    previous = [];
    generated.clear();
    mutations?.takeRecords();
  };
  const restore = () => { if (generated.size) preserveSelection(element, restoreBreaks); };
  const renderBreaks = (offsets: number[]) => {
    restoreBreaks();
    const { runs } = readInline(element);
    for (const offset of [...offsets].reverse()) {
      const run = runs.find(({ start, end }) => start < offset && offset <= end);
      if (!run) continue;
      const { node, start } = run;
      const br = element.ownerDocument.createElement("br");
      br.setAttribute(inlineBreakAttribute, "");
      generated.add(br);
      const position = offset - start;
      if (position === node.length) {
        node.after(br);
        undo.push(() => br.remove());
      } else {
        const left = node.data.slice(0, position);
        const tail = node.splitText(position);
        node.after(br);
        undo.push(() => {
          if (node.data === left && node.parentNode === tail.parentNode) node.appendData(tail.data);
          tail.remove();
          br.remove();
        });
      }
    }
    previous = offsets;
    mutations?.takeRecords();
  };
  const render = (offsets: number[]) => {
    if (offsets.join(",") !== previous.join(",")) preserveSelection(element, () => renderBreaks(offsets));
  };
  const readAuthorMarkup: ReadAuthorMarkup = (read) => {
    if (!generated.size) return read();
    const positions = Array.from(element.querySelectorAll<HTMLBRElement>("br")).filter((br) => generated.has(br)).map((br) => ({ br, parent: br.parentNode!, next: br.nextSibling }));
    const selection = element.ownerDocument.getSelection();
    const anchor = selection?.anchorNode;
    const focus = selection?.focusNode;
    const anchorOffset = selection?.anchorOffset ?? 0;
    const focusOffset = selection?.focusOffset ?? 0;
    try {
      positions.forEach(({ br }) => br.remove());
      return read();
    } finally {
      positions.reverse().forEach(({ br, parent, next }) => parent.insertBefore(br, next));
      if (selection && anchor && focus && (element.contains(anchor) || element.contains(focus)) &&
        (selection.anchorNode !== anchor || selection.focusNode !== focus || selection.anchorOffset !== anchorOffset || selection.focusOffset !== focusOffset)) {
        selection.setBaseAndExtent(anchor, anchorOffset, focus, focusOffset);
      }
      mutations?.takeRecords();
    }
  };
  const observer = observeInline(element, () => options, render, readAuthorMarkup);
  const Mutation = element.ownerDocument.defaultView?.MutationObserver;
  if (Mutation) {
    mutations = new Mutation((records) => {
      if (records.some((record) => record.type !== "attributes")) restore();
      observer.refresh();
    });
    mutations.observe(element, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class", "style", "lang"] });
  }
  const refresh = () => {
    if (!active) return;
    const records = mutations?.takeRecords() ?? [];
    if (records.some((record) => record.type !== "attributes")) restore();
    observer.refresh();
  };
  return {
    update: (next: InlineKowrapOptions) => { if (active) { options = next; refresh(); } },
    refresh,
    destroy: () => {
      if (!active) return;
      active = false;
      observer.destroy();
      mutations?.disconnect();
      restore();
      mutations = undefined;
      options = { inline: true };
    },
    restore: () => { if (active) restore(); },
  };
};
