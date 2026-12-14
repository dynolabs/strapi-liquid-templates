import type { Core } from '@strapi/strapi';
import { errors } from '@strapi/utils';

import { LIQUID_BASE_TEMPLATE_UID } from '../utils/constants';

export const createContentApiHelpers = (uid: string) => {
  const getSchema = () => strapi.getModel(uid as any);

  return {
    sanitizeOutput: (data, ctx) =>
      strapi.contentAPI.sanitize.output(data, getSchema(), { auth: ctx.state.auth }),
    validateQuery: (ctx) =>
      strapi.contentAPI.validate.query(ctx.query, getSchema(), { auth: ctx.state.auth }),
    sanitizeQuery: (ctx) =>
      strapi.contentAPI.sanitize.query(ctx.query, getSchema(), { auth: ctx.state.auth }),
  };
};

/** Throws a 400 when another template of the same type already uses the reference ID */
export const assertUniqueReferenceId = async (
  strapi: Core.Strapi,
  uid: string,
  referenceId: string,
  currentId?: string | number
) => {
  const templates = await strapi.db
    .query(uid as any)
    .findMany({ where: { referenceId }, select: ['id'] });

  if (templates.some((template) => String(template.id) !== String(currentId))) {
    throw new errors.ValidationError('Reference ID already exists');
  }
};

/** Throws a 400 when the selected base template doesn't exist */
export const assertBaseTemplateExists = async (
  strapi: Core.Strapi,
  baseTemplate?: number | string | null
) => {
  if (baseTemplate === undefined || baseTemplate === null || baseTemplate === '') return;

  const count = await strapi.db
    .query(LIQUID_BASE_TEMPLATE_UID)
    .count({ where: { id: baseTemplate } });

  if (count === 0) {
    throw new errors.ValidationError('Base template not found');
  }
};
