import type { Core } from '@strapi/strapi';
import { errors } from '@strapi/utils';

import { LIQUID_BASE_TEMPLATE_UID } from '../utils/constants';
import { renderString, renderTemplate, type TBaseTemplate } from '../utils/render';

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

  const renderMessage = (bodyHtml: string, baseTemplate: TBaseTemplate | null) =>
    renderTemplate({
      template: toLodashVariables(bodyHtml),
      baseTemplate: baseTemplate
        ? { ...baseTemplate, bodyHtml: toLodashVariables(baseTemplate.bodyHtml ?? '') }
        : null,
    });

  const renderSubject = async (subject: string) =>
    (await renderString(toLodashVariables(subject))).trim();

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

      await getStore().set({
        key: 'email',
        value: {
          ...coreTemplates,
          [key]: {
            ...coreTemplates[key],
            options: {
              ...options,
              // An empty subject keeps the current one: users-permissions needs a subject
              object: data.subject ? await renderSubject(data.subject) : (options.object ?? ''),
              message: await renderMessage(data.bodyHtml, baseTemplate),
              bodyHtml: data.bodyHtml,
              sampleData: data.sampleData ?? null,
              baseTemplateId: baseTemplate?.id ?? null,
            },
          },
        },
      });

      return this.findOne(key);
    },

    /**
     * Re-renders the core templates that use a base template, after it was
     * updated or deleted (a deleted base template is removed from them).
     */
    async refreshBaseTemplate(baseTemplateId: number | string) {
      const coreTemplates = await getEmailTemplates();
      const baseTemplate = await findBaseTemplate(baseTemplateId);
      let changed = false;

      for (const key of Object.keys(CORE_TEMPLATE_MAPPER)) {
        const coreTemplate = coreTemplates[key];
        const { baseTemplate: _legacyCopy, ...options } = coreTemplate?.options ?? {};

        if (!coreTemplate || String(getBaseTemplateId(coreTemplate.options ?? {})) !== String(baseTemplateId)) {
          continue;
        }

        const bodyHtml = options.bodyHtml ?? toLiquidVariables(options.message ?? '');

        coreTemplates[key] = {
          ...coreTemplate,
          options: {
            ...options,
            message: await renderMessage(bodyHtml, baseTemplate),
            baseTemplateId: baseTemplate?.id ?? null,
          },
        };
        changed = true;
      }

      if (changed) {
        await getStore().set({ key: 'email', value: coreTemplates });
      }
    },
  };
};

export { coreTemplate };
