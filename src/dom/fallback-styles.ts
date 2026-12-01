export const fallbackAttribute = "data-juliya-fallback";

type StyleScope = Document | ShadowRoot;
const sheets = new WeakMap<StyleScope, { element?: HTMLStyleElement; references: number }>();

export const hardBreakAttribute = "data-juliya-hard-break";
export const fallbackRules = `
:where([data-juliya-fallback]) { white-space: pre-wrap; word-break: keep-all; overflow-wrap: anywhere; }
:where([data-juliya-fallback="react"], [data-juliya-fallback="react-no-break"]) { display: block; text-wrap: pretty; }
:where([data-juliya-fallback="react-no-break"], [data-juliya-fallback="dom-no-break"]) { overflow-wrap: normal; }
:where([data-juliya-fallback]) [data-juliya-hard-break] { white-space: pre; }
`;
export const layeredFallbackRules = `@layer juliya-fallback {${fallbackRules}}`;

export const fallbackValue = (kind: "react" | "dom", breakLongWords: boolean) =>
  breakLongWords ? kind : `${kind}-no-break`;

export const retainFallbackStyles = (target: HTMLElement) => {
  const document = target.ownerDocument;
  const root = target.getRootNode();
  const scope = root.nodeType === 11 && "host" in root ? root as ShadowRoot : document;
  let sheet = sheets.get(scope);
  if (!sheet) {
    const external = scope.querySelector('link[rel="stylesheet"][data-juliya-fallback-styles]');
    const element = external ? undefined : document.createElement("style");
    if (element) {
      element.setAttribute("data-juliya-fallback-styles", "");
      const view = document.defaultView;
      const layered = view?.CSSLayerBlockRule && view.CSS?.supports("selector(:where(*))");
      element.textContent = layered ? layeredFallbackRules : fallbackRules;
      (scope === document ? document.head ?? document.documentElement : scope).prepend(element);
    }
    sheet = { element, references: 0 };
    sheets.set(scope, sheet);
  }
  sheet.references++;
  let active = true;
  return () => {
    if (!active) return;
    active = false;
    if (--sheet.references === 0) {
      sheet.element?.remove();
      sheets.delete(scope);
    }
  };
};

export const mountFallbackStyles = (element: HTMLElement, breakLongWords: boolean) => {
  const original = element.getAttribute(fallbackAttribute);
  const release = retainFallbackStyles(element);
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
