import type { Core } from '@strapi/strapi';
import { errors } from '@strapi/utils';

import { LIQUID_BASE_TEMPLATE_UID, PLUGIN_ID } from '../utils/constants';
import {
  renderString,
  renderTemplate,
  type TBaseTemplate,
  type TRenderOptions,
} from '../utils/render';
import type { TExtensionsService } from './extensions';

const CORE_TEMPLATE_MAPPER = {
  email_confirmation: {
    referenceId: 'email-confirmation',
    name: 'Email confirmation',
  },
  reset_password: {
    referenceId: 'reset-password',
    name: 'Reset password',
  },
} as const;

type TCoreTemplateKey = keyof typeof CORE_TEMPLATE_MAPPER;

type TCoreTemplateOptions = {
  object?: string;
  message?: string;
  bodyHtml?: string;
  sampleData?: string | null;
  baseTemplateId?: number | null;
  /** @deprecated Older versions stored a copy of the base template here */
  baseTemplate?: { id?: number } | null;
  [key: string]: unknown;
};

type TCoreTemplateUpdate = {
  subject?: string | null;
  bodyHtml: string;
  sampleData?: string | null;
  baseTemplate?: number | string | null;
};

/**
 * Variables users-permissions passes to its email templates. In a core template,
 * `{{ URL }}`, `{{ USER.email }}`… are kept for users-permissions to fill in
 * (as `<%= URL %>`), and the rest of the Liquid is rendered when the template is saved.
 */
const CORE_VARIABLE_OUTPUT =
  /{{-?\s*((?:URL|SERVER_URL|ADMIN_URL|USER|CODE|TOKEN)(?:\.[A-Za-z_$][\w$]*)*)\s*-?}}/g;
