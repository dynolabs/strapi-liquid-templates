import { Liquid } from 'liquidjs';

export type TBaseTemplate = {
  referenceId: string;
  bodyHtml?: string | null;
};

export type TTemplateData = Record<string, unknown>;

export class TemplateDataError extends Error {
  constructor(message = 'Template data must be a JSON object') {
    super(message);
    this.name = 'TemplateDataError';
  }
}

/**
 * Parses template data given as a JSON string or an object. Empty values give `{}`.
 */
export const parseTemplateData = (data?: string | TTemplateData | null): TTemplateData => {
  if (data === undefined || data === null || data === '') return {};

  let parsed: unknown = data;
  if (typeof data === 'string') {
    try {
      parsed = JSON.parse(data);
    } catch {
      throw new TemplateDataError();
    }
  }

  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new TemplateDataError();
  }

  return parsed as TTemplateData;
};

/**
 * Creates an engine that only reads templates from memory: one per render, so
 * concurrent renders never share state, and `{% include %}` / `{% layout %}`
 * can't read files from disk.
 */
const createEngine = (baseTemplate?: TBaseTemplate | null) =>
  new Liquid({
    templates: baseTemplate?.referenceId
      ? { [baseTemplate.referenceId]: baseTemplate.bodyHtml ?? '' }
      : {},
  });

const LAYOUT_TAG = /{%-?\s*layout\s/;
const CONTENT_BLOCK_TAG = /{%-?\s*block\s+content\s*-?%}/;
const BLOCK_TAG = /{%-?\s*block[\s%-]/;

/**
 * When a base template is selected, wraps the body in it unless the body
 * already picks a layout with `{% layout %}`. The body goes into the base
 * template's `{% block content %}`, or its anonymous `{% block %}`.
 */
export const applyLayout = (template: string, baseTemplate?: TBaseTemplate | null) => {
  if (!baseTemplate?.referenceId || LAYOUT_TAG.test(template)) return template;

  const layout = `{% layout ${JSON.stringify(baseTemplate.referenceId)} %}`;
  const usesContentBlock = CONTENT_BLOCK_TAG.test(baseTemplate.bodyHtml ?? '');

  if (usesContentBlock && !BLOCK_TAG.test(template)) {
    return `${layout}{% block content %}${template}{% endblock %}`;
  }

  return `${layout}${template}`;
};

type TRenderTemplate = {
  template: string;
  baseTemplate?: TBaseTemplate | null;
  data?: string | TTemplateData | null;
};

/** Renders an HTML body, wrapped in its base template if one is given */
export const renderTemplate = ({ template, baseTemplate, data }: TRenderTemplate) => {
  const engine = createEngine(baseTemplate);

  return engine.parseAndRender(applyLayout(template, baseTemplate), parseTemplateData(data));
};

/** Renders a plain string (subject, text body) with no layout */
export const renderString = (template: string | null | undefined, data?: TTemplateData) => {
  if (!template) return Promise.resolve('');

  return createEngine().parseAndRender(template, data ?? {});
};
