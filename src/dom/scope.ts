import { parseConfig, resolveJuliyaDefaults, resolveJuliyaRules } from "../core/config.js";
import type { JuliyaConfig, JuliyaDefaults } from "../core/config.js";
import { mountElement } from "./render.js";
import { claimScoped, isExplicitlyManaged, isScopeManaged, releaseScoped } from "./ownership.js";
import type { JuliyaRuntimeDiagnostic, KowrapController } from "./types.js";

export type JuliyaOptionSource = "library" | "scope" | "rule" | "css" | "attribute";
export type JuliyaOptionSources = Record<keyof JuliyaDefaults, JuliyaOptionSource>;

export interface JuliyaScopeDecision {
  status: "mounted" | "updated" | "skipped" | "unmounted";
  reason?: "excluded" | "nested-scope" | "managed" | "unsupported-markup" | "empty" | "no-longer-matches" | "destroyed" | "ownership-transferred";
  options?: JuliyaDefaults;
  sources?: JuliyaOptionSources;
  resolvedOptions?: Required<JuliyaDefaults>;
}

export interface JuliyaScopeDiagnostics {
  onDecision: (element: HTMLElement, decision: JuliyaScopeDecision) => void;
  onDiagnostic?: (element: HTMLElement, event: JuliyaRuntimeDiagnostic) => void;
}

export interface JuliyaScopeController {
  refresh: () => void;
  update: (config: JuliyaConfig) => void;
  destroy: () => void;
}

const hardExclusions = "pre,button,input,select,textarea,option,script,style,svg,math,[contenteditable]:not([contenteditable='false']),[data-juliya-ignore],[data-juliya-managed]";
const blockDescendants = "address,article,aside,blockquote,div,dl,fieldset,figure,footer,form,h1,h2,h3,h4,h5,h6,header,hr,main,nav,ol,p,section,table,ul";
const scopes = new Map<HTMLElement, JuliyaScopeController>();

const closestScope = (element: HTMLElement | null) => {
  for (let current = element; current; current = current.parentElement) {
    const scope = scopes.get(current);
    if (scope) return scope;
  }
  return undefined;
};

const validateSelectors = (root: HTMLElement, config: JuliyaConfig) => {
  for (const selector of [...(config.include ?? []), ...(config.exclude ?? []), ...(config.rules ?? []).map(rule => rule.selector)]) {
    try { root.matches(selector); } catch { throw new TypeError(`Invalid Juliya selector: ${selector}`); }
  }
};

const parseElementOptions = (locale: string | null, strategy: string | null, breakLongWords: string | null): JuliyaDefaults => {
  const result: JuliyaDefaults = {};
  if (locale === "ko" || locale === "en" || locale === "ja" || locale === "zh" || locale === "zh-Hans") result.locale = locale;
  if (strategy === "balanced" || strategy === "greedy") result.strategy = strategy;
  if (breakLongWords === "true" || breakLongWords === "false") result.breakLongWords = breakLongWords === "true";
  return result;
};

const attributes = (element: HTMLElement) => parseElementOptions(element.getAttribute("data-juliya-locale"), element.getAttribute("data-juliya-strategy"), element.getAttribute("data-juliya-break-long-words"));

const optionSources = (config: JuliyaConfig, element: HTMLElement, css: JuliyaDefaults, data: JuliyaDefaults): JuliyaOptionSources => {
  const sources: JuliyaOptionSources = { locale: "library", strategy: "library", breakLongWords: "library" };
  const apply = (layer: JuliyaDefaults, source: JuliyaOptionSource) => {
    for (const key of ["locale", "strategy", "breakLongWords"] as const) if (layer[key] !== undefined) sources[key] = source;
  };
  apply(config, "scope");
  for (const rule of config.rules ?? []) if (element.matches(rule.selector)) apply(rule, "rule");
  apply(css, "css");
  apply(data, "attribute");
  return sources;
};

const resolvedOptions = (options: JuliyaDefaults): Required<JuliyaDefaults> => ({ locale: options.locale ?? "ko", strategy: options.strategy ?? "balanced", breakLongWords: options.breakLongWords !== false });

