import { describe, expect, it, vi } from 'vitest';

import { createStrapiMock } from './helpers';

const template = {
  id: 1,
  documentId: 'doc1',
  referenceId: 'welcome',
  name: 'Welcome',
  subject: 'Hi {{ name }}',
  bodyHtml: '<p>Hello {{ name }}</p>{% render "partials/footer" %}',
  bodyText: null,
  baseTemplate: null,
};

const setup = (options: Parameters<typeof createStrapiMock>[0] = {}) => {
  const mock = createStrapiMock({ templates: [{ ...template }], ...options });
  const extensions = mock.service('extensions');
  extensions.register({
    name: 'partials',
    resolveTemplates: () => ({ 'partials/footer': '<footer>F</footer>' }),
  });
  return { ...mock, extensions, email: mock.service('email') };
};

const send = (email: any, meta?: Record<string, unknown>) =>
  email.sendLiquidEmail({ to: 'a@example.com' }, { referenceId: 'welcome' }, { name: 'Ann' }, meta);

describe('sendLiquidEmail', () => {
  it('sends through the email plugin and returns its value when no transport is registered', async () => {
    const { email, emailSend } = setup({ emailSend: async () => 'plugin-result' });

    await expect(send(email)).resolves.toBe('plugin-result');
    expect(emailSend).toHaveBeenCalledWith({
      to: 'a@example.com',
      subject: 'Hi Ann',
      html: '<p>Hello Ann</p><footer>F</footer>',
      text: expect.stringContaining('Hello Ann'),
    });
  });

  it('runs beforeSend, the transport and afterSend in order', async () => {
    const { email, extensions, emailSend } = setup();
    const calls: string[] = [];
    const result = { provider: 'custom', messageId: 'm1' };

    extensions.register({
      name: 'pro',
      beforeSend: (context) => {
        calls.push(`before:${context.meta.source}:${context.record.referenceId}`);
        context.options.headers = { 'X-Test': '1' };
        context.state.logId = 7;
      },
      transport: {
        name: 'custom',
        send: async (message, context) => {
          calls.push(
            `send:${(message.headers as Record<string, string>)['X-Test']}:${context.state.logId}`
          );
          return result;
        },
      },
      afterSend: (_context, sent) => {
        calls.push(`after:${sent.messageId}`);
      },
    });

    await expect(send(email)).resolves.toBe(result);
    expect(calls).toEqual(['before:api:welcome', 'send:1:7', 'after:m1']);
    expect(emailSend).not.toHaveBeenCalled();
  });

  it('calls onSendError and re-throws the original error', async () => {
    const { email, extensions } = setup();
    const failure = new Error('provider down');
    const onSendError = vi.fn();
    const afterSend = vi.fn();

    extensions.register({
      name: 'pro',
      transport: {
        name: 'custom',
        send: async () => {
          throw failure;
        },
      },
      onSendError,
      afterSend,
    });

    await expect(send(email)).rejects.toBe(failure);
    expect(onSendError).toHaveBeenCalledWith(expect.any(Object), failure);
    expect(afterSend).not.toHaveBeenCalled();
  });

  it("doesn't send or call onSendError when beforeSend throws", async () => {
    const { email, extensions, emailSend } = setup();
    const onSendError = vi.fn();
    extensions.register({
      name: 'guard',
      beforeSend: () => {
        throw new Error('blocked');
      },
      onSendError,
    });

    await expect(send(email)).rejects.toThrow('blocked');
    expect(emailSend).not.toHaveBeenCalled();
    expect(onSendError).not.toHaveBeenCalled();
  });

  it('passes meta to hooks and defaults the source to api', async () => {
    const { email, extensions } = setup();
    const sources: unknown[] = [];
    extensions.register({ name: 'spy', beforeSend: (context) => void sources.push(context.meta) });

    await send(email);
    await send(email, { source: 'trigger', triggerId: 3 });
    await send(email, { triggerId: 4 });

    expect(sources).toEqual([
      { source: 'api' },
      { source: 'trigger', triggerId: 3 },
      { source: 'api', triggerId: 4 },
    ]);
  });

  it('fails clearly when the email plugin is missing and no transport is registered', async () => {
    const { email } = setup({ emailSend: null });
    await expect(send(email)).rejects.toThrow('The Strapi email plugin is not installed');
  });

  it('throws NotFoundError for an unknown template', async () => {
    const { email } = setup();
    await expect(
      email.sendLiquidEmail({ to: 'a@example.com' }, { referenceId: 'missing' })
    ).rejects.toThrow(/not found/);
  });
});

describe('renderLiquidEmail', () => {
  it('renders with extension templates', async () => {
    const { email } = setup();
    await expect(
      email.renderLiquidEmail({ referenceId: 'welcome' }, { name: 'Bo' })
    ).resolves.toMatchObject({
      subject: 'Hi Bo',
      html: '<p>Hello Bo</p><footer>F</footer>',
    });
  });
});
