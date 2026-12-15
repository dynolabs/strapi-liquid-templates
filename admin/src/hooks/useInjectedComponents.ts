import { useStrapiApp } from '@strapi/strapi/admin';

import type { TInjectedComponent, TInjectionZone } from '../extensions';
import { PLUGIN_ID } from '../pluginId';

/** Components other plugins injected into one of this plugin's zones */
export const useInjectedComponents = <P = object>(
  zone: TInjectionZone,
  block: string
): TInjectedComponent<P>[] => {
  const getPlugin = useStrapiApp('LiquidTemplates', (state) => state.getPlugin);

  return (getPlugin(PLUGIN_ID)?.getInjectedComponents(zone, block) ??
    []) as TInjectedComponent<P>[];
};
