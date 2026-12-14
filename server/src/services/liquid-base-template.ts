import type { Core } from '@strapi/strapi';

import { LIQUID_BASE_TEMPLATE_UID } from '../utils/constants';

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
    create(data) {
      return strapi.db
        .query(LIQUID_BASE_TEMPLATE_UID)
        .create({ data: { publishedAt: new Date(), ...data } });
    },
    async delete(id) {
      const deleted = await strapi.db.query(LIQUID_BASE_TEMPLATE_UID).delete({ where: { id } });
      if (deleted) await refreshCoreTemplates(id);
      return deleted;
    },
    async update(id, data) {
      const updated = await strapi.db
        .query(LIQUID_BASE_TEMPLATE_UID)
        .update({ data, where: { id } });
      if (updated) await refreshCoreTemplates(id);
      return updated;
    },
    count(params) {
      const query = strapi.get('query-params').transform(LIQUID_BASE_TEMPLATE_UID, params ?? {});

      return strapi.db.query(LIQUID_BASE_TEMPLATE_UID).count(query);
    },
  };
};

export { liquidBaseTemplate };
