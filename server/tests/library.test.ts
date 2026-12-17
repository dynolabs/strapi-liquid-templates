import { describe, expect, it } from 'vitest';

import type { TLibraryDesign, TLibraryTheme } from '../src/extensions/types';
import { CLEAN_DESIGN } from '../src/library/designs';
import { LIBRARY_EMAILS } from '../src/library/emails';
import { buttonTextColor, derivedColors, shade, tint } from '../src/services/brand';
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
    expect(shade('#0b1020')).toBe('#0b1020');
    expect(Object.keys(derivedColors('#3a4bd8'))).toEqual([
      'buttonTextColor',
      'colorSoft',
      'colorLight',
      'colorDark',
    ]);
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

  it('previews unsaved changes without saving them', async () => {
    const { service } = createStrapiMock({ coreTemplates: coreTemplates() });
    await service('brand').set({ name: 'Acme', color: '#3a4bd8' });

    const { html } = await service('library').preview('welcome', undefined, {
      name: 'Draft Co',
      color: '#0e7c66',
    });
    expect(html).toContain('Draft Co');
    expect(html).toContain('#0e7c66');

    const blankName = await service('brand').getDraftGlobals({ name: '' });
    expect(blankName.name).toBe('Acme');
    expect(blankName.colorDark).toBe(derivedColors('#3a4bd8').colorDark);

    expect(await service('brand').get()).toMatchObject({ name: 'Acme', color: '#3a4bd8' });
  });
});

const STUB_LAYOUT =
  '<html>{% block preheader %}{% endblock %}<header>{% block hero %}{% endblock %}</header><main>{% block content %}{% endblock %}</main><footer>{% block footer_note %}{% endblock %} {{ BRAND.name }}</footer></html>';

/** Test designs that between them use every variant the renderer has */
const variant = (id: string, theme: Partial<TLibraryTheme>): TLibraryDesign => ({
  id,
  name: id,
  description: id,
  referenceId: `library-${id}`,
  layoutHtml: STUB_LAYOUT,
  swatch: ['#000000', 'brand'],
  theme: { ...CLEAN_DESIGN.theme, ...theme },
});
const VARIANTS = [
  variant('band', {
    hero: { text: '#ffffff', body: '#cbd5e1', label: '{{ BRAND.colorLight }}' },
    steps: 'solid',
    details: 'lines',
  }),
  variant('tiles', { label: 'pill', steps: 'tiles', details: 'tiles' }),
  variant('pop', {
    label: 'pill',
    steps: 'tiles',
    details: 'grid',
    tints: ['#ffe58f', '#b8f0d4'],
    box: { radius: 14, border: '2px solid #111111', shadow: '4px 4px 0 #111111' },
  }),
  variant('serif', {
    serif: true,
    headingFont: 'Georgia, serif',
    label: 'italic',
    steps: 'roman',
    details: 'ledger',
  }),
  variant('dark', { dark: true, label: 'code', steps: 'cards', details: 'rows', mono: true }),
];

