import { Liquid } from 'liquidjs';

import type { TTemplateData } from '../extensions/types';
import { RENDER_LIMITS } from './constants';

export type { TTemplateData };

export type TBaseTemplate = {
  referenceId: string;
  bodyHtml?: string | null;
};

export type TRenderLimits = {
  /** Characters of template source per parse */
  parseLimit?: number;
  /** Milliseconds of render time */
  renderLimit?: number;
  /** Memory, as LiquidJS counts it */
  memoryLimit?: number;
};

/** Templates and limits a render can use besides the base template */
export type TRenderOptions = {
  /** Extra templates for `{% render %}` and `{% include %}`, keyed by name */
  templates?: Record<string, string>;
  limits?: TRenderLimits;
  /** Variables every template can read, e.g. `BRAND`. The template's own data wins. */
  globals?: TTemplateData;
};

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
 * can't read files from disk. Limits stop a recursive partial or a huge loop
 * from hanging a render.
 */
export const createEngine = (
  baseTemplate?: TBaseTemplate | null,
  { templates, limits, globals }: TRenderOptions = {}
) =>
  new Liquid({
    globals: globals ?? {},
    templates: {
      ...(templates ?? {}),
      // The base template wins over an extra template with the same name
      ...(baseTemplate?.referenceId
        ? { [baseTemplate.referenceId]: baseTemplate.bodyHtml ?? '' }
        : {}),
    },
    ...RENDER_LIMITS,
    ...(limits ?? {}),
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

type TRenderTemplate = TRenderOptions & {
  template: string;
  baseTemplate?: TBaseTemplate | null;
  data?: string | TTemplateData | null;
};

/** Renders an HTML body, wrapped in its base template if one is given */
export const renderTemplate = ({ template, baseTemplate, data, ...options }: TRenderTemplate) => {
  const engine = createEngine(baseTemplate, options);

  return engine.parseAndRender(applyLayout(template, baseTemplate), parseTemplateData(data));
};

/** Renders a plain string (subject, text body) with no layout */
export const renderString = (
  template: string | null | undefined,
  data?: TTemplateData,
  options: TRenderOptions = {}
) => {
  if (!template) return Promise.resolve('');

  return createEngine(null, options).parseAndRender(template, data ?? {});
};
