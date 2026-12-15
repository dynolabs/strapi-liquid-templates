import { describe, expect, it, vi } from 'vitest';

import { createStrapiMock } from './helpers';

const coreTemplates = () => ({
  email_confirmation: {
    options: {
      object: 'Confirm',
      message: 'old',
      bodyHtml: 'Confirm {{ URL }} {% render "partials/sign" %}',
      baseTemplateId: null,
    },
  },
  reset_password: {
    options: {
      object: 'Reset',
      message: 'old',
      bodyHtml: 'Reset {% render "partials/sign" %}',
      baseTemplateId: 1,
    },
  },
});

const setup = () => {
  const mock = createStrapiMock({
    coreTemplates: coreTemplates(),
    baseTemplates: [
      { id: 1, referenceId: 'layout', bodyHtml: '<main>{% block content %}{% endblock %}</main>' },
    ],
  });
  let signature = 'v1';
  mock.service('extensions').register({
    name: 'partials',
    resolveTemplates: () => ({ 'partials/sign': `-- ${signature}` }),
  });
  return { ...mock, setSignature: (value: string) => (signature = value) };
};

describe('coreTemplate', () => {
  it('refreshAll re-renders both core templates with extension templates', async () => {
    const { service, getStoreValue, setSignature } = setup();

    setSignature('v2');
    await service('coreTemplate').refreshAll();

    const stored = getStoreValue();
    expect(stored.email_confirmation.options.message).toBe('Confirm <%= URL %> -- v2');
    expect(stored.reset_password.options.message).toBe('<main>Reset -- v2</main>');
    // Subjects are left alone
    expect(stored.email_confirmation.options.object).toBe('Confirm');
  });

  it('refreshAll still refreshes one template when the other fails', async () => {
    const { service, getStoreValue, strapi } = setup();
    const stored = getStoreValue();
    stored.email_confirmation.options.bodyHtml = '{% if %}';

    await service('coreTemplate').refreshAll();

    expect(getStoreValue().reset_password.options.message).toBe('<main>Reset -- v1</main>');
    expect(strapi.log.error).toHaveBeenCalledOnce();
  });

  it('update renders with extension templates and emits onTemplateSaved', async () => {
    const { service, getStoreValue } = setup();
    const onTemplateSaved = vi.fn();
    service('extensions').register({ name: 'spy', onTemplateSaved });

    await service('coreTemplate').update('email_confirmation', {
      subject: 'Welcome',
      bodyHtml: 'Hi {% render "partials/sign" %}',
    });

    expect(getStoreValue().email_confirmation.options.message).toBe('Hi -- v1');
    expect(onTemplateSaved).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'core', action: 'update', referenceId: 'email-confirmation' })
    );
  });
});

describe('template services', () => {
  it('emit onTemplateSaved for custom and base templates', async () => {
    const { service } = setup();
    const events: string[] = [];
    service('extensions').register({
      name: 'spy',
      onTemplateSaved: (event) =>
        void events.push(`${event.type}:${event.action}:${event.referenceId}`),
    });

    const created = await service('liquidTemplate').create({
      referenceId: 'a',
      name: 'A',
      bodyHtml: 'x',
    });
    await service('liquidTemplate').update(created.id, { name: 'A2' });
    await service('liquidTemplate').delete(created.id);
    await service('liquidTemplate').delete(999);
    await service('liquidBaseTemplate').update(1, {
      bodyHtml: '{% block content %}{% endblock %}',
    });

    expect(events).toEqual([
      'custom:create:a',
      'custom:update:a',
      'custom:delete:a',
      'base:update:layout',
    ]);
  });
});
