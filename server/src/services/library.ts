import type { Core } from '@strapi/strapi';
import { errors } from '@strapi/utils';

import type { TLibraryDesign, TLibraryEmail } from '../extensions/types';
import { CLEAN_DESIGN } from '../library/designs';
import { LIBRARY_EMAILS } from '../library/emails';
import { renderEmail } from '../library/render';
import { LIQUID_BASE_TEMPLATE_UID, LIQUID_TEMPLATE_UID, PLUGIN_ID } from '../utils/constants';
import { renderString, renderTemplate } from '../utils/render';
import type { TBrandService } from './brand';
import type { TExtensionsService } from './extensions';

/** Where each core template opens in the admin */
const CORE_REFERENCE_IDS = {
  email_confirmation: 'email-confirmation',
  reset_password: 'reset-password',
} as const;

export const FREE_SOURCE = 'liquid-templates';
export const DEFAULT_DESIGN = CLEAN_DESIGN.id;

type TWithSource<T> = T & { source: string };

export type TUseLibraryTemplate = {
  /** Id of the design; Clean by default */
  design?: string;
  /** `custom` adds a custom template; `core` replaces the users-permissions email */
  target?: 'custom' | 'core';
  name?: string;
  referenceId?: string;
};

const isDesign = (design: Partial<TLibraryDesign> | undefined): design is TLibraryDesign =>
  Boolean(
    design?.id && design.referenceId && typeof design.layoutHtml === 'string' && design.theme
  );

const isEmail = (email: Partial<TLibraryEmail> | undefined): email is TLibraryEmail =>
  Boolean(email?.id && email.hero?.title && Array.isArray(email.blocks));

const library = ({ strapi }: { strapi: Core.Strapi }) => {
  const extensions = () => strapi.plugin(PLUGIN_ID).service('extensions') as TExtensionsService;
  const pluginService = (name: string) => strapi.plugin(PLUGIN_ID).service(name);

  /** The free designs and emails first, then the extensions'. The first with an id wins. */
  const load = async () => {
    const contributed = await extensions().resolveLibrary();
    const designs = new Map<string, TWithSource<TLibraryDesign>>();
    const emails = new Map<string, TWithSource<TLibraryEmail>>();

    for (const design of [{ ...CLEAN_DESIGN, source: FREE_SOURCE }, ...contributed.designs]) {
      if (isDesign(design) && !designs.has(design.id)) designs.set(design.id, design);
    }
    for (const email of [
      ...LIBRARY_EMAILS.map((email) => ({ ...email, source: FREE_SOURCE })),
      ...contributed.emails,
    ]) {
      if (isEmail(email) && !emails.has(email.id)) emails.set(email.id, email);
    }
    return { designs, emails };
  };

  /** An email in a design, as a template */
  const find = async (id: string, designId = DEFAULT_DESIGN) => {
    const { designs, emails } = await load();
    const email = emails.get(id);
    if (!email) throw new errors.NotFoundError('Library email not found');
    const design = designs.get(designId);
    if (!design) throw new errors.NotFoundError('Library design not found');

    return {
      email,
      design,
      bodyHtml: renderEmail(email, design.theme),
      referenceId: design.id === DEFAULT_DESIGN ? email.id : `${email.id}-${design.id}`,
      name: design.id === DEFAULT_DESIGN ? email.name : `${email.name} (${design.name})`,
    };
  };

  /** The design's base template; created the first time one of its emails is added */
  const ensureBaseTemplate = async (design: TLibraryDesign) => {
    const existing = await strapi.db
      .query(LIQUID_BASE_TEMPLATE_UID)
      .findOne({ where: { referenceId: design.referenceId } });
    if (existing) return existing;

    return pluginService('liquidBaseTemplate').create({
      referenceId: design.referenceId,
      name: `${design.name} layout`,
      bodyHtml: design.layoutHtml,
    });
  };

  const isTaken = async (referenceId: string) =>
    (await strapi.db.query(LIQUID_TEMPLATE_UID).findOne({ where: { referenceId } })) !== null;

  /** The suggested reference ID, or the first free one with a number added */
  const freeReferenceId = async (suggested: string) => {
    if (!(await isTaken(suggested))) return suggested;
    for (let n = 2; n < 1000; n++) {
      if (!(await isTaken(`${suggested}-${n}`))) return `${suggested}-${n}`;
    }
    throw new errors.ValidationError('Reference ID already exists');
  };

  return {
    async list() {
      const { designs, emails } = await load();

      return {
        designs: [...designs.values()].map(({ id, name, description, swatch, source }) => ({
          id,
          name,
          description,
          swatch,
          source,
        })),
        emails: [...emails.values()].map(
          ({ id, name, description, category, coreTemplate, source }) => ({
            id,
            name,
            description,
            category,
            coreTemplate,
            source,
          })
        ),
      };
    },

    /**
     * Renders a library email in a design, with its sample data and the brand settings.
     * `brand` previews unsaved changes on top of the saved settings.
     */
    async preview(id: string, designId?: string, brand?: unknown) {
      const { email, design, bodyHtml } = await find(id, designId);
      const options = await extensions().getRenderOptions();
      if (brand) {
        options.globals = {
          ...options.globals,
          BRAND: await (pluginService('brand') as TBrandService).getDraftGlobals(brand),
        };
      }

      return {
        subject: (await renderString(email.subject, email.sampleData, options)).trim(),
        html: await renderTemplate({
          template: bodyHtml,
          baseTemplate: { referenceId: design.referenceId, bodyHtml: design.layoutHtml },
          data: email.sampleData,
          ...options,
        }),
      };
    },

    /**
     * Copies a library email, in a design, into the user's templates, with the
     * design's layout as a base template. Returns where the copy is.
     */
    async use(
      id: string,
      { design: designId, target = 'custom', name, referenceId }: TUseLibraryTemplate = {}
    ) {
      const found = await find(id, designId);
      const { email, design, bodyHtml } = found;
      const sampleData = JSON.stringify(email.sampleData ?? {}, null, 2);

      if (target === 'core') {
        if (!email.coreTemplate) {
          throw new errors.ValidationError(
            'This template cannot replace a users-permissions email'
          );
        }
        const baseTemplate = await ensureBaseTemplate(design);
        await pluginService('coreTemplate').update(email.coreTemplate, {
          subject: email.subject,
          bodyHtml,
          sampleData,
          baseTemplate: baseTemplate.id,
        });
        return { type: 'core', referenceId: CORE_REFERENCE_IDS[email.coreTemplate] };
      }

      if (referenceId && (await isTaken(referenceId))) {
        throw new errors.ValidationError('Reference ID already exists');
      }
      const finalReferenceId = referenceId || (await freeReferenceId(found.referenceId));
      const baseTemplate = await ensureBaseTemplate(design);

      const created = await pluginService('liquidTemplate').create({
        referenceId: finalReferenceId,
        name: name || found.name,
        subject: email.subject,
        bodyHtml,
        bodyText: null,
        sampleData,
        baseTemplate: baseTemplate.id,
      });

      return { type: 'custom', id: created.id, referenceId: finalReferenceId };
    },
  };
};

export type TLibraryService = ReturnType<typeof library>;

export { library };