describe('template library', () => {
  it('renders every email in Clean and in every block variant, with no Liquid left over', async () => {
    const { service } = createStrapiMock({ coreTemplates: coreTemplates() });
    service('extensions').register({ name: 'variants', library: () => ({ designs: VARIANTS }) });
    await service('brand').set({ name: 'Acme', color: '#3a4bd8', websiteUrl: 'https://acme.test' });

    for (const design of ['clean', ...VARIANTS.map((d) => d.id)]) {
      for (const email of LIBRARY_EMAILS) {
        const label = `${email.id} in ${design}`;
        const { subject, html } = await service('library').preview(email.id, design);
        expect(subject.length, label).toBeGreaterThan(0);
        expect(html, label).toContain('Acme');
        expect(html, label).not.toMatch(/{{|{%|undefined|\[object Object\]/);
        // A second style attribute on one tag is ignored by email apps
        expect(html, label).not.toMatch(/<[^>]*\sstyle="[^"]*"[^>]*\sstyle="/);
      }
    }
  });

  it('has 18 emails with unique ids, all with sample data', () => {
    const ids = LIBRARY_EMAILS.map((email) => email.id);
    expect(ids).toHaveLength(18);
    expect(new Set(ids).size).toBe(ids.length);
    for (const email of LIBRARY_EMAILS)
      expect(Object.keys(email.sampleData).length).toBeGreaterThan(0);
  });

  it('hides blocks whose condition is false', async () => {
    const { service } = createStrapiMock();
    const { html } = await service('library').preview('sign-in-code');
    expect(html).toContain('Sign in with a link');

    const email = LIBRARY_EMAILS.find((e) => e.id === 'sign-in-code')!;
    service('extensions').register({
      name: 'no-link',
      library: () => ({
        emails: [{ ...email, id: 'code-only', sampleData: { ...email.sampleData, signInUrl: '' } }],
      }),
    });
    expect((await service('library').preview('code-only')).html).not.toContain(
      'Sign in with a link'
    );
  });

  it('lists the designs and emails, the free ones first, and skips broken or repeated ones', async () => {
    const { service } = createStrapiMock();
    service('extensions').register({
      name: 'pro',
      library: () => ({
        designs: [
          VARIANTS[0],
          { ...CLEAN_DESIGN, name: 'Not a replacement' },
          { id: 'broken' } as any,
        ],
        emails: [
          { ...LIBRARY_EMAILS[0], id: 'extra', name: 'Extra' },
          { ...LIBRARY_EMAILS[0], name: 'Nope' },
        ],
      }),
    });

    const { designs, emails } = await service('library').list();
    expect(designs.map((d: any) => d.id)).toEqual(['clean', 'band']);
    expect(designs[0]).toMatchObject({ name: 'Clean', source: 'liquid-templates' });
    expect(designs[1]).toMatchObject({ source: 'pro' });
    expect(designs[0]).not.toHaveProperty('layoutHtml');
    expect(emails.map((e: any) => e.id)).toEqual([...LIBRARY_EMAILS.map((e) => e.id), 'extra']);
    expect(emails[0]).not.toHaveProperty('blocks');

    await expect(service('library').preview('welcome', 'missing')).rejects.toThrow(
      'design not found'
    );
    await expect(service('library').preview('missing')).rejects.toThrow('email not found');
  });

  it('adds a custom template with its design as a base template, once per design', async () => {
    const mock = createStrapiMock();
    mock.service('extensions').register({ name: 'pro', library: () => ({ designs: VARIANTS }) });
    const library = mock.service('library');

    const first = await library.use('welcome');
    const second = await library.use('welcome', { name: 'Welcome again' });
    const banded = await library.use('welcome', { design: 'band' });

    expect(first).toMatchObject({ type: 'custom', referenceId: 'welcome' });
    expect(second).toMatchObject({ type: 'custom', referenceId: 'welcome-2' });
    expect(banded).toMatchObject({ type: 'custom', referenceId: 'welcome-band' });

    const bases = mock.strapi.db.query(LIQUID_BASE_TEMPLATE_UID);
    const base = await bases.findOne({ where: { referenceId: 'library-clean' } });
    expect(base).toBeTruthy();
    expect(await bases.findOne({ where: { referenceId: 'library-band' } })).toBeTruthy();

    const copy = await mock.strapi.db
      .query(LIQUID_TEMPLATE_UID)
      .findOne({ where: { referenceId: 'welcome-2' } });
    expect(copy).toMatchObject({
      name: 'Welcome again',
      baseTemplate: expect.objectContaining({ id: base.id }),
    });
    expect(copy.bodyHtml).toContain('{% block hero %}');
    expect(JSON.parse(copy.sampleData).user.firstName).toBe('Alex');

    const bandCopy = await mock.strapi.db
      .query(LIQUID_TEMPLATE_UID)
      .findOne({ where: { referenceId: 'welcome-band' } });
    expect(bandCopy.name).toBe('Welcome (band)');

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
