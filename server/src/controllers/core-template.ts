import type { Core } from '@strapi/strapi';

import { validateTemplateBody } from '../validation';

const CORE_TEMPLATE_KEYS: Record<string, string> = {
  'email-confirmation': 'email_confirmation',
  'reset-password': 'reset_password',
};

const service = () => strapi.plugin('liquid-templates').service('coreTemplate');

const coreTemplate = ({ strapi }: { strapi: Core.Strapi }) => ({
  async findOne(ctx) {
    const key = CORE_TEMPLATE_KEYS[ctx.params.id];

    if (!key) {
      return ctx.badRequest('No valid core message key');
    }

    const data = await service().findOne(key);

    if (!data) {
      return ctx.notFound();
    }

    ctx.body = data;
  },
  async update(ctx) {
    const key = CORE_TEMPLATE_KEYS[ctx.params.id];
    const { body } = ctx.request;

    if (!key) {
      return ctx.badRequest('No valid core message key');
    }

    await validateTemplateBody(body);

    ctx.body = await service().update(key, body);
  },
});

export { coreTemplate };
