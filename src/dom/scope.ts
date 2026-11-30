import { parseConfig, resolveJuliyaDefaults, resolveJuliyaRules } from "../core/config.js";
import type { JuliyaConfig, JuliyaDefaults } from "../core/config.js";
import { mountElement } from "./render.js";
import { claimScoped, isExplicitlyManaged, isScopeManaged, releaseScoped } from "./ownership.js";
import type { KowrapController } from "./types.js";

export interface JuliyaScopeController {
  refresh: () => void;
  update: (config: JuliyaConfig) => void;
  destroy: () => void;
}

const hardExclusions = "pre,code,button,input,select,textarea,option,script,style,svg,math,[contenteditable]:not([contenteditable='false']),[data-juliya-ignore],[data-juliya-managed]";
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

const cssOptions = (element: HTMLElement): JuliyaDefaults => {
  const style = element.ownerDocument.defaultView?.getComputedStyle(element);
  return parseElementOptions(style?.getPropertyValue("--juliya-locale").trim() ?? null, style?.getPropertyValue("--juliya-strategy").trim() ?? null, style?.getPropertyValue("--juliya-break-long-words").trim() ?? null);
};

export const mountJuliyaScope = (root: HTMLElement, initial: JuliyaConfig = {}): JuliyaScopeController => {
  if (scopes.has(root)) throw new TypeError("A Juliya scope is already mounted on this root");
  let config = parseConfig(initial);
  validateSelectors(root, config);
  const mounted = new Map<HTMLElement, { controller: KowrapController; key: string }>();
  let active = true;
  let refreshing = false;
  let pending = false;
  let observer: MutationObserver | undefined;
  const parent = closestScope(root.parentElement);
  const view = root.ownerDocument.defaultView;

  const detach = (element: HTMLElement) => {
    const item = mounted.get(element);
    if (!item) return;
    mounted.delete(element);
    releaseScoped(element);
    item.controller.destroy();
  };

  const refresh = () => {
    if (!active || refreshing) return;
    refreshing = true;
    try {
      const include = ["[data-juliya]", ...(config.include ?? [])].join(",");
      const exclude = [...(config.exclude ?? []), hardExclusions].join(",");
      const elements = [...(root.matches(include) ? [root] : []), ...Array.from(root.querySelectorAll<HTMLElement>(include))];
      const wanted = new Set(elements.filter(element =>
        element.namespaceURI === "http://www.w3.org/1999/xhtml" &&
        closestScope(element) === controller &&
        ![...scopes.keys()].some(nested => nested !== root && element.contains(nested)) &&
        !element.closest(exclude) &&
        !element.querySelector(exclude + "," + blockDescendants) &&
        !isExplicitlyManaged(element) &&
        (!isScopeManaged(element) || mounted.has(element)) &&
        Boolean(element.textContent?.trim())
      ));
      for (const element of [...wanted]) {
        for (let ancestor = element.parentElement; ancestor && root.contains(ancestor); ancestor = ancestor.parentElement) wanted.delete(ancestor);
      }
      for (const element of mounted.keys()) if (!wanted.has(element)) detach(element);
      for (const element of wanted) {
        const options = resolveJuliyaDefaults(resolveJuliyaRules(config, selector => element.matches(selector)), cssOptions(element), attributes(element));
        const key = JSON.stringify(options);
        const item = mounted.get(element);
        if (item) {
          if (item.key !== key) {
            item.key = key;
            item.controller.update({ inline: true, ...options });
          }
          continue;
        }
        if (!claimScoped(element, () => detach(element))) continue;
        try { mounted.set(element, { controller: mountElement(element, { inline: true, ...options }), key }); }
        catch (error) { releaseScoped(element); throw error; }
      }
    } finally {
      observer?.takeRecords();
      refreshing = false;
    }
  };

  const schedule = () => {
    if (pending || !active) return;
    pending = true;
    queueMicrotask(() => { pending = false; refresh(); });
  };

  const controller: JuliyaScopeController = {
    refresh: () => { refresh(); for (const item of mounted.values()) item.controller.refresh(); },
    update: next => {
      if (!active) return;
      const validated = parseConfig(next);
      validateSelectors(root, validated);
      config = validated;
      refresh();
    },
    destroy: () => {
      if (!active) return;
      active = false;
      observer?.disconnect();
      view?.removeEventListener("resize", schedule);
      for (const element of mounted.keys()) detach(element);
      scopes.delete(root);
      closestScope(root.parentElement)?.refresh();
    },
  };

  scopes.set(root, controller);
  try {
    parent?.refresh();
    refresh();
    view?.addEventListener("resize", schedule);
    const Mutation = view?.MutationObserver;
    if (Mutation) {
      observer = new Mutation(schedule);
      observer.observe(root, { subtree: true, attributes: true, childList: true, characterData: true });
    }
  } catch (error) {
    controller.destroy();
    throw error;
  }
  return controller;
};
