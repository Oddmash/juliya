import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { observeKowrap } from "../../dom/observe.js";
import { claimExplicit } from "../../dom/ownership.js";
import { manualLines } from "../../core/segmentation.js";
import { fallbackAttribute, retainFallbackStyles } from "../../dom/fallback-styles.js";
import type { WrapOptions, WrappedLine } from "../../core/types.js";
import type { JuliyaDiagnosticCallback } from "../../dom/types.js";
import type { TextTag } from "./types.js";

interface LayoutOptions {
  text: string;
  locale?: WrapOptions["locale"];
  strategy: NonNullable<WrapOptions["strategy"]>;
  breakLongWords: boolean;
  forcedBreaks?: readonly number[];
  style?: CSSProperties;
  className?: string;
  tag: TextTag;
  onDiagnostic?: JuliyaDiagnosticCallback;
}

interface Layout {
  text: string;
  locale?: WrapOptions["locale"];
  strategy: LayoutOptions["strategy"];
  breakLongWords: boolean;
  breakKey: string;
  measured: boolean;
  lines: WrappedLine[];
}

const keyOf = (forcedBreaks?: readonly number[]) => forcedBreaks?.join(",") ?? "";

const matches = (layout: Layout | undefined, { text, locale, strategy, breakLongWords, forcedBreaks }: LayoutOptions) =>
  layout?.text === text && layout.locale === locale && layout.strategy === strategy && layout.breakLongWords === breakLongWords && layout.breakKey === keyOf(forcedBreaks);

const sameBreaks = (previous: WrappedLine[], next: WrappedLine[]) =>
  previous.length === next.length && previous.every((line, index) => line.end === next[index]?.end && line.width === next[index]?.width);

export const useWrapLayout = (options: LayoutOptions) => {
  const { text, locale, strategy, breakLongWords, forcedBreaks, style, className, tag, onDiagnostic } = options;
  const diagnosticRef = useRef(onDiagnostic);
  useEffect(() => { diagnosticRef.current = onDiagnostic; }, [onDiagnostic]);
  const diagnosticsEnabled = !!onDiagnostic;
  const breakKey = keyOf(forcedBreaks);
  const fallback = useMemo(() => manualLines(text, forcedBreaks), [text, breakKey]);
  const elementRef = useRef<HTMLElement | null>(null);
  const release = useRef<(() => void) | undefined>(undefined);
  const ref = useCallback((element: HTMLElement | null) => {
    if (elementRef.current === element) return;
    release.current?.();
    elementRef.current = element;
    release.current = element ? claimExplicit(element) : undefined;
  }, []);
  const [layout, setLayout] = useState<Layout>();

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;
    const releaseFallback = element.hasAttribute(fallbackAttribute) ? retainFallbackStyles(element.ownerDocument) : undefined;
    const controller = observeKowrap(element, { text, locale, strategy, breakLongWords, forcedBreaks, onDiagnostic: diagnosticsEnabled ? event => diagnosticRef.current?.(event) : undefined }, ({ lines, measured }) => {
      setLayout((previous) => matches(previous, { text, locale, strategy, breakLongWords, forcedBreaks, tag }) && previous!.measured === measured && sameBreaks(previous!.lines, lines)
        ? previous : { text, locale, strategy, breakLongWords, breakKey, measured, lines });
    });
    return () => { controller.destroy(); releaseFallback?.(); };
  }, [text, locale, strategy, breakLongWords, breakKey, style, className, tag, diagnosticsEnabled]);

  const current = matches(layout, options) ? layout : undefined;
  return { ref, lines: current?.lines ?? fallback, measured: current?.measured ?? false };
};
