import { mountKowrap } from "../../dom/render.js";
import { mountJuliyaScope } from "../../dom/scope.js";
import type { JuliyaScopeController } from "../../dom/scope.js";
import type { JuliyaConfig } from "../../core/config.js";
import type { KowrapController, MountKowrapOptions } from "../../dom/types.js";

interface Binding {
  value: MountKowrapOptions;
}

const mounted = new WeakMap<HTMLElement, KowrapController>();

export const kowrapDirective = {
  mounted: (element: HTMLElement, binding: Binding) => {
    mounted.get(element)?.destroy();
    mounted.set(element, mountKowrap(element, binding.value));
  },
  updated: (element: HTMLElement, binding: Binding) => mounted.get(element)?.update(binding.value),
  beforeUpdate: (element: HTMLElement) => mounted.get(element)?.restore?.(),
  beforeUnmount: (element: HTMLElement) => {
    mounted.get(element)?.destroy();
    mounted.delete(element);
  },
};

export type { KowrapOptions, InlineKowrapOptions, MountKowrapOptions } from "../../dom/types.js";

export const juliyaDirective = kowrapDirective;
export type { KowrapOptions as JuliyaOptions, InlineKowrapOptions as InlineJuliyaOptions, MountKowrapOptions as MountJuliyaOptions } from "../../dom/types.js";

interface ScopeBinding { value: JuliyaConfig; }
const mountedScopes = new WeakMap<HTMLElement, JuliyaScopeController>();

const mountScope = (element: HTMLElement, binding: ScopeBinding) => {
  mountedScopes.get(element)?.destroy();
  mountedScopes.set(element, mountJuliyaScope(element, binding.value));
};

const destroyScope = (element: HTMLElement) => {
  mountedScopes.get(element)?.destroy();
  mountedScopes.delete(element);
};

export const juliyaScopeDirective = {
  mounted: mountScope,
  beforeUpdate: destroyScope,
  updated: mountScope,
  beforeUnmount: destroyScope,
};
export type { JuliyaConfig } from "../../core/config.js";
