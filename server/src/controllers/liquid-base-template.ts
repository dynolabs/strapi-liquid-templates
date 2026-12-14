import type { Core } from '@strapi/strapi';

import { LIQUID_BASE_TEMPLATE_UID } from '../utils/constants';
import { validateTemplateBody } from '../validation';
import { assertUniqueReferenceId, createContentApiHelpers } from './utils';

const { sanitizeOutput, sanitizeQuery, validateQuery } =
  createContentApiHelpers(LIQUID_BASE_TEMPLATE_UID);

const service = () => strapi.plugin('liquid-templates').service('liquidBaseTemplate');

const liquidBaseTemplate = ({ strapi }: { strapi: Core.Strapi }) => ({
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
    await assertUniqueReferenceId(strapi, LIQUID_BASE_TEMPLATE_UID, body.referenceId);

    const data = await service().create({
      referenceId: body.referenceId,
      name: body.name,
      bodyHtml: body.bodyHtml,
    });

    ctx.created(data ? await sanitizeOutput(data, ctx) : data);
  },
  async update(ctx) {
    const { id } = ctx.params;
    const { body } = ctx.request;

    await validateTemplateBody(body);
    await assertUniqueReferenceId(strapi, LIQUID_BASE_TEMPLATE_UID, body.referenceId, id);

    const data = await service().update(id, {
      referenceId: body.referenceId,
      name: body.name,
      bodyHtml: body.bodyHtml,
    });

    if (!data) {
      return ctx.notFound();
    }

    ctx.body = await sanitizeOutput(data, ctx);
  },
  async delete(ctx) {
    const { id } = ctx.params;

    ctx.body = await service().delete(id);
  },
});

export { liquidBaseTemplate };
