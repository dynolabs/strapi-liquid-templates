import type { Core } from '@strapi/strapi';

import { PLUGIN_ID } from './utils/constants';

const actions = [
  { uid: 'read', displayName: 'Read templates' },
  { uid: 'create', displayName: 'Create templates' },
  { uid: 'update', displayName: 'Update templates' },
  { uid: 'delete', displayName: 'Delete templates' },
  { uid: 'send', displayName: 'Send emails' },
].map((action) => ({ ...action, section: 'plugins', pluginName: PLUGIN_ID }));

const bootstrap = async ({ strapi }: { strapi: Core.Strapi }) => {
  await strapi.service('admin::permission').actionProvider.registerMany(actions);
};

export default bootstrap;
