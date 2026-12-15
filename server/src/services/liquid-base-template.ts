import type { Core } from '@strapi/strapi';

import type { TTemplateSavedAction } from '../extensions/types';
import { LIQUID_BASE_TEMPLATE_UID, PLUGIN_ID } from '../utils/constants';
import type { TExtensionsService } from './extensions';

const liquidBaseTemplate = ({ strapi }: { strapi: Core.Strapi }) => {
  // Core templates store a rendered copy, so they're refreshed whenever a base template changes
  const refreshCoreTemplates = async (id: number | string) => {
    try {
      await strapi.plugin('liquid-templates').service('coreTemplate').refreshBaseTemplate(id);
    } catch (error) {
      strapi.log.error(
        `[liquid-templates] Could not refresh core templates using base template ${id}: ${(error as Error).message}`
      );
    }
  };

  const emitSaved = async (action: TTemplateSavedAction, record) => {
    if (!record) return;
    await (strapi.plugin(PLUGIN_ID).service('extensions') as TExtensionsService).emitTemplateSaved({
      type: 'base',
      action,
      referenceId: record.referenceId,
      record,
    });
  };

  return {
    find(params) {
      const query = strapi.get('query-params').transform(LIQUID_BASE_TEMPLATE_UID, params ?? {});

      return strapi.db.query(LIQUID_BASE_TEMPLATE_UID).findMany(query);
    },
    findOne(id, params?) {
      const query = strapi.get('query-params').transform(LIQUID_BASE_TEMPLATE_UID, params ?? {});

      return strapi.db.query(LIQUID_BASE_TEMPLATE_UID).findOne({
        ...query,
        where: {
          $and: [{ id }, query.where || {}],
        },
      });
    },
    async create(data) {
      const created = await strapi.db
        .query(LIQUID_BASE_TEMPLATE_UID)
        .create({ data: { publishedAt: new Date(), ...data } });
      await emitSaved('create', created);
      return created;
    },
    async delete(id) {
      const deleted = await strapi.db.query(LIQUID_BASE_TEMPLATE_UID).delete({ where: { id } });
      if (deleted) await refreshCoreTemplates(id);
      await emitSaved('delete', deleted);
      return deleted;
    },
    async update(id, data) {
      const updated = await strapi.db
        .query(LIQUID_BASE_TEMPLATE_UID)
        .update({ data, where: { id } });
      if (updated) await refreshCoreTemplates(id);
      await emitSaved('update', updated);
      return updated;
    },
    count(params) {
      const query = strapi.get('query-params').transform(LIQUID_BASE_TEMPLATE_UID, params ?? {});

      return strapi.db.query(LIQUID_BASE_TEMPLATE_UID).count(query);
    },
  };
};

export { liquidBaseTemplate };
