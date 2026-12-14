import { ACTIONS } from '../../utils/constants';

const can = (action: keyof typeof ACTIONS) => ({
  name: 'admin::hasPermissions',
  config: { actions: [ACTIONS[action]] },
});

export default {
  type: 'admin',
  routes: [
    {
      method: 'GET',
      path: '/base-templates',
      handler: 'liquidBaseTemplate.find',
      config: {
        policies: [can('read')],
      },
    },
    {
      method: 'POST',
      path: '/base-templates',
      handler: 'liquidBaseTemplate.create',
      config: {
        policies: [can('create')],
      },
    },
    {
      method: 'GET',
      path: '/base-templates/:id',
      handler: 'liquidBaseTemplate.findOne',
      config: {
        policies: [can('read')],
      },
    },
    {
      method: 'PUT',
      path: '/base-templates/:id',
      handler: 'liquidBaseTemplate.update',
      config: {
        policies: [can('update')],
      },
    },
    {
      method: 'DELETE',
      path: '/base-templates/:id',
      handler: 'liquidBaseTemplate.delete',
      config: {
        policies: [can('delete')],
      },
    },
    {
      method: 'GET',
      path: '/',
      handler: 'liquidTemplate.find',
      config: {
        policies: [can('read')],
      },
    },
    {
      method: 'POST',
      path: '/',
      handler: 'liquidTemplate.create',
      config: {
        policies: [can('create')],
      },
    },
    {
      method: 'GET',
      path: '/count',
      handler: 'liquidTemplate.count',
      config: {
        policies: [can('read')],
      },
    },
    {
      method: 'GET',
      path: '/:id',
      handler: 'liquidTemplate.findOne',
      config: {
        policies: [can('read')],
      },
    },
    {
      method: 'PUT',
      path: '/:id',
      handler: 'liquidTemplate.update',
      config: {
        policies: [can('update')],
      },
    },
    {
      method: 'DELETE',
      path: '/:id',
      handler: 'liquidTemplate.delete',
      config: {
        policies: [can('delete')],
      },
    },
    {
      method: 'POST',
      path: '/html',
      handler: 'liquidTemplate.getHtmlTemplate',
      config: {
        policies: [can('read')],
      },
    },
    {
      method: 'POST',
      path: '/send-email',
      handler: 'liquidTemplate.sendEmail',
      config: {
        policies: [can('send')],
      },
    },
    {
      method: 'GET',
      path: '/core-templates/:id',
      handler: 'coreTemplate.findOne',
      config: {
        policies: [can('read')],
      },
    },
    {
      method: 'PUT',
      path: '/core-templates/:id',
      handler: 'coreTemplate.update',
      config: {
        policies: [can('update')],
      },
    },
  ],
};
