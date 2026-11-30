"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { HTMLAttributes } from "react";
import type { JuliyaConfig } from "../../core/config.js";
import { mountJuliyaScope } from "../../dom/scope.js";
import type { JuliyaScopeController, JuliyaScopeDiagnostics } from "../../dom/scope.js";
import { useJuliyaConfig } from "./juliya-provider.js";

export const useJuliyaScope = (config?: JuliyaConfig, diagnostics?: JuliyaScopeDiagnostics) => {
  const resolved = useJuliyaConfig(config);
  const [element, setElement] = useState<HTMLElement | null>(null);
  const controller = useRef<JuliyaScopeController | undefined>(undefined);
  const latest = useRef(resolved);
  const latestDiagnostics = useRef(diagnostics);
  useEffect(() => {
    latest.current = resolved;
    latestDiagnostics.current = diagnostics;
  }, [resolved, diagnostics]);
  const decisionsEnabled = !!diagnostics;
  const runtimeDiagnosticsEnabled = !!diagnostics?.onDiagnostic;
  const ref = useCallback((next: HTMLElement | null) => { setElement(next); }, []);

  useEffect(() => {
    if (!element) return;
    const mounted = mountJuliyaScope(element, latest.current, decisionsEnabled ? {
      onDecision: (target, decision) => latestDiagnostics.current?.onDecision(target, decision),
      onDiagnostic: runtimeDiagnosticsEnabled ? (target, event) => latestDiagnostics.current?.onDiagnostic?.(target, event) : undefined,
    } : undefined);
    controller.current = mounted;
    return () => {
      mounted.destroy();
      if (controller.current === mounted) controller.current = undefined;
    };
  }, [element, decisionsEnabled, runtimeDiagnosticsEnabled]);

  useEffect(() => { controller.current?.update(resolved); }, [resolved]);

  return { ref, refresh: () => controller.current?.refresh() };
};

export interface JuliyaScopeProps extends Omit<HTMLAttributes<HTMLElement>, "children" | "dangerouslySetInnerHTML"> {
  as?: "div" | "article" | "section" | "main";
  html: string;
  config?: JuliyaConfig;
  diagnostics?: JuliyaScopeDiagnostics;
}

export const JuliyaScope = ({ as: Tag = "div", html, config, diagnostics, ...props }: JuliyaScopeProps) => {
  const { ref } = useJuliyaScope(config, diagnostics);
  return <Tag key={html} {...props} ref={ref} dangerouslySetInnerHTML={{ __html: html }} />;
};
