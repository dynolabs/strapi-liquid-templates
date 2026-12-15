import type { ComponentType } from 'react';

import type { TTemplateFormValues, TTemplateType } from './components/TemplateForm';

/** Version of the admin extension API (injection zones and `apis`) */
export const EXTENSIONS_API_VERSION = 1;

/**
 * Injection zones other plugins can add components to, from their admin `bootstrap`:
 * `app.getPlugin('liquid-templates')?.injectComponent('sideNav', 'links', { name, Component })`
 */
export const INJECTION_ZONES = {
  /** Rendered in the plugin's side nav, after the template links. No props. */
  sideNav: { links: [] },
  /** Rendered in the header of the edit page of a template, before Save */
  editTemplate: { actions: [] },
  /** Rendered in the header of the base and custom template lists */
  templateList: { actions: [] },
};

export type TInjectionZone = keyof typeof INJECTION_ZONES;

/** Props of components injected into `editTemplate.actions` */
export type TEditTemplateActionProps = {
  type: TTemplateType;
  /** ID in the URL: the row id, or `email-confirmation` / `reset-password` for core templates */
  templateId: string;
  referenceId?: string;
  /** Current form values, including unsaved changes */
  values: TTemplateFormValues;
};

/** Props of components injected into `templateList.actions` */
export type TTemplateListActionProps = {
  type: TTemplateType;
};

export type TInjectedComponent<P = object> = { name: string; Component: ComponentType<P> };