const cssOptions = (element: HTMLElement): JuliyaDefaults => {
  const style = element.ownerDocument.defaultView?.getComputedStyle(element);
  return parseElementOptions(style?.getPropertyValue("--juliya-locale").trim() ?? null, style?.getPropertyValue("--juliya-strategy").trim() ?? null, style?.getPropertyValue("--juliya-break-long-words").trim() ?? null);
};

export const mountJuliyaScope = (root: HTMLElement, initial: JuliyaConfig = {}, diagnostics?: JuliyaScopeDiagnostics): JuliyaScopeController => {
  if (scopes.has(root)) throw new TypeError("A Juliya scope is already mounted on this root");
  let config = parseConfig(initial);
  validateSelectors(root, config);
  const mounted = new Map<HTMLElement, { controller: KowrapController; key: string; sourceKey?: string }>();
  let active = true;
  let refreshing = false;
  let pending = false;
  let pendingFrame: number | undefined;
  let generation = 0;
  let observer: MutationObserver | undefined;
  const parent = closestScope(root.parentElement);
  const view = root.ownerDocument.defaultView;
  const emit = diagnostics && ((element: HTMLElement, decision: JuliyaScopeDecision) => {
    try { diagnostics.onDecision(element, decision); } catch { /* Diagnostic observers must not interrupt wrapping. */ }
  });

  const detach = (element: HTMLElement, reason: JuliyaScopeDecision["reason"] = "no-longer-matches") => {
    const item = mounted.get(element);
    if (!item) return;
    mounted.delete(element);
    releaseScoped(element);
    item.controller.destroy();
    emit?.(element, { status: "unmounted", reason });
  };

  const refresh = () => {
    if (!active || refreshing) return;
    refreshing = true;
    try {
      const include = ["[data-juliya]", ...(config.include ?? [])].join(",");
      const exclude = [...(config.exclude ?? []), hardExclusions].join(",");
      const elements = [...(root.matches(include) ? [root] : []), ...Array.from(root.querySelectorAll<HTMLElement>(include))];
      const wanted = new Set(elements.filter(element => {
        const reason = element.namespaceURI !== "http://www.w3.org/1999/xhtml" || element.querySelector(exclude + "," + blockDescendants) ? "unsupported-markup"
          : (closestScope(element) !== controller || [...scopes.keys()].some(nested => nested !== root && element.contains(nested))) ? "nested-scope"
          : element.closest(exclude + ",code") ? "excluded"
          : isExplicitlyManaged(element) || (isScopeManaged(element) && !mounted.has(element)) ? "managed"
          : !element.textContent?.trim() ? "empty" : undefined;
        if (reason) emit?.(element, { status: "skipped", reason });
        return !reason;
      }));
      for (const element of [...wanted]) {
        for (let ancestor = element.parentElement; ancestor && root.contains(ancestor); ancestor = ancestor.parentElement) wanted.delete(ancestor);
      }
      if (!active) return;
      for (const element of mounted.keys()) {
        if (!active) return;
        if (!wanted.has(element)) detach(element);
      }
      for (const element of wanted) {
        if (!active) return;
        const css = cssOptions(element);
        const data = attributes(element);
        const options = resolveJuliyaDefaults(resolveJuliyaRules(config, selector => element.matches(selector)), css, data);
        const key = JSON.stringify(options);
        const sources = emit ? optionSources(config, element, css, data) : undefined;
        const sourceKey = sources ? JSON.stringify(sources) : undefined;
        const item = mounted.get(element);
        if (item) {
          if (item.key !== key) {
            item.key = key;
            item.sourceKey = sourceKey;
            const onDiagnostic = diagnostics?.onDiagnostic ? (event: JuliyaRuntimeDiagnostic) => diagnostics.onDiagnostic?.(element, event) : undefined;
            item.controller.update({ inline: true, protectInlineCode: true, ...options, onDiagnostic });
            if (active) emit?.(element, { status: "updated", options, sources, resolvedOptions: resolvedOptions(options) });
          } else if (emit && item.sourceKey !== sourceKey) {
            item.sourceKey = sourceKey;
            emit(element, { status: "updated", options, sources, resolvedOptions: resolvedOptions(options) });
          }
          continue;
        }
        if (!claimScoped(element, () => detach(element, "ownership-transferred"))) continue;
        try {
          const onDiagnostic = diagnostics?.onDiagnostic ? (event: JuliyaRuntimeDiagnostic) => diagnostics.onDiagnostic?.(element, event) : undefined;
          const mountedController = mountElement(element, { inline: true, protectInlineCode: true, ...options, onDiagnostic });
          if (!active) { mountedController.destroy(); releaseScoped(element); return; }
          mounted.set(element, { controller: mountedController, key, sourceKey });
          emit?.(element, { status: "mounted", options, sources, resolvedOptions: resolvedOptions(options) });
        }
        catch (error) { releaseScoped(element); throw error; }
      }
    } finally {
      observer?.takeRecords();
      refreshing = false;
    }
  };

  const cancelPending = () => {
    generation++;
    if (pendingFrame !== undefined) view?.cancelAnimationFrame(pendingFrame);
    pendingFrame = undefined;
    pending = false;
  };
  const schedule = (immediate = false) => {
    if (!active) return;
    const useFrame = !immediate && !!view?.requestAnimationFrame && root.ownerDocument.visibilityState !== "hidden";
    if (pending) {
      if (pendingFrame === undefined || useFrame) return;
      cancelPending();
    }
    pending = true;
    const scheduled = ++generation;
    const flush = () => {
      if (scheduled !== generation) return;
      pendingFrame = undefined;
      pending = false;
      refresh();
    };
    // Coalesce mutations from independently scheduled paragraph layouts into one scan.
    if (useFrame && view) pendingFrame = view.requestAnimationFrame(flush);
    else queueMicrotask(flush);
  };

  const belongsToMounted = (target: Node) => {
    for (let element = target.nodeType === 1 ? target as HTMLElement : target.parentElement; element && root.contains(element); element = element.parentElement) {
      if (mounted.has(element)) return true;
    }
    return false;
  };
  const isLayoutMutation = (record: MutationRecord) => {
    if (record.type === "characterData" && !root.contains(record.target)) return true;
    if (!belongsToMounted(record.target) || record.type === "attributes") return false;
    return record.type === "characterData" || [...record.addedNodes, ...record.removedNodes].every(node => node.nodeType === 3 || (node.nodeType === 1 && (node as Element).matches("br[data-kowrap-break]")));
  };
  const onResize = () => schedule();
  const onVisibilityChange = () => {
    if (root.ownerDocument.visibilityState === "hidden" && pendingFrame !== undefined) schedule(true);
  };

  const controller: JuliyaScopeController = {
    refresh: () => { cancelPending(); refresh(); for (const item of mounted.values()) item.controller.refresh(); },
    update: next => {
      if (!active) return;
      const validated = parseConfig(next);
      validateSelectors(root, validated);
      config = validated;
      cancelPending();
      refresh();
    },
    destroy: () => {
      if (!active) return;
      active = false;
      cancelPending();
      observer?.disconnect();
      view?.removeEventListener("resize", onResize);
      root.ownerDocument.removeEventListener("visibilitychange", onVisibilityChange);
      for (const element of mounted.keys()) detach(element, "destroyed");
      scopes.delete(root);
      closestScope(root.parentElement)?.refresh();
    },
  };

  scopes.set(root, controller);
  try {
    parent?.refresh();
    refresh();
    view?.addEventListener("resize", onResize);
    root.ownerDocument.addEventListener("visibilitychange", onVisibilityChange);
    const Mutation = view?.MutationObserver;
    if (Mutation) {
      observer = new Mutation(records => schedule(records.some(record => !isLayoutMutation(record))));
      observer.observe(root, { subtree: true, attributes: true, childList: true, characterData: true });
    }
  } catch (error) {
    controller.destroy();
    throw error;
  }
  return controller;
};
