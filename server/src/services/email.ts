import type { Core } from '@strapi/strapi';
import { errors } from '@strapi/utils';
import { decode } from 'html-entities';
import { htmlToText } from 'html-to-text';

import { LIQUID_TEMPLATE_UID } from '../utils/constants';
import {
  parseTemplateData,
  renderString,
  renderTemplate,
  TemplateDataError,
  type TTemplateData,
} from '../utils/render';
import { validateEmailOptions, validateEmailTemplate } from '../validation';

type TAddress = string | string[];

type TEmailOptions = {
  to: TAddress;
  cc?: TAddress;
  bcc?: TAddress;
  from?: string;
  replyTo?: TAddress;
  [key: string]: unknown;
};

type TEmailTemplate = {
  referenceId: string;
  /** Overrides the template's subject. Liquid variables are rendered. */
  subject?: string;
};

type TRenderedEmail = {
  subject: string;
  html: string;
  text: string;
};

const email = ({ strapi }: { strapi: Core.Strapi }) => {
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

  /**
   * Renders a custom template's subject, HTML and text with the given data.
   */
  const renderLiquidEmail = async (
    template: TEmailTemplate,
    data?: string | TTemplateData | null
  ): Promise<TRenderedEmail> => {
    await validateEmailTemplate(template);

    const liquidTemplate = await strapi.db
      .query(LIQUID_TEMPLATE_UID)
      .findOne({ where: { referenceId: template.referenceId }, populate: ['baseTemplate'] });

    if (!liquidTemplate) {
      throw new errors.NotFoundError(
        `Liquid template with referenceId "${template.referenceId}" not found`
      );
    }

    const variables = parseData(data);

    const html = await renderTemplate({
      template: liquidTemplate.bodyHtml ?? '',
      baseTemplate: liquidTemplate.baseTemplate,
      data: variables,
    });

    const subject = decode(
      (await renderString(template.subject || liquidTemplate.subject, variables)).trim()
    );

    // Use the template's plain-text body when there is one, otherwise derive it from the HTML
    const text = liquidTemplate.bodyText
      ? decode(await renderString(liquidTemplate.bodyText, variables))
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

  return {
    renderLiquidEmail,

    /**
     * Renders a custom template and sends it with the email plugin.
     * @param options - to, cc, bcc, from, replyTo, attachments…
     * @param template - `referenceId` of the template, and an optional `subject` override
     * @param data - variables used in the subject, HTML and text (object or JSON string)
     */
    async sendLiquidEmail(
      options: TEmailOptions,
      template: TEmailTemplate,
      data?: string | TTemplateData | null
    ) {
      await validateEmailOptions(options);

      const rendered = await renderLiquidEmail(template, data);

      return strapi
        .plugin('email')
        .service('email')
        .send({ ...options, ...rendered });
    },
  };
};

export { email };
