import type { WrapOptions, WrappedLine, WrapDiagnostics, WrapLocale } from "../core/types.js";

export interface KowrapOptions extends Pick<WrapOptions, "strategy" | "breakLongWords" | "forcedBreaks" | "locale"> {
  text: string;
  inline?: false;
  onDiagnostic?: JuliyaDiagnosticCallback;
}

export interface InlineKowrapOptions extends Pick<WrapOptions, "strategy" | "breakLongWords" | "forcedBreaks" | "locale"> {
  inline: true;
  text?: never;
  protectInlineCode?: boolean;
  onDiagnostic?: JuliyaDiagnosticCallback;
}

export type MountKowrapOptions = KowrapOptions | InlineKowrapOptions;

export interface KowrapController {
  update: (options: MountKowrapOptions) => void;
  refresh: () => void;
  destroy: () => void;
  restore?: () => void;
}

export interface KowrapLayout {
  lines: WrappedLine[];
  measured: boolean;
}

export type JuliyaMeasurementCause = "initial" | "refresh" | "resize" | "window-resize" | "font";

export interface JuliyaMeasurementDiagnostic {
  phase: "measurement";
  cause: JuliyaMeasurementCause;
  status: "ready" | "unchanged" | "unavailable";
  width?: number;
  measureCache: "created" | "reused" | "unavailable";
  reason?: "no-window" | "nonpositive-width" | "measurement-error";
  durationMs: number;
}

export interface JuliyaWrappingDiagnostic {
  phase: "wrapping";
  status: "computed" | "reused" | "fallback";
  locale: WrapLocale;
  strategy: NonNullable<WrapOptions["strategy"]>;
  width?: number;
  reason?: "measurement-unavailable" | "protected-inline-code";
  /** Planned line diagnostics for new computations, not cached results or actual DOM line counts. */
  plan?: WrapDiagnostics;
}

export type JuliyaRuntimeDiagnostic = JuliyaMeasurementDiagnostic | JuliyaWrappingDiagnostic;
export type JuliyaDiagnosticCallback = (event: JuliyaRuntimeDiagnostic) => void;
