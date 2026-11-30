import type { JuliyaDiagnosticCallback, JuliyaRuntimeDiagnostic } from "./types.js";

export const emitDiagnostic = (callback: JuliyaDiagnosticCallback, event: JuliyaRuntimeDiagnostic) => {
  try { callback(event); } catch { /* Diagnostic observers must not interrupt wrapping. */ }
};
