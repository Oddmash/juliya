import { manualLines } from "../core/segmentation.js";
import type { WrappedLine } from "../core/types.js";
import { observeKowrap } from "./observe.js";
import type { KowrapController, MountKowrapOptions } from "./types.js";
import { mountInline } from "./inline.js";
import { claimExplicit } from "./ownership.js";
import { hardBreakAttribute, mountFallbackStyles } from "./fallback-styles.js";

const renderLines = (element: HTMLElement, lines: WrappedLine[]) => {
  const doc = element.ownerDocument;
  const fragment = doc.createDocumentFragment();
  lines.forEach((line, index) => {
    fragment.append(doc.createTextNode(line.text));
    if (line.breakAfter) {
      const hardBreak = doc.createElement("span");
      hardBreak.setAttribute(hardBreakAttribute, "");
      hardBreak.textContent = line.breakAfter;
      fragment.append(hardBreak);
    }
    else if (index < lines.length - 1) fragment.append(doc.createElement("br"));
  });
  element.replaceChildren(fragment);
};

const sameLines = (previous: WrappedLine[] | undefined, next: WrappedLine[]) => previous?.length === next.length && previous.every((line, index) => line.text === next[index]?.text && line.breakAfter === next[index]?.breakAfter);

export const mountElement = (element: HTMLElement, initial: MountKowrapOptions): KowrapController => {
  if (initial.inline) {
    const fallback = mountFallbackStyles(element, initial.breakLongWords !== false);
    try {
      const controller = mountInline(element, initial);
      let active = true;
      return { ...controller, update: (next) => { if (!active) return; if (!next.inline) throw new TypeError("Cannot change inline mode"); fallback.update(next.breakLongWords !== false); controller.update(next); }, destroy: () => { if (!active) return; active = false; try { controller.destroy(); } finally { fallback.destroy(); } } };
    } catch (error) {
      fallback.destroy();
      throw error;
    }
  }
  const initialLines = manualLines(initial.text, initial.forcedBreaks);
  const fallback = mountFallbackStyles(element, initial.breakLongWords !== false);
  let options = initial;
  let previousLines: WrappedLine[] | undefined;
  let active = true;
  const render = (lines: WrappedLine[]) => {
    if (!sameLines(previousLines, lines)) renderLines(element, lines);
    previousLines = lines;
  };
  render(initialLines);
  const observer = observeKowrap(element, initial, ({ lines }) => render(lines));
  return {
    update: (next) => {
      if (!active) return;
      if (next.inline) throw new TypeError("Cannot change inline mode");
      manualLines(next.text, next.forcedBreaks);
      options = next;
      fallback.update(options.breakLongWords !== false);
      observer.update(next);
    },
    refresh: observer.refresh,
    destroy: () => {
      if (!active) return;
      active = false;
      observer.destroy();
      fallback.destroy();
      element.textContent = options.text;
      previousLines = undefined;
      options = { text: "" };
    },
  };
};

export const mountKowrap = (element: HTMLElement, initial: MountKowrapOptions): KowrapController => {
  const release = claimExplicit(element);
  try {
    const controller = mountElement(element, initial);
    return { ...controller, destroy: () => { try { controller.destroy(); } finally { release(); } } };
  } catch (error) {
    release();
    throw error;
  }
};
