import type { Core } from '@strapi/strapi';

import { LIQUID_TEMPLATE_UID } from '../utils/constants';
import { generateHtmlTemplate } from './utils/generateHtmlTemplate';

const liquidTemplate = ({ strapi }: { strapi: Core.Strapi }) => ({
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
  create(data) {
    return strapi.db
      .query(LIQUID_TEMPLATE_UID)
      .create({ data: { publishedAt: new Date(), ...data } });
  },
  update(id, data) {
    return strapi.db.query(LIQUID_TEMPLATE_UID).update({ data, where: { id } });
  },
  delete(id) {
    return strapi.db.query(LIQUID_TEMPLATE_UID).delete({ where: { id } });
  },
  count(params) {
    const query = strapi.get('query-params').transform(LIQUID_TEMPLATE_UID, params ?? {});

    return strapi.db.query(LIQUID_TEMPLATE_UID).count(query);
  },
  getHtmlTemplate(data) {
    return generateHtmlTemplate(data);
  },
});

export { liquidTemplate };