const LODASH_OUTPUT = /(?:<|&#x3C;)%=\s*([\s\S]+?)\s*%(?:>|&#x3E;)/g;

const toLodashVariables = (value: string) => value.replace(CORE_VARIABLE_OUTPUT, '<%= $1 %>');
const toLiquidVariables = (value: string) => value.replace(LODASH_OUTPUT, '{{ $1 }}');

const isCoreTemplateKey = (key: string): key is TCoreTemplateKey => key in CORE_TEMPLATE_MAPPER;

const getBaseTemplateId = (options: TCoreTemplateOptions) =>
  options.baseTemplateId ?? options.baseTemplate?.id ?? null;

const coreTemplate = ({ strapi }: { strapi: Core.Strapi }) => {
  const getStore = () =>
    strapi.store({
      environment: '',
      type: 'plugin',
      name: 'users-permissions',
    });

  const getEmailTemplates = async () =>
    ((await getStore().get({ key: 'email' })) ?? {}) as Record<
      string,
      { options?: TCoreTemplateOptions; [key: string]: unknown }
    >;

  const findBaseTemplate = async (id?: number | string | null) => {
    if (id === undefined || id === null || id === '') return null;
    return strapi.db.query(LIQUID_BASE_TEMPLATE_UID).findOne({ where: { id } });
  };

  const extensions = (): TExtensionsService =>
    strapi.plugin(PLUGIN_ID).service('extensions') as TExtensionsService;

  const renderMessage = (
    bodyHtml: string,
    baseTemplate: TBaseTemplate | null,
    options: TRenderOptions
  ) =>
    renderTemplate({
      template: toLodashVariables(bodyHtml),
      baseTemplate: baseTemplate
        ? { ...baseTemplate, bodyHtml: toLodashVariables(baseTemplate.bodyHtml ?? '') }
        : null,
      ...options,
    });

  const renderSubject = async (subject: string, options: TRenderOptions) =>
    (await renderString(toLodashVariables(subject), {}, options)).trim();

  type TCoreTemplates = Awaited<ReturnType<typeof getEmailTemplates>>;

  /**
   * Re-renders one core template's stored message from its Liquid body, in place.
   * Returns false when the key has no template.
   */
  const rerender = async (
    key: TCoreTemplateKey,
    coreTemplates: TCoreTemplates,
    baseTemplate: TBaseTemplate | null,
    options: TRenderOptions
  ) => {
    const coreTemplate = coreTemplates[key];
    if (!coreTemplate) return false;

    const { baseTemplate: _legacyCopy, ...templateOptions } = coreTemplate.options ?? {};
    const bodyHtml = templateOptions.bodyHtml ?? toLiquidVariables(templateOptions.message ?? '');

    coreTemplates[key] = {
      ...coreTemplate,
      options: {
        ...templateOptions,
        message: await renderMessage(bodyHtml, baseTemplate, options),
        baseTemplateId: (baseTemplate as { id?: number } | null)?.id ?? null,
      },
    };
    return true;
  };

  return {
    async findOne(key: string) {
      if (!isCoreTemplateKey(key)) return null;

      const coreTemplates = await getEmailTemplates();
      const coreTemplate = coreTemplates[key];

      if (!coreTemplate) return null;

      const options = coreTemplate.options ?? {};

      return {
        default: coreTemplate,
        referenceId: CORE_TEMPLATE_MAPPER[key].referenceId,
        name: CORE_TEMPLATE_MAPPER[key].name,
        subject: toLiquidVariables(options.object ?? ''),
        bodyHtml: options.bodyHtml ?? toLiquidVariables(options.message ?? ''),
        sampleData: options.sampleData ?? '',
        baseTemplate: await findBaseTemplate(getBaseTemplateId(options)),
      };
    },

    async update(key: string, data: TCoreTemplateUpdate) {
      const coreTemplates = await getEmailTemplates();

      if (!isCoreTemplateKey(key) || !coreTemplates[key]) {
        throw new errors.NotFoundError('Core template not found');
      }

      const baseTemplate = await findBaseTemplate(data.baseTemplate);
      if (data.baseTemplate && !baseTemplate) {
        throw new errors.ValidationError('Base template not found');
      }

      const { baseTemplate: _legacyCopy, ...options } = coreTemplates[key].options ?? {};
      const renderOptions = await extensions().getRenderOptions();

      await getStore().set({
        key: 'email',
        value: {
          ...coreTemplates,
          [key]: {
            ...coreTemplates[key],
            options: {
              ...options,
              // An empty subject keeps the current one: users-permissions needs a subject
              object: data.subject
                ? await renderSubject(data.subject, renderOptions)
                : (options.object ?? ''),
              message: await renderMessage(data.bodyHtml, baseTemplate, renderOptions),
              bodyHtml: data.bodyHtml,
              sampleData: data.sampleData ?? null,
              baseTemplateId: baseTemplate?.id ?? null,
            },
          },
        },
      });

      const updated = await this.findOne(key);

      await extensions().emitTemplateSaved({
        type: 'core',
        action: 'update',
        referenceId: CORE_TEMPLATE_MAPPER[key].referenceId,
        record: updated ?? {},
      });

      return updated;
    },

    /**
     * Re-renders the core templates that use a base template, after it was
     * updated or deleted (a deleted base template is removed from them).
     */
    async refreshBaseTemplate(baseTemplateId: number | string) {
      const coreTemplates = await getEmailTemplates();
      const baseTemplate = await findBaseTemplate(baseTemplateId);
      const options = await extensions().getRenderOptions();
      let changed = false;

      for (const key of Object.keys(CORE_TEMPLATE_MAPPER) as TCoreTemplateKey[]) {
        const templateOptions = coreTemplates[key]?.options ?? {};
        if (String(getBaseTemplateId(templateOptions)) !== String(baseTemplateId)) continue;

        changed = (await rerender(key, coreTemplates, baseTemplate, options)) || changed;
      }

      if (changed) {
        await getStore().set({ key: 'email', value: coreTemplates });
      }
    },

    /**
     * Re-renders both core templates with their current base template and the
     * extensions' templates. Call it after templates returned by an extension's
     * `resolveTemplates` change (core templates are rendered when saved).
     * Subjects are not re-rendered: only their rendered text is stored.
     */
    async refreshAll() {
      const coreTemplates = await getEmailTemplates();
      const options = await extensions().getRenderOptions();
      let changed = false;

      for (const key of Object.keys(CORE_TEMPLATE_MAPPER) as TCoreTemplateKey[]) {
        try {
          const baseTemplate = await findBaseTemplate(
            getBaseTemplateId(coreTemplates[key]?.options ?? {})
          );
          changed = (await rerender(key, coreTemplates, baseTemplate, options)) || changed;
        } catch (error) {
          strapi.log.error(
            `[${PLUGIN_ID}] Could not refresh core template ${key}: ${(error as Error).message}`
          );
        }
      }

      if (changed) {
        await getStore().set({ key: 'email', value: coreTemplates });
      }
    },
  };
};

export { coreTemplate };
