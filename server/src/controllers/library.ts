import type { Core } from '@strapi/strapi';
import { errors } from '@strapi/utils';

import type { TBrandService } from '../services/brand';
import type { TLibraryService } from '../services/library';
import { PLUGIN_ID } from '../utils/constants';
import { validateBrandBody, validateBrandPreviewBody, validateUseLibraryBody } from '../validation';

const library = ({ strapi }: { strapi: Core.Strapi }) => {
  const libraryService = () => strapi.plugin(PLUGIN_ID).service('library') as TLibraryService;
  const brandService = () => strapi.plugin(PLUGIN_ID).service('brand') as TBrandService;

  return {
    async find(ctx) {
      ctx.body = { data: await libraryService().list() };
    },

    async preview(ctx) {
      try {
        const design = typeof ctx.query?.design === 'string' ? ctx.query.design : undefined;
        ctx.body = await libraryService().preview(ctx.params.id, design);
      } catch (error) {
        if (error instanceof errors.NotFoundError) throw error;
        throw new errors.ValidationError(
          (error as Error)?.message || 'Could not render the template'
        );
      }
    },

    /** Previews unsaved brand settings, so the Brand settings page updates as you type */
    async previewDraft(ctx) {
      const body = ctx.request.body ?? {};
      await validateBrandPreviewBody(body);
      try {
        ctx.body = await libraryService().preview(
          ctx.params.id,
          body.design || undefined,
          body.brand
        );
      } catch (error) {
        if (error instanceof errors.NotFoundError) throw error;
        throw new errors.ValidationError(
          (error as Error)?.message || 'Could not render the template'
        );
      }
    },

    async use(ctx) {
      const body = ctx.request.body ?? {};
      await validateUseLibraryBody(body);

      ctx.created(
        await libraryService().use(ctx.params.id, { ...body, design: body.design || undefined })
      );
    },

    async getBrand(ctx) {
      ctx.body = { data: await brandService().get() };
    },

    async setBrand(ctx) {
      const body = ctx.request.body ?? {};
      await validateBrandBody(body);

      ctx.body = { data: await brandService().set(body) };
    },
  };
};

export { library };
