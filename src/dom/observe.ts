import { manualLines } from "../core/segmentation.js";
import { wrap, wrapWithDiagnostics } from "../core/wrap.js";
import { emitDiagnostic } from "./diagnostics.js";
import { observeElementLayout } from "./observe-element.js";
import type { KowrapController, KowrapLayout, KowrapOptions } from "./types.js";

export const observeKowrap = (element: HTMLElement, initial: KowrapOptions, onLayout: (layout: KowrapLayout) => void): KowrapController => {
  if (initial.inline) throw new TypeError("Use mountKowrap for inline content");
  let options = initial;
  let active = true;
  let fallback = manualLines(options.text, options.forcedBreaks);
  const observer = observeElementLayout(element, (measurement) => {
    const diagnostic = options.onDiagnostic;
    if (!measurement) {
      onLayout({ lines: fallback, measured: false });
      if (active && diagnostic) emitDiagnostic(diagnostic, { phase: "wrapping", status: "fallback", reason: "measurement-unavailable", locale: options.locale ?? "ko", strategy: options.strategy ?? "balanced" });
      return;
    }
    const wrapOptions = { ...options, ...measurement };
    if (diagnostic) {
      const result = wrapWithDiagnostics(options.text, wrapOptions);
      onLayout({ lines: result.lines, measured: true });
      if (active) emitDiagnostic(diagnostic, { phase: "wrapping", status: "computed", locale: result.diagnostics.locale, strategy: result.diagnostics.strategy, width: measurement.width, plan: result.diagnostics });
    } else onLayout({ lines: wrap(options.text, wrapOptions), measured: true });
  }, true, () => options.onDiagnostic);
  return {
    update: (next) => {
      if (!active) return;
      if (next.inline) throw new TypeError("Use mountKowrap for inline content");
      fallback = manualLines(next.text, next.forcedBreaks);
      options = next;
      observer.refresh();
    },
    refresh: () => { if (active) observer.refresh(); },
    destroy: () => {
      if (!active) return;
      active = false;
      observer.destroy();
      fallback = [];
      options = { text: "" };
    },
  };
};

