import { describe, expect, it, vi } from 'vitest';

import { EXTENSIONS_API_VERSION } from '../src/services/extensions';
import { createStrapiMock } from './helpers';

const setup = () => {
  const mock = createStrapiMock();
  return { ...mock, extensions: mock.service('extensions') };
};

const transport = { name: 't', send: vi.fn() };

describe('extensions service', () => {
  it('exposes the api version', () => {
    expect(setup().extensions.apiVersion).toBe(EXTENSIONS_API_VERSION);
    expect(EXTENSIONS_API_VERSION).toBe(2);
  });

  it('registers in order and unregisters', () => {
    const { extensions } = setup();
    const unregisterA = extensions.register({ name: 'a' });
    extensions.register({ name: 'b' });
    expect(extensions.list()).toEqual(['a', 'b']);

    unregisterA();
    unregisterA();
    extensions.unregister('missing');
    expect(extensions.list()).toEqual(['b']);

    extensions.register({ name: 'a' });
    expect(extensions.list()).toEqual(['b', 'a']);
  });

  it('rejects a missing name, a duplicate name and a second transport', () => {
    const { extensions } = setup();
    expect(() => extensions.register({ name: '' })).toThrow(/needs a name/);

    extensions.register({ name: 'a', transport });
    expect(() => extensions.register({ name: 'a' })).toThrow(/already registered/);
    expect(() => extensions.register({ name: 'b', transport })).toThrow(/Only one transport/);
    expect(extensions.getTransport()).toBe(transport);
  });

  it('lets errors in beforeSend through', async () => {
    const { extensions } = setup();
    extensions.register({
      name: 'a',
      beforeSend: () => {
        throw new Error('stop');
      },
    });
    await expect(extensions.runBeforeSend({} as any)).rejects.toThrow('stop');
  });

  it('logs errors in the other hooks and still calls later extensions', async () => {
    const { extensions, strapi } = setup();
    const later = { afterSend: vi.fn(), onSendError: vi.fn(), onTemplateSaved: vi.fn() };
    const fail = () => {
      throw new Error('boom');
    };
    extensions.register({ name: 'a', afterSend: fail, onSendError: fail, onTemplateSaved: fail });
    extensions.register({ name: 'b', ...later });

    await extensions.runAfterSend({} as any, { provider: 'x' });
    await extensions.runOnSendError({} as any, new Error('send failed'));
    await extensions.emitTemplateSaved({
      type: 'custom',
      action: 'create',
      referenceId: 'r',
      record: {},
    });

    expect(later.afterSend).toHaveBeenCalledOnce();
    expect(later.onSendError).toHaveBeenCalledOnce();
    expect(later.onTemplateSaved).toHaveBeenCalledOnce();
    expect(strapi.log.error).toHaveBeenCalledTimes(3);
  });

  it('merges extra templates, skipping failures and non-strings', async () => {
    const { extensions, strapi } = setup();
    extensions.register({ name: 'a', resolveTemplates: () => ({ 'p/x': 'A', 'p/y': 'A' }) });
    extensions.register({
      name: 'b',
      resolveTemplates: () => {
        throw new Error('down');
      },
    });
    extensions.register({
      name: 'c',
      resolveTemplates: async () => ({ 'p/y': 'C', 'p/z': 42 as unknown as string }),
    });

    await expect(extensions.resolveTemplates()).resolves.toEqual({ 'p/x': 'A', 'p/y': 'C' });
    expect(strapi.log.error).toHaveBeenCalledOnce();
    expect(strapi.log.warn).toHaveBeenCalledOnce();
  });

  it('returns render options with the configured limits', async () => {
    const mock = createStrapiMock({
      config: { 'plugin::liquid-templates.renderLimits': { renderLimit: 100 } },
    });
    const extensions = mock.service('extensions');
    extensions.register({ name: 'a', resolveTemplates: () => ({ 'p/x': 'A' }) });

    await expect(extensions.getRenderOptions()).resolves.toEqual({
      templates: { 'p/x': 'A' },
      limits: { renderLimit: 100 },
      globals: { BRAND: expect.objectContaining({ name: 'Your Company', color: '#3a4bd8' }) },
    });
  });
});
