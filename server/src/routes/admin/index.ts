import { ACTIONS } from '../../utils/constants';

const can = (action: keyof typeof ACTIONS) => ({
  name: 'admin::hasPermissions',
  config: { actions: [ACTIONS[action]] },
});

export default {
  type: 'admin',
  routes: [
    // Before `/:id`, which would match these paths too
    {
      method: 'GET',
      path: '/brand',
      handler: 'library.getBrand',
      config: {
        policies: [can('read')],
      },
    },
    {
      method: 'PUT',
      path: '/brand',
      handler: 'library.setBrand',
      config: {
        policies: [can('update')],
      },
    },
    {
      method: 'GET',
      path: '/library',
      handler: 'library.find',
      config: {
        policies: [can('read')],
      },
    },
    {
      method: 'GET',
      path: '/library/:id/preview',
      handler: 'library.preview',
      config: {
        policies: [can('read')],
      },
    },
    {
      method: 'POST',
      path: '/library/:id/preview',
      handler: 'library.previewDraft',
      config: {
        policies: [can('read')],
      },
    },
    {
      method: 'POST',
      path: '/library/:id/use',
      handler: 'library.use',
      config: {
        policies: [can('create')],
      },
    },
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
