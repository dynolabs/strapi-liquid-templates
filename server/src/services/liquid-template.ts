import type { Core } from '@strapi/strapi';

import type { TTemplateSavedAction } from '../extensions/types';
import { LIQUID_TEMPLATE_UID, PLUGIN_ID } from '../utils/constants';
import type { TExtensionsService } from './extensions';
import { generateHtmlTemplate } from './utils/generateHtmlTemplate';

const liquidTemplate = ({ strapi }: { strapi: Core.Strapi }) => {
  const extensions = (): TExtensionsService =>
    strapi.plugin(PLUGIN_ID).service('extensions') as TExtensionsService;

  const emitSaved = async (action: TTemplateSavedAction, record) => {
    if (!record) return;
    await extensions().emitTemplateSaved({
      type: 'custom',
      action,
      referenceId: record.referenceId,
      record,
    });
  };

  return {
    find(params) {
      const query = strapi.get('query-params').transform(LIQUID_TEMPLATE_UID, params ?? {});

      return strapi.db.query(LIQUID_TEMPLATE_UID).findMany(query);
    },
    findOne(id, params) {
      const query = strapi.get('query-params').transform(LIQUID_TEMPLATE_UID, params ?? {});

      return strapi.db.query(LIQUID_TEMPLATE_UID).findOne({
        ...query,
        where: {
          $and: [{ id }, query.where || {}],
        },
      });
    },
    async create(data) {
      const created = await strapi.db
        .query(LIQUID_TEMPLATE_UID)
        .create({ data: { publishedAt: new Date(), ...data } });
      await emitSaved('create', created);
      return created;
    },
    async update(id, data) {
      const updated = await strapi.db.query(LIQUID_TEMPLATE_UID).update({ data, where: { id } });
      await emitSaved('update', updated);
      return updated;
    },
    async delete(id) {
      const deleted = await strapi.db.query(LIQUID_TEMPLATE_UID).delete({ where: { id } });
      await emitSaved('delete', deleted);
      return deleted;
    },
    count(params) {
      const query = strapi.get('query-params').transform(LIQUID_TEMPLATE_UID, params ?? {});

      return strapi.db.query(LIQUID_TEMPLATE_UID).count(query);
    },
    async getHtmlTemplate(data) {
      const options = await strapi
        .plugin('liquid-templates')
        .service('extensions')
        .getRenderOptions();

      return generateHtmlTemplate(data, options);
    },
  };
};

export { liquidTemplate };
