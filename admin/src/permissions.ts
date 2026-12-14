import { PLUGIN_ID } from './pluginId';

const permission = (action: string) => [{ action: `plugin::${PLUGIN_ID}.${action}`, subject: null }];

export const PERMISSIONS = {
  read: permission('read'),
  create: permission('create'),
  update: permission('update'),
  delete: permission('delete'),
};
