import type { Core } from '@strapi/strapi';
import { errors } from '@strapi/utils';

import { LIQUID_TEMPLATE_UID } from '../utils/constants';
import { TemplateDataError } from '../utils/render';
import {
  validateHtmlPreviewBody,
  validateSendEmailBody,
  validateTemplateBody,
} from '../validation';
import {
  assertBaseTemplateExists,
  assertUniqueReferenceId,
  createContentApiHelpers,
} from './utils';

const { sanitizeOutput, sanitizeQuery, validateQuery } =
  createContentApiHelpers(LIQUID_TEMPLATE_UID);

const service = () => strapi.plugin('liquid-templates').service('liquidTemplate');

const liquidTemplate = ({ strapi }: { strapi: Core.Strapi }) => ({
  async find(ctx) {
    await validateQuery(ctx);
    const sanitizedQuery = await sanitizeQuery(ctx);

    const data = await service().find(sanitizedQuery);

    ctx.body = data ? await sanitizeOutput(data, ctx) : data;
  },
  async findOne(ctx) {
    const { id } = ctx.params;

    await validateQuery(ctx);
    const sanitizedQuery = await sanitizeQuery(ctx);

    const data = await service().findOne(id, sanitizedQuery);

    if (!data) {
      return ctx.notFound();
    }

    ctx.body = await sanitizeOutput(data, ctx);
  },
  async create(ctx) {
    const { body } = ctx.request;

    await validateTemplateBody(body);
    await assertUniqueReferenceId(strapi, LIQUID_TEMPLATE_UID, body.referenceId);
    await assertBaseTemplateExists(strapi, body.baseTemplate);

    const data = await service().create(body);

    ctx.created(data ? await sanitizeOutput(data, ctx) : data);
  },
  async count(ctx) {
    await validateQuery(ctx);
    const sanitizedQuery = await sanitizeQuery(ctx);

    ctx.body = { count: await service().count(sanitizedQuery) };
  },
  async update(ctx) {
    const { id } = ctx.params;
    const { body } = ctx.request;

    await validateTemplateBody(body);
    await assertUniqueReferenceId(strapi, LIQUID_TEMPLATE_UID, body.referenceId, id);
    await assertBaseTemplateExists(strapi, body.baseTemplate);

    const data = await service().update(id, body);

    if (!data) {
      return ctx.notFound();
    }

    ctx.body = await sanitizeOutput(data, ctx);
  },
  async delete(ctx) {
    const { id } = ctx.params;

    ctx.body = await service().delete(id);
  },
  async getHtmlTemplate(ctx) {
    const { body } = ctx.request;

    await validateHtmlPreviewBody(body);

    try {
      ctx.body = { html: await service().getHtmlTemplate(body) };
    } catch (error) {
      // Liquid syntax and render errors are shown next to the preview
      const message =
        error instanceof TemplateDataError ? error.message : (error as Error)?.message;
      throw new errors.ValidationError(message || 'Could not render the template');
    }
  },
  async sendEmail(ctx) {
    const { body } = ctx.request;

    await validateSendEmailBody(body);

    ctx.body = await strapi
      .plugin('liquid-templates')
      .service('email')
      .sendLiquidEmail(body.options, body.template, body.data, {
        source: 'admin',
        adminUserId: ctx.state.user?.id,
      });
  },
});

export { liquidTemplate };
