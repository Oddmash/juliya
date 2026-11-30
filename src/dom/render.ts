import { manualLines } from "../core/segmentation.js";
import type { WrappedLine } from "../core/types.js";
import { observeKowrap } from "./observe.js";
import type { KowrapController, MountKowrapOptions } from "./types.js";
import { mountInline } from "./inline.js";
import { claimExplicit } from "./ownership.js";

const wrapStyles = {
  whiteSpace: "pre-wrap",
  wordBreak: "keep-all",
  overflowWrap: "anywhere",
} as const;

const captureStyles = (element: HTMLElement) => {
  const originalStyle = element.getAttribute("style");
  const originalCssText = element.style.cssText;
  const names = ["white-space", "word-break", "overflow-wrap"];
  const entries = names.map(name => ({ name, value: element.style.getPropertyValue(name), priority: element.style.getPropertyPriority(name) }));
  return () => {
    // The caller may already have replaced all wrapping styles with its own attribute.
    if (element.style.cssText === originalCssText) return;
    for (const { name, value, priority } of entries) {
      if (value) element.style.setProperty(name, value, priority);
      else element.style.removeProperty(name);
    }
    if (element.style.cssText === originalCssText) {
      // Flush pending CSSOM serialization before removing an originally absent attribute.
      element.setAttribute("style", originalStyle ?? "");
      if (originalStyle === null) element.removeAttribute("style");
    }
  };
};

const renderLines = (element: HTMLElement, lines: WrappedLine[]) => {
  const doc = element.ownerDocument;
  const fragment = doc.createDocumentFragment();
  lines.forEach((line, index) => {
    fragment.append(doc.createTextNode(line.text));
    if (line.breakAfter) fragment.append(doc.createTextNode(line.breakAfter));
    else if (index < lines.length - 1) fragment.append(doc.createElement("br"));
  });
  element.replaceChildren(fragment);
};

const sameLines = (previous: WrappedLine[] | undefined, next: WrappedLine[]) => previous?.length === next.length && previous.every((line, index) => line.text === next[index]?.text && line.breakAfter === next[index]?.breakAfter);

export const mountElement = (element: HTMLElement, initial: MountKowrapOptions): KowrapController => {
  if (initial.inline) {
    const restoreStyles = captureStyles(element);
    Object.assign(element.style, wrapStyles, { overflowWrap: initial.breakLongWords === false ? "normal" : "anywhere" });
    const controller = mountInline(element, initial);
    let active = true;
    return { ...controller, update: (next) => { if (!active) return; if (!next.inline) throw new TypeError("Cannot change inline mode"); element.style.overflowWrap = next.breakLongWords === false ? "normal" : "anywhere"; controller.update(next); }, destroy: () => { if (!active) return; active = false; controller.destroy(); restoreStyles(); } };
  }
  const initialLines = manualLines(initial.text, initial.forcedBreaks);
  const style = element.style;
  const restoreStyles = captureStyles(element);
  let options = initial;
  let previousLines: WrappedLine[] | undefined;
  let active = true;
  const applyStyles = () => Object.assign(style, wrapStyles, { overflowWrap: options.breakLongWords === false ? "normal" : "anywhere" });
  const render = (lines: WrappedLine[]) => {
    if (!sameLines(previousLines, lines)) renderLines(element, lines);
    previousLines = lines;
  };
  applyStyles();
  render(initialLines);
  const observer = observeKowrap(element, initial, ({ lines }) => render(lines));
  return {
    update: (next) => {
      if (!active) return;
      if (next.inline) throw new TypeError("Cannot change inline mode");
      manualLines(next.text, next.forcedBreaks);
      options = next;
      applyStyles();
      observer.update(next);
    },
    refresh: observer.refresh,
    destroy: () => {
      if (!active) return;
      active = false;
      observer.destroy();
      restoreStyles();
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
