export type { Measure, TextSegment, WrapOptions, WrappedLine, WrapLocale } from "./core/types.js";
export { manualLines as splitLines, segmentSentences } from "./core/segmentation.js";
export { wrap } from "./core/wrap.js";
export type { JuliyaConfig, JuliyaDefaults, JuliyaRule } from "./core/config.js";
export { defineConfig, parseConfig, resolveJuliyaDefaults, resolveJuliyaRules } from "./core/config.js";
export type { WrapDecision, WrapDiagnostics } from "./core/types.js";
export { wrapWithDiagnostics } from "./core/wrap.js";
