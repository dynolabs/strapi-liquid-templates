import {
  renderTemplate,
  type TBaseTemplate,
  type TRenderOptions,
  type TTemplateData,
} from '../../utils/render';

type TGenerateHtmlTemplate = {
  template: string;
  sampleData?: string | TTemplateData | null;
  baseTemplate?: TBaseTemplate | null;
};

/** Renders a template body with sample data (used by the admin preview) */
const generateHtmlTemplate = (data: TGenerateHtmlTemplate, options: TRenderOptions = {}) =>
  renderTemplate({
    template: data.template,
    baseTemplate: data.baseTemplate,
    data: data.sampleData,
    ...options,
  });

export { generateHtmlTemplate };
