import { describe, expect, it } from 'vitest';

import { FREE_TEMPLATES } from '../src/library/templates';
import { buttonTextColor, tint } from '../src/services/brand';
import { LIQUID_BASE_TEMPLATE_UID, LIQUID_TEMPLATE_UID } from '../src/utils/constants';
import { createStrapiMock } from './helpers';

const coreTemplates = () => ({
  reset_password: {
    display: 'Email.template.reset_password',
    options: { object: 'Reset', message: '<p>old</p>' },
  },
  email_confirmation: {
    display: 'Email.template.email_confirmation',
    options: { object: 'Confirm', message: '<p>old</p>' },
  },
});

describe('brand settings', () => {
  it('starts from the defaults and keeps only valid values', async () => {
    const { service } = createStrapiMock({ coreTemplates: coreTemplates() });
    const brand = service('brand');

    expect((await brand.get()).name).toBe('Your Company');

    const saved = await brand.set({
      name: '  Acme  ',
      color: '#ABCDEF',
      logoHeight: 500,
      supportEmail: 'help@acme.test',
      unknown: 'dropped',
    } as any);

    expect(saved).toMatchObject({
      name: 'Acme',
      color: '#abcdef',
      logoHeight: 32,
      supportEmail: 'help@acme.test',
    });
    expect(saved).not.toHaveProperty('unknown');
  });

  it('works out a readable button text colour and a tint', () => {
    expect(buttonTextColor('#3a4bd8')).toBe('#ffffff');
    expect(buttonTextColor('#fde047')).toBe('#111827');
    expect(tint('#000000', 0.5)).toBe('#808080');
    expect(tint('#3a4bd8')).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('is available to every template as BRAND, and the data wins over it', async () => {
    const { service } = createStrapiMock({ coreTemplates: coreTemplates() });
    await service('brand').set({ name: 'Acme', color: '#0e7c66' });

    const html = await service('liquidTemplate').getHtmlTemplate({
      template: '{{ BRAND.name }} {{ BRAND.color }} {{ BRAND.buttonTextColor }}',
    });
    expect(html).toBe('Acme #0e7c66 #ffffff');

    const overridden = await service('liquidTemplate').getHtmlTemplate({
      template: '{{ BRAND.name }}',
      sampleData: '{"BRAND":{"name":"Other"}}',
    });
    expect(overridden).toBe('Other');
  });

  it('re-renders the core templates when it changes', async () => {
    const { service, getStoreValue } = createStrapiMock({ coreTemplates: coreTemplates() });
    await service('coreTemplate').update('reset_password', {
      subject: 'Reset',
      bodyHtml: '<p>{{ BRAND.name }}</p>',
    });
    expect(getStoreValue().reset_password.options.message).toBe('<p>Your Company</p>');

    await service('brand').set({ name: 'Acme', color: '#3a4bd8' });
    expect(getStoreValue().reset_password.options.message).toBe('<p>Acme</p>');
  });
});

describe('template library', () => {
  it('renders every free template with its sample data, with no Liquid left over', async () => {
    const { service } = createStrapiMock({ coreTemplates: coreTemplates() });
    await service('brand').set({ name: 'Acme', color: '#3a4bd8', websiteUrl: 'https://acme.test' });

    for (const template of FREE_TEMPLATES) {
      const { subject, html } = await service('library').preview(template.id);
      expect(subject.length, template.id).toBeGreaterThan(0);
      expect(html, template.id).toContain('Acme');
      expect(html, template.id).toContain('acme.test');
      expect(html, template.id).not.toMatch(/{{|{%|undefined/);
    }
  });

  it('lists the free templates and the ones extensions add', async () => {
    const { service } = createStrapiMock();
    service('extensions').register({
      name: 'pro',
      library: () => ({
        layouts: [
          {
            id: 'bold',
            name: 'Bold',
            referenceId: 'library-bold',
            bodyHtml: '{% block content %}{% endblock %}',
          },
        ],
        templates: [
          { ...FREE_TEMPLATES[0], id: 'order', name: 'Order', layout: 'bold' },
          { ...FREE_TEMPLATES[0], name: 'Not a replacement' },
          { ...FREE_TEMPLATES[0], id: 'orphan', layout: 'missing' },
        ],
      }),
    });

    const list = await service('library').list();
    expect(list.map((item: any) => item.id)).toEqual([...FREE_TEMPLATES.map((t) => t.id), 'order']);
    expect(list.find((item: any) => item.id === 'order')).toMatchObject({
      source: 'pro',
      layoutName: 'Bold',
    });
    expect(list[0]).not.toHaveProperty('bodyHtml');
  });

  it('adds a custom template with its layout as a base template, once', async () => {
    const mock = createStrapiMock();
    const library = mock.service('library');

    const first = await library.use('welcome');
    const second = await library.use('welcome', { name: 'Welcome again' });

    expect(first).toMatchObject({ type: 'custom', referenceId: 'welcome' });
    expect(second).toMatchObject({ type: 'custom', referenceId: 'welcome-2' });

    const bases = mock.strapi.db.query(LIQUID_BASE_TEMPLATE_UID);
    const base = await bases.findOne({ where: { referenceId: 'library-clean' } });
    expect(base).toBeTruthy();

    const copy = await mock.strapi.db
      .query(LIQUID_TEMPLATE_UID)
      .findOne({ where: { referenceId: 'welcome-2' } });
    expect(copy).toMatchObject({
      name: 'Welcome again',
      baseTemplate: expect.objectContaining({ id: base.id }),
    });
    expect(JSON.parse(copy.sampleData).user.firstName).toBe('Alex');

    await expect(library.use('welcome', { referenceId: 'welcome' })).rejects.toThrow(
      'already exists'
    );
  });

  it('replaces a users-permissions email, keeping its variables for users-permissions', async () => {
    const { service, getStoreValue } = createStrapiMock({ coreTemplates: coreTemplates() });

    await expect(service('library').use('reset-password', { target: 'core' })).resolves.toEqual({
      type: 'core',
      referenceId: 'reset-password',
    });

    const { options } = getStoreValue().reset_password;
    expect(options.object).toBe('Reset your password');
    expect(options.message).toContain('<%= URL %>?code=<%= TOKEN %>');
    expect(options.message).toContain('Your Company');
    expect(options.message).not.toMatch(/{{|{%/);

    await expect(service('library').use('welcome', { target: 'core' })).rejects.toThrow();
  });
});
