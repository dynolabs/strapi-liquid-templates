import type { Core } from '@strapi/strapi';
import { errors } from '@strapi/utils';
import { decode } from 'html-entities';
import { htmlToText } from 'html-to-text';

import type {
  TEmailOptions,
  TEmailTemplateRef,
  TRenderedEmail,
  TSendContext,
  TSendMeta,
  TSendResult,
} from '../extensions/types';
import { LIQUID_TEMPLATE_UID, PLUGIN_ID } from '../utils/constants';
import {
  parseTemplateData,
  renderString,
  renderTemplate,
  TemplateDataError,
  type TRenderOptions,
  type TTemplateData,
} from '../utils/render';
import { validateEmailOptions, validateEmailTemplate } from '../validation';
import type { TExtensionsService } from './extensions';

type TTemplateRow = {
  id: number;
  documentId: string;
  referenceId: string;
  name: string;
  subject?: string | null;
  bodyHtml?: string | null;
  bodyText?: string | null;
  baseTemplate?: { referenceId: string; bodyHtml?: string | null } | null;
};

const email = ({ strapi }: { strapi: Core.Strapi }) => {
  const extensions = (): TExtensionsService =>
    strapi.plugin(PLUGIN_ID).service('extensions') as TExtensionsService;

  const parseData = (data?: string | TTemplateData | null) => {
    try {
      return parseTemplateData(data);
    } catch (error) {
      if (error instanceof TemplateDataError) {
        throw new errors.ValidationError(error.message);
      }
      throw error;
    }
  };

  /** Loads a custom template with its base template */
  const loadTemplate = async (template: TEmailTemplateRef): Promise<TTemplateRow> => {
    await validateEmailTemplate(template);

    const row = await strapi.db
      .query(LIQUID_TEMPLATE_UID)
      .findOne({ where: { referenceId: template.referenceId }, populate: ['baseTemplate'] });

    if (!row) {
      throw new errors.NotFoundError(
        `Liquid template with referenceId "${template.referenceId}" not found`
      );
    }

    return row as TTemplateRow;
  };

  /** Renders a loaded template's subject, HTML and text */
  const renderLoaded = async (
    row: TTemplateRow,
    template: TEmailTemplateRef,
    variables: TTemplateData,
    options: TRenderOptions
  ): Promise<TRenderedEmail> => {
    const html = await renderTemplate({
      template: row.bodyHtml ?? '',
      baseTemplate: row.baseTemplate,
      data: variables,
      ...options,
    });

    const subject = decode(
      (await renderString(template.subject || row.subject, variables, options)).trim()
    );

    // Use the template's plain-text body when there is one, otherwise derive it from the HTML
    const text = row.bodyText
      ? decode(await renderString(row.bodyText, variables, options))
      : htmlToText(html, {
          wordwrap: 130,
          trimEmptyLines: true,
          uppercaseHeadings: false,
        });

    return {
      subject: subject || 'No Subject',
      html,
      text,
    };
  };

  /**
   * Renders a custom template's subject, HTML and text with the given data.
   */
  const renderLiquidEmail = async (
    template: TEmailTemplateRef,
    data?: string | TTemplateData | null
  ): Promise<TRenderedEmail> => {
    const row = await loadTemplate(template);
    const variables = parseData(data);

    return renderLoaded(row, template, variables, await extensions().getRenderOptions());
  };

  return {
    renderLiquidEmail,

    /**
     * Renders a custom template and sends it, through the transport an extension
     * registered or else the Strapi email plugin.
     * @param options - to, cc, bcc, from, replyTo, attachments…
     * @param template - `referenceId` of the template, and an optional `subject` override
     * @param data - variables used in the subject, HTML and text (object or JSON string)
     * @param meta - where the send comes from, passed to extension hooks (default `{ source: 'api' }`)
     */
    async sendLiquidEmail(
      options: TEmailOptions,
      template: TEmailTemplateRef,
      data?: string | TTemplateData | null,
      meta?: Partial<TSendMeta>
    ) {
      await validateEmailOptions(options);

      const row = await loadTemplate(template);
      const variables = parseData(data);
      const rendered = await renderLoaded(
        row,
        template,
        variables,
        await extensions().getRenderOptions()
      );

      const context: TSendContext = {
        options: { ...options },
        template,
        data: variables,
        meta: { ...meta, source: meta?.source ?? 'api' },
        rendered,
        record: {
          id: row.id,
          documentId: row.documentId,
          referenceId: row.referenceId,
          name: row.name,
        },
        state: {},
      };

      // An error here aborts the send before it starts, so onSendError isn't called
      await extensions().runBeforeSend(context);

      const message = { ...context.options, ...context.rendered };
      const transport = extensions().getTransport();

      let result: TSendResult;
      let returned: unknown;

      try {
        if (transport) {
          result = await transport.send(message, context);
          returned = result;
        } else {
          const emailService = strapi.plugin('email')?.service('email');
          if (!emailService) {
            throw new errors.ApplicationError('The Strapi email plugin is not installed');
          }
          // Returned unchanged, as before extensions existed
          returned = await emailService.send(message);
          result = { provider: 'strapi-email', raw: returned };
        }
      } catch (error) {
        await extensions().runOnSendError(context, error);
        throw error;
      }

      await extensions().runAfterSend(context, result);

      return returned;
    },
  };
};

export { email };
