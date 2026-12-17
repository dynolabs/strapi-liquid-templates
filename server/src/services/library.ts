import type { Core } from '@strapi/strapi';
import { errors } from '@strapi/utils';

import type { TLibraryLayout, TLibraryTemplate } from '../extensions/types';
import { CLEAN_LAYOUT, FREE_TEMPLATES } from '../library/templates';
import { LIQUID_BASE_TEMPLATE_UID, LIQUID_TEMPLATE_UID, PLUGIN_ID } from '../utils/constants';
import { renderString, renderTemplate } from '../utils/render';
import type { TExtensionsService } from './extensions';

/** Where each core template opens in the admin */
const CORE_REFERENCE_IDS = {
  email_confirmation: 'email-confirmation',
  reset_password: 'reset-password',
} as const;

export const FREE_SOURCE = 'liquid-templates';

type TTemplateWithSource = TLibraryTemplate & { source: string };

export type TUseLibraryTemplate = {
  /** `custom` adds a custom template; `core` replaces the users-permissions email */
  target?: 'custom' | 'core';
  name?: string;
  referenceId?: string;
};

const library = ({ strapi }: { strapi: Core.Strapi }) => {
  const extensions = () => strapi.plugin(PLUGIN_ID).service('extensions') as TExtensionsService;
  const pluginService = (name: string) => strapi.plugin(PLUGIN_ID).service(name);

  /** The free templates first, then the extensions'. The first template or layout with an id wins. */
  const load = async () => {
    const contributed = await extensions().resolveLibrary();
    const layouts = new Map<string, TLibraryLayout>();
    const templates = new Map<string, TTemplateWithSource>();

    for (const layout of [CLEAN_LAYOUT, ...contributed.layouts]) {
      if (layout?.id && !layouts.has(layout.id)) layouts.set(layout.id, layout);
    }
    for (const template of [
      ...FREE_TEMPLATES.map((template) => ({ ...template, source: FREE_SOURCE })),
      ...contributed.templates,
    ]) {
      if (template?.id && !templates.has(template.id) && layouts.has(template.layout)) {
        templates.set(template.id, template);
      }
    }
    return { layouts, templates };
  };

  const find = async (id: string) => {
    const { layouts, templates } = await load();
    const template = templates.get(id);
    if (!template) throw new errors.NotFoundError('Library template not found');
    return { template, layout: layouts.get(template.layout) as TLibraryLayout };
  };

  /** The layout's base template; created the first time a template that uses it is added */
  const ensureBaseTemplate = async (layout: TLibraryLayout) => {
    const existing = await strapi.db
      .query(LIQUID_BASE_TEMPLATE_UID)
      .findOne({ where: { referenceId: layout.referenceId } });
    if (existing) return existing;

    return pluginService('liquidBaseTemplate').create({
      referenceId: layout.referenceId,
      name: `${layout.name} layout`,
      bodyHtml: layout.bodyHtml,
    });
  };

  const isTaken = async (referenceId: string) =>
    (await strapi.db.query(LIQUID_TEMPLATE_UID).findOne({ where: { referenceId } })) !== null;

  /** The suggested reference ID, or the first free one with a number added */
  const freeReferenceId = async (suggested: string) => {
    if (!(await isTaken(suggested))) return suggested;
    for (let n = 2; n < 1000; n++) {
      if (!(await isTaken(`${suggested}-${n}`))) return `${suggested}-${n}`;
    }
    throw new errors.ValidationError('Reference ID already exists');
  };

  return {
    async list() {
      const { layouts, templates } = await load();

      return [...templates.values()].map(({ bodyHtml, bodyText, sampleData, ...template }) => ({
        ...template,
        layoutName: layouts.get(template.layout)?.name ?? template.layout,
      }));
    },

    /** Renders a library template with its sample data and the brand settings */
    async preview(id: string) {
      const { template, layout } = await find(id);
      const options = await extensions().getRenderOptions();

      return {
        subject: (await renderString(template.subject, template.sampleData, options)).trim(),
        html: await renderTemplate({
          template: template.bodyHtml,
          baseTemplate: { referenceId: layout.referenceId, bodyHtml: layout.bodyHtml },
          data: template.sampleData,
          ...options,
        }),
      };
    },

    /**
     * Copies a library template into the user's templates, with its layout as a
     * base template. Returns where the copy is.
     */
    async use(id: string, { target = 'custom', name, referenceId }: TUseLibraryTemplate = {}) {
      const { template, layout } = await find(id);
      const sampleData = JSON.stringify(template.sampleData ?? {}, null, 2);

      if (target === 'core') {
        if (!template.coreTemplate) {
          throw new errors.ValidationError(
            'This template cannot replace a users-permissions email'
          );
        }
        const baseTemplate = await ensureBaseTemplate(layout);
        await pluginService('coreTemplate').update(template.coreTemplate, {
          subject: template.subject,
          bodyHtml: template.bodyHtml,
          sampleData,
          baseTemplate: baseTemplate.id,
        });
        return { type: 'core', referenceId: CORE_REFERENCE_IDS[template.coreTemplate] };
      }

      if (referenceId && (await isTaken(referenceId))) {
        throw new errors.ValidationError('Reference ID already exists');
      }
      const finalReferenceId = referenceId || (await freeReferenceId(template.referenceId));
      const baseTemplate = await ensureBaseTemplate(layout);

      const created = await pluginService('liquidTemplate').create({
        referenceId: finalReferenceId,
        name: name || template.name,
        subject: template.subject,
        bodyHtml: template.bodyHtml,
        bodyText: template.bodyText ?? null,
        sampleData,
        baseTemplate: baseTemplate.id,
      });

      return { type: 'custom', id: created.id, referenceId: finalReferenceId };
    },
  };
};

export type TLibraryService = ReturnType<typeof library>;

export { library };
