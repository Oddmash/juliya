import { mountKowrap } from "../../dom/render.js";
import { mountJuliyaScope } from "../../dom/scope.js";
import type { JuliyaConfig } from "../../core/config.js";
import type { MountKowrapOptions } from "../../dom/types.js";

export const kowrap = (element: HTMLElement, options: MountKowrapOptions) => {
  const controller = mountKowrap(element, options);
  return { update: controller.update, destroy: controller.destroy };
};

export type { KowrapOptions, InlineKowrapOptions, MountKowrapOptions } from "../../dom/types.js";

export const juliya = kowrap;
export type { KowrapOptions as JuliyaOptions, InlineKowrapOptions as InlineJuliyaOptions, MountKowrapOptions as MountJuliyaOptions } from "../../dom/types.js";

export const juliyaScope = (element: HTMLElement, config: JuliyaConfig = {}) => {
  const controller = mountJuliyaScope(element, config);
  return { update: controller.update, destroy: controller.destroy };
};
export type { JuliyaConfig } from "../../core/config.js";
