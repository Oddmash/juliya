export const fallbackAttribute = "data-juliya-fallback";

const sheets = new WeakMap<Document, { element: HTMLStyleElement; references: number }>();

export const fallbackValue = (kind: "react" | "dom", breakLongWords: boolean) =>
  breakLongWords ? kind : `${kind}-no-break`;

export const retainFallbackStyles = (document: Document) => {
  let sheet = sheets.get(document);
  if (!sheet) {
    const element = document.createElement("style");
    element.setAttribute("data-juliya-fallback-styles", "");
    const rules = `
:where([data-juliya-fallback]) { white-space: pre-wrap; word-break: keep-all; overflow-wrap: anywhere; }
:where([data-juliya-fallback="react"], [data-juliya-fallback="react-no-break"]) { display: block; text-wrap: pretty; }
:where([data-juliya-fallback="react-no-break"], [data-juliya-fallback="dom-no-break"]) { overflow-wrap: normal; }
`;
    // A first, low-priority layer also yields to layered consumer CSS.
    const view = document.defaultView;
    const layered = view?.CSSLayerBlockRule && view.CSS?.supports("selector(:where(*))");
    element.textContent = layered ? `@layer juliya-fallback {${rules}}` : rules;
    (document.head ?? document.documentElement).prepend(element);
    sheet = { element, references: 0 };
    sheets.set(document, sheet);
  }
  sheet.references++;
  let active = true;
  return () => {
    if (!active) return;
    active = false;
    if (--sheet.references === 0) {
      sheet.element.remove();
      sheets.delete(document);
    }
  };
};

export const mountFallbackStyles = (element: HTMLElement, breakLongWords: boolean) => {
  const original = element.getAttribute(fallbackAttribute);
  const release = retainFallbackStyles(element.ownerDocument);
  const update = (next: boolean) => {
    const value = fallbackValue("dom", next);
    if (element.getAttribute(fallbackAttribute) !== value) element.setAttribute(fallbackAttribute, value);
  };
  update(breakLongWords);
  return {
    update,
    destroy: () => {
      if (original === null) element.removeAttribute(fallbackAttribute);
      else element.setAttribute(fallbackAttribute, original);
      release();
    },
  };
};
