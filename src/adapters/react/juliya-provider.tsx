"use client";

import { createContext, useContext, useMemo } from "react";
import type { ReactNode } from "react";
import { resolveJuliyaDefaults, parseConfig } from "../../core/config.js";
import type { JuliyaConfig, JuliyaDefaults } from "../../core/config.js";

export interface JuliyaProviderProps extends JuliyaDefaults {
  config?: JuliyaConfig;
  children: ReactNode;
}

const DefaultsContext = createContext<JuliyaConfig>({});

const mergeConfig = (inherited: JuliyaConfig, local: JuliyaConfig | undefined, overrides?: JuliyaDefaults): JuliyaConfig => ({
  ...resolveJuliyaDefaults(inherited, local, overrides),
  include: local?.include ?? inherited.include,
  exclude: [...(inherited.exclude ?? []), ...(local?.exclude ?? [])],
  rules: [...(inherited.rules ?? []), ...(local?.rules ?? [])],
});

export const useJuliyaConfig = (config?: JuliyaConfig) => {
  const inherited = useContext(DefaultsContext);
  return useMemo(() => mergeConfig(inherited, config && parseConfig(config)), [inherited, config]);
};

export const useJuliyaDefaults = (options: JuliyaDefaults = {}) => {
  const inherited = useContext(DefaultsContext);
  return resolveJuliyaDefaults(inherited, options);
};

export const JuliyaProvider = ({ locale, strategy, breakLongWords, config, children }: JuliyaProviderProps) => {
  const inherited = useContext(DefaultsContext);
  const resolved = useMemo(() => mergeConfig(inherited, config && parseConfig(config), { locale, strategy, breakLongWords }), [inherited, config, locale, strategy, breakLongWords]);
  return <DefaultsContext.Provider value={resolved}>{children}</DefaultsContext.Provider>;
};
