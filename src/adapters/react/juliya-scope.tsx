"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { HTMLAttributes } from "react";
import type { JuliyaConfig } from "../../core/config.js";
import { mountJuliyaScope } from "../../dom/scope.js";
import type { JuliyaScopeController } from "../../dom/scope.js";
import { useJuliyaConfig } from "./juliya-provider.js";

export const useJuliyaScope = (config?: JuliyaConfig) => {
  const resolved = useJuliyaConfig(config);
  const [element, setElement] = useState<HTMLElement | null>(null);
  const controller = useRef<JuliyaScopeController | undefined>(undefined);
  const latest = useRef(resolved);
  latest.current = resolved;
  const ref = useCallback((next: HTMLElement | null) => { setElement(next); }, []);

  useEffect(() => {
    if (!element) return;
    const mounted = mountJuliyaScope(element, latest.current);
    controller.current = mounted;
    return () => {
      mounted.destroy();
      if (controller.current === mounted) controller.current = undefined;
    };
  }, [element]);

  useEffect(() => { controller.current?.update(resolved); }, [resolved]);

  return { ref, refresh: () => controller.current?.refresh() };
};

export interface JuliyaScopeProps extends Omit<HTMLAttributes<HTMLElement>, "children" | "dangerouslySetInnerHTML"> {
  as?: "div" | "article" | "section" | "main";
  html: string;
  config?: JuliyaConfig;
}

export const JuliyaScope = ({ as: Tag = "div", html, config, ...props }: JuliyaScopeProps) => {
  const { ref } = useJuliyaScope(config);
  return <Tag key={html} {...props} ref={ref} dangerouslySetInnerHTML={{ __html: html }} />;
};
