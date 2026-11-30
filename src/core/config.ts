import type { WrapOptions } from "./types.js";

export type JuliyaDefaults = Pick<WrapOptions, "locale" | "strategy" | "breakLongWords">;

export interface JuliyaRule extends JuliyaDefaults {
  selector: string;
}

export interface JuliyaConfig extends JuliyaDefaults {
  $schema?: string;
  include?: readonly string[];
  exclude?: readonly string[];
  rules?: readonly JuliyaRule[];
}

const locales = ["ko", "en", "ja", "zh", "zh-Hans"];
const strategies = ["balanced", "greedy"];
const optionKeys = ["locale", "strategy", "breakLongWords"];

const fail = (path: string, message: string): never => {
  throw new TypeError(`Invalid Juliya config at ${path}: ${message}`);
};

const record = (value: unknown, path: string): Record<string, unknown> => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return fail(path, "expected an object");
  return value as Record<string, unknown>;
};

const checkKeys = (value: Record<string, unknown>, keys: readonly string[], path: string) => {
  for (const key of Object.keys(value)) if (!keys.includes(key)) fail(`${path}.${key}`, "unknown option");
};

const selector = (value: unknown, path: string): string => {
  if (typeof value !== "string" || !value.trim()) return fail(path, "expected a nonempty selector");
  return value;
};

const selectors = (value: unknown, path: string): string[] => {
  if (!Array.isArray(value)) return fail(path, "expected an array of selectors");
  return Array.from(value, (item, index) => selector(item, `${path}[${index}]`));
};

const defaults = (value: Record<string, unknown>, path: string): JuliyaDefaults => {
  const result: JuliyaDefaults = {};
  if (value.locale !== undefined) {
    if (typeof value.locale !== "string" || !locales.includes(value.locale)) fail(`${path}.locale`, "unsupported locale");
    result.locale = value.locale as JuliyaDefaults["locale"];
  }
  if (value.strategy !== undefined) {
    if (typeof value.strategy !== "string" || !strategies.includes(value.strategy)) fail(`${path}.strategy`, "unsupported strategy");
    result.strategy = value.strategy as JuliyaDefaults["strategy"];
  }
  if (value.breakLongWords !== undefined) {
    if (typeof value.breakLongWords !== "boolean") return fail(`${path}.breakLongWords`, "expected a boolean");
    result.breakLongWords = value.breakLongWords;
  }
  return result;
};

export const parseConfig = (input: unknown): JuliyaConfig => {
  const value = record(input, "$");
  checkKeys(value, [...optionKeys, "$schema", "include", "exclude", "rules"], "$");
  const result: JuliyaConfig = defaults(value, "$");
  if (value.$schema !== undefined) {
    if (typeof value.$schema !== "string") return fail("$.$schema", "expected a string");
    result.$schema = value.$schema;
  }
  if (value.include !== undefined) result.include = selectors(value.include, "$.include");
  if (value.exclude !== undefined) result.exclude = selectors(value.exclude, "$.exclude");
  if (value.rules !== undefined) {
    if (!Array.isArray(value.rules)) return fail("$.rules", "expected an array");
    result.rules = Array.from(value.rules, (item, index) => {
      const path = `$.rules[${index}]`;
      const rule = record(item, path);
      checkKeys(rule, [...optionKeys, "selector"], path);
      return { selector: selector(rule.selector, `${path}.selector`), ...defaults(rule, path) };
    });
  }
  return result;
};

export const defineConfig = (config: JuliyaConfig): JuliyaConfig => parseConfig(config);

export const resolveJuliyaDefaults = (...layers: readonly (JuliyaDefaults | undefined)[]): JuliyaDefaults => {
  const result: JuliyaDefaults = {};
  for (const layer of layers) {
    if (layer?.locale !== undefined) result.locale = layer.locale;
    if (layer?.strategy !== undefined) result.strategy = layer.strategy;
    if (layer?.breakLongWords !== undefined) result.breakLongWords = layer.breakLongWords;
  }
  return result;
};

export const resolveJuliyaRules = (config: JuliyaConfig, matches: (selector: string) => boolean): JuliyaDefaults =>
  resolveJuliyaDefaults(config, ...(config.rules?.filter(rule => matches(rule.selector)) ?? []));
