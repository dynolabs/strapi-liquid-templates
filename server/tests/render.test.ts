import { describe, expect, it } from 'vitest';

import {
  parseTemplateData,
  renderString,
  renderTemplate,
  TemplateDataError,
} from '../src/utils/render';

const base = {
  referenceId: 'layout',
  bodyHtml: '<main>{% block content %}{% endblock %}</main>',
};

describe('renderTemplate', () => {
  it('wraps the body in the base template content block', async () => {
    const html = await renderTemplate({
      template: 'Hi {{ name }}',
      baseTemplate: base,
      data: { name: 'Ann' },
    });
    expect(html).toBe('<main>Hi Ann</main>');
  });

  it("doesn't wrap a body that picks its own layout", async () => {
    const html = await renderTemplate({
      template: '{% layout "layout" %}{% block content %}Own{% endblock %}',
      baseTemplate: base,
    });
    expect(html).toBe('<main>Own</main>');
  });

  it('renders extra templates with render and include', async () => {
    const templates = {
      'partials/footer': '<footer>{{ company }}</footer>',
      'partials/wrap': '[{% render "partials/footer", company: company %}]',
    };

    await expect(
      renderTemplate({
        template: '{% render "partials/footer", company: "ACME" %}',
        templates,
      })
    ).resolves.toBe('<footer>ACME</footer>');

    await expect(
      renderTemplate({
        template: '{% include "partials/wrap" %}',
        data: { company: 'Inc' },
        templates,
      })
    ).resolves.toBe('[<footer>Inc</footer>]');
  });

  it('lets the base template win over an extra template with the same name', async () => {
    const html = await renderTemplate({
      template: 'x',
      baseTemplate: base,
      templates: { layout: 'WRONG {% block content %}{% endblock %}' },
    });
    expect(html).toBe('<main>x</main>');
  });

  it("can't read files from disk", async () => {
    await expect(renderTemplate({ template: '{% include "/etc/passwd" %}' })).rejects.toThrow();
  });

  it('stops a self-recursive partial', async () => {
    const started = Date.now();
    await expect(
      renderTemplate({
        template: '{% render "partials/loop" %}',
        templates: { 'partials/loop': 'a{% render "partials/loop" %}' },
        limits: { renderLimit: 200 },
      })
    ).rejects.toThrow();
    expect(Date.now() - started).toBeLessThan(5_000);
  });
});

describe('renderString', () => {
  it('renders a partial in a subject', async () => {
    await expect(
      renderString(
        'Re: {% render "partials/brand" %}',
        {},
        { templates: { 'partials/brand': 'ACME' } }
      )
    ).resolves.toBe('Re: ACME');
  });

  it('returns an empty string for an empty template', async () => {
    await expect(renderString(null)).resolves.toBe('');
  });
});

describe('parseTemplateData', () => {
  it('accepts empty values, objects and JSON strings', () => {
    expect(parseTemplateData(undefined)).toEqual({});
    expect(parseTemplateData('')).toEqual({});
    expect(parseTemplateData({ a: 1 })).toEqual({ a: 1 });
    expect(parseTemplateData('{"a":1}')).toEqual({ a: 1 });
  });

  it('rejects arrays and invalid JSON', () => {
    expect(() => parseTemplateData('[1]')).toThrow(TemplateDataError);
    expect(() => parseTemplateData('{nope')).toThrow(TemplateDataError);
  });
});
