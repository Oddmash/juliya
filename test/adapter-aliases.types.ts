import type { JuliyaController, KowrapController, JuliyaOptions, KowrapOptions, MountJuliyaOptions, MountKowrapOptions, InlineJuliyaOptions, InlineKowrapOptions, JuliyaLayout, KowrapLayout } from "@oddmash/juliya/dom";
import type { JuliyaOptions as VueOptions, KowrapOptions as VueLegacyOptions } from "@oddmash/juliya/vue";
import type { MountJuliyaOptions as SvelteOptions, MountKowrapOptions as SvelteLegacyOptions } from "@oddmash/juliya/svelte";

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Assert<T extends true> = T;

export type AdapterAliasContract = [
  Assert<Equal<JuliyaController, KowrapController>>,
  Assert<Equal<JuliyaOptions, KowrapOptions>>,
  Assert<Equal<MountJuliyaOptions, MountKowrapOptions>>,
  Assert<Equal<InlineJuliyaOptions, InlineKowrapOptions>>,
  Assert<Equal<JuliyaLayout, KowrapLayout>>,
  Assert<Equal<VueOptions, VueLegacyOptions>>,
  Assert<Equal<SvelteOptions, SvelteLegacyOptions>>,
];
