<p align="center">
     <img src="https://raw.githubusercontent.com/dovespire/strapi-liquid-templates/main/docs/screenshots/liquid-templates.png" alt="Liquid email templates" width="100">
</p>

<h1 align="center">
  Liquid Email Templates for Strapi
</h1>

<p align="center">Plugin for design and manage <a href="https://liquidjs.com">liquidjs</a> email templates in <a href="https://strapi.io/" target="_blank">Strapi</a>.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/strapi-liquid-templates">
    <img src="https://img.shields.io/npm/v/strapi-liquid-templates" alt="Version">
    <img src="https://img.shields.io/npm/l/strapi-liquid-templates" alt="License">
  </a>
</p>

The Strapi Liquid Templates Plugin is a custom plugin for Strapi which allows to design and manage your [liquidjs](https://liquidjs.com) email templates.

> Need delivery logs, provider failover or emails sent on content changes? See [Liquid Email Templates Pro](#-liquid-email-templates-pro).

## ⚙️ Installation

To install the The Strapi Liquid Templates Plugin, simply run one of the following command:

```
npm install strapi-liquid-templates
```

```
yarn add strapi-liquid-templates
```

## ⚡️ Usage

### Template Types

| Type            | Description                                                                                                                   |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Base Template   | Layout templates which can be used with your custom templates or core templates                                               |
| Custom Template | Email templates which can be used with emails                                                                                 |
| Core Template   | Predefined email templates by [users permissions](https://docs.strapi.io/dev-docs/plugins/users-permissions) plugin of strapi |

### 1. Base Templates

Base Templates are the layout templates which can be used with your custom templates or core templates.

Put a `{% block content %}{% endblock %}` (or an unnamed `{% block %}{% endblock %}`) where the email body should go:

```liquid
<html>
  <body>
    <header>ACME</header>
    {% block content %}{% endblock %}
  </body>
</html>
```

When a template selects a base template, its body is placed in that block. You can also choose the layout yourself with `{% layout "<base reference id>" %}` and your own `{% block %}` tags.

### How to Create a Base Template

After installation, click on `Liquid Email Templates` at the dashboard sidebar menu.

![base templates empty](https://raw.githubusercontent.com/dovespire/strapi-liquid-templates/main/docs/screenshots/screenshot-0.png)

Click on `New Template` button, and fill the required details for your base template.

![base templates create](https://raw.githubusercontent.com/dovespire/strapi-liquid-templates/main/docs/screenshots/screenshot-1.png)

Press on `Save` to save your base template.

![base templates create](https://raw.githubusercontent.com/dovespire/strapi-liquid-templates/main/docs/screenshots/screenshot-2.png)

### 2. Custom Templates

### How to Create a Custom Template

Click on `Custom Templates` from the Template Types.

![custom templates empty](https://raw.githubusercontent.com/dovespire/strapi-liquid-templates/main/docs/screenshots/screenshot-3.png)

Click on `New Template` button, and fill the required details for your custom template. You can use your base template as the layout by selecting it from the dropdown menu.

![custom templates create](https://raw.githubusercontent.com/dovespire/strapi-liquid-templates/main/docs/screenshots/screenshot-4.png)

You can preview your template in desktop and mobile views by clicking on the Expand icon in the Preview section.

Desktop
![custom templates desktop preview](https://raw.githubusercontent.com/dovespire/strapi-liquid-templates/main/docs/screenshots/screenshot-5.png)

Mobile
![custom templates mobile preview](https://raw.githubusercontent.com/dovespire/strapi-liquid-templates/main/docs/screenshots/screenshot-6.png)

Once you're done with it, press on `Save` to save your custom template.

### 3. Core Templates

There are two core templates available for customization.

1. Email address confirmation
2. Reset password

### How to Edit a Core Template

Click on `Core Templates` from the Template Types.

![custom templates empty](https://raw.githubusercontent.com/dovespire/strapi-liquid-templates/main/docs/screenshots/screenshot-7.png)

Click the template you want to edit, and fill the required details for your core template. You can use your base template as the layout by selecting it from the dropdown menu.

![custom templates create](https://raw.githubusercontent.com/dovespire/strapi-liquid-templates/main/docs/screenshots/screenshot-8.png)

Once you're done with it, press on `Save` to save your core template.

Core templates are sent by the users-permissions plugin, which fills in its own variables: `URL`, `SERVER_URL`, `ADMIN_URL`, `USER` and `CODE` (email confirmation) or `TOKEN` (reset password). Write them as `{{ URL }}` or `{{ USER.email }}`. Everything else (Liquid tags, filters, the base template) is rendered when you save the template. Editing or deleting a base template updates the core templates that use it.

### Template Library

**Template library** in the plugin's side menu has 18 ready-made emails that work in Outlook, Gmail and Apple Mail, on desktop and phone:

| Category | Emails |
|---|---|
| Account | Welcome, Confirm your email, Reset password, Sign-in code, Team invite, New sign-in alert, Password changed |
| Orders | Order confirmation, Shipping update, Refund issued |
| Billing | Payment failed, Invoice, Trial ending |
| Bookings | Booking confirmation |
| Messages | Contact form received, Simple message |
| Newsletters | Weekly digest, Product update |

![template library](https://raw.githubusercontent.com/dovespire/strapi-liquid-templates/main/docs/screenshots/screenshot-10.png)

Every email comes in the **Clean** design. **Use this design** adds an editable copy to your custom templates, with sample data, and opens it. For *Confirm your email* and *Reset password* you can instead replace the email Strapi sends. The first email you use in a design also adds that design's layout as a base template (`library-clean` for Clean).

[Liquid Email Templates Pro](https://dovespire.com/products/liquid-templates-pro) adds five more designs for every email: Bold, Modern, Editorial, Pop and Midnight. The swatches under each email preview them; until Pro is installed they show as pictures with a lock.

### Brand Settings

**Brand settings** hold your company name, logo, an optional light logo for dark backgrounds, brand colour, website, support email and postal address.

The preview next to the form updates as you type, before you save, so you can try a colour or logo first. Pick a design above the preview to see your brand in it, such as Midnight with a light logo.

![brand settings with a live preview](https://raw.githubusercontent.com/dovespire/strapi-liquid-templates/main/docs/screenshots/screenshot-9.png)

Every template, including your own, can read the settings as `BRAND`. **Brand variables**, under the form, lists each one with a copy button, ready to paste into a template:

```liquid
<a href="{{ BRAND.websiteUrl }}" style="background: {{ BRAND.color }}; color: {{ BRAND.buttonTextColor }}">{{ BRAND.name }}</a>
```

| Variable | Value |
|---|---|
| `BRAND.name`, `BRAND.address` | Company name and postal address |
| `BRAND.logoUrl`, `BRAND.logoHeight` | Logo (PNG or JPG; most email apps don't show SVG) and its height in pixels |
| `BRAND.logoOnDarkUrl` | A light version of the logo, for designs with a dark or coloured header (optional) |
| `BRAND.color` | Brand colour, `#rrggbb` |
| `BRAND.buttonTextColor` | White, or near-black on light brand colours |
| `BRAND.colorSoft` | The brand colour mixed with white, for tinted backgrounds |
| `BRAND.colorLight`, `BRAND.colorDark` | A lighter and a deeper brand colour, for dark backgrounds and gradients |
| `BRAND.websiteUrl`, `BRAND.supportEmail` | Shown in the footer of the library templates |

The variables use the saved settings, not unsaved changes in the form. A `BRAND` key in a template's data wins over the settings. Saving the settings re-renders the core templates.

### How to Test

Request a password reset for a user which was created under User collection type.

## Permissions

The plugin registers these admin permissions under **Settings → Roles → Plugins → Liquid Email Templates**:

| Permission | Allows |
| --- | --- |
| Read templates | Opening the plugin, listing templates and the preview |
| Create templates | Creating base and custom templates |
| Update templates | Editing base, custom and core templates |
| Delete templates | Deleting base and custom templates |
| Send emails | The `send-email` admin route |

Super admins have all of them. Earlier versions only allowed super admins.

## Send Emails Programmatically

You can send emails programmatically by using the `Strapi Liquid Templates` plugin. Here is an example of how to send an email:

```typescript
// import type { Core } from '@strapi/strapi';

export default {
  /**
   * An asynchronous register function that runs before
   * your application is initialized.
   *
   * This gives you an opportunity to extend code.
   */
  register(/* { strapi }: { strapi: Core.Strapi } */) {},

  /**
   * An asynchronous bootstrap function that runs before
   * your application gets started.
   *
   * This gives you an opportunity to set up your data model,
   * run jobs, or perform some special logic.
   */
  async bootstrap(/* { strapi }: { strapi: Core.Strapi } */) {
    try {
      await strapi
        .plugin('liquid-templates')
        .service('email')
        .sendLiquidEmail(
          {
            // required
            // This can also be an array of email addresses
            to: 'to@example.com',
            // Optional
            cc: ['cc-one@example.com', 'cc-two@example.com'],
            // Optional
            bcc: ['bcc@example.com'],
            // optional if /config/plugins.js -> email.settings.defaultFrom is set
            from: 'from@example.com',
            // optional if /config/plugins.js -> email.settings.defaultReplyTo is set
            replyTo: 'reply@example.com',
            // optional array of files
            attachments: [],
          },
          {
            // required - Reference Id defined in the custom template (won't change on import)
            referenceId: 'account-approved',
            // Optional - overrides the template's subject. Liquid variables work here too:
            subject: 'Congratulations {{ USER.firstName }}! Your account has been approved!',
          },
          {
            // the variables used in the subject, HTML body and text body (an object or a JSON string)
            USER: { firstName: 'John', lastName: 'Doe' },
          }
        );
      strapi.log.info('Email sent');
    } catch (error) {
      strapi.log.error(error);
    }
  },
};
```

The subject, the HTML body and the text body are all rendered with Liquid. When a template has no text body, one is generated from the rendered HTML. The email is sent through Strapi's email plugin, so its `defaultFrom` and `defaultReplyTo` settings apply (unless an extension registers its own transport, see [Extending](#extending)). Values are output as they are: use Liquid's `escape` filter (`{{ USER.firstName | escape }}`) for values that may contain HTML.

To render without sending, use `renderLiquidEmail(template, data)`, which returns `{ subject, html, text }`.

`sendLiquidEmail` takes an optional fourth argument, `meta`, passed to extensions (see below), e.g. `{ source: 'signup' }`. It defaults to `{ source: 'api' }`; sends from the admin use `{ source: 'admin' }`.

### Render limits

Every render is capped so a runaway template can't hang a send: 5 seconds of render time, 1,000,000 characters of template source and LiquidJS's memory limit of 100,000,000. Change them in `config/plugins.ts`:

```ts
'liquid-templates': {
  enabled: true,
  config: {
    renderLimits: { renderLimit: 10000 }, // parseLimit, renderLimit (ms), memoryLimit
  },
},
```

## Extending

Other plugins can extend Liquid Email Templates through a small public API. With no extension registered, the plugin behaves exactly as described above.

### Register an extension

Register it in your plugin's **`bootstrap`**, when every plugin's services exist:

```ts
import type { TLiquidTemplatesExtension } from 'strapi-liquid-templates/strapi-server';

export default async ({ strapi }) => {
  const extensions = strapi.plugin('liquid-templates')?.service('extensions');
  if (!extensions || extensions.apiVersion < 1) {
    strapi.log.warn('my-plugin needs strapi-liquid-templates 1.4.0 or later');
    return;
  }

  const extension: TLiquidTemplatesExtension = {
    name: 'my-plugin',
    // Sends every email instead of the Strapi email plugin
    transport: {
      name: 'my-provider',
      async send(message, context) {
        // message = the caller's options (to, cc, bcc, from, replyTo, attachments, headers…) + subject, html, text
        return { provider: 'my-provider', messageId: 'abc' };
      },
    },
    beforeSend(context) {
      // May change context.options, context.rendered, context.meta and context.state. Throwing aborts the send.
      context.state.startedAt = Date.now();
    },
    afterSend(context, result) {},
    onSendError(context, error) {},
    resolveTemplates: async () => ({ 'partials/footer': '<footer>{{ company }}</footer>' }),
    onTemplateSaved(event) {},
    // Designs and emails for the template library (apiVersion 2)
    library: () => ({ designs: [myDesign], emails: [myEmail] }),
  };

  const unregister = extensions.register(extension);
};
```

`register` returns a function that unregisters the extension. To change what an extension supplies, unregister it and register it again.

| Member | Behaviour |
|---|---|
| `apiVersion` | `2` for this API (`2` added `library`). It only goes up when something is added. |
| `register(extension)` | Throws if the name is missing or taken, or if another extension already registered a `transport` (only one is allowed). |
| `unregister(name)`, `list()`, `getTransport()` | Remove an extension, list names in registration order, get the registered transport (`null` = the Strapi email plugin). |

### The send pipeline

`sendLiquidEmail` validates the options, renders the template, then:

1. runs every `beforeSend(context)` in registration order. An error stops the send (no `onSendError`);
2. sends `{ ...context.options, ...context.rendered }` through the registered `transport`, or the Strapi email plugin when there is none;
3. on success runs every `afterSend(context, result)`; on failure runs every `onSendError(context, error)`, then re-throws the error.

Errors thrown in `afterSend`, `onSendError` and `onTemplateSaved` are logged and ignored.

`context` holds:

| Field | Content |
|---|---|
| `options` | the caller's options (a copy) |
| `template` | `{ referenceId, subject? }` as passed by the caller |
| `data` | the parsed template data |
| `meta` | `{ source, ... }` |
| `rendered` | `{ subject, html, text }` |
| `record` | `{ id, documentId, referenceId, name }` of the template |
| `state` | an empty object for extensions to share values between their hooks |

`sendLiquidEmail` returns the transport's result when a transport is registered, and otherwise what the Strapi email plugin returns.

### Extra templates (partials)

`resolveTemplates()` returns templates by name, available to `{% render %}` and `{% include %}` in every custom, base and core template, subject and text body, and in the admin preview. Prefix names, e.g. `partials/footer`: a prefixed name can never collide with a base template's reference ID.

Core templates are rendered when they are saved, because users-permissions sends them itself. After the templates an extension returns change, call `strapi.plugin('liquid-templates').service('coreTemplate').refreshAll()` to re-render both core templates. Their subjects aren't re-rendered.

### Template library

`library()` returns `{ designs?, emails? }` to add to the template library. Every email is available in every design.

An email is content, not HTML: `{ id, name, description, category, subject, preheader, hero, blocks, footerNote, sampleData }`, plus optionally `coreTemplate` (`'email_confirmation'` or `'reset_password'`, when it only uses the variables users-permissions passes). `hero` is `{ label?, tone?, title, intro?, figure? }`, and `blocks` is a list of blocks such as `text`, `button`, `steps`, `details`, `items`, `totals`, `code` and `stories`. Any block can have an `if` with a Liquid condition. Text is Liquid.

A design is `{ id, name, description, referenceId, layoutHtml, theme, swatch }`. Its layout has `{% block hero %}` and `{% block content %}`, and optionally `{% block preheader %}` and `{% block footer_note %}`; it becomes a base template with that reference ID the first time an email in that design is used. The theme sets fonts, colours, corners, buttons and how blocks look. A theme with `hero` colours has the hero on a band of colour.

The built-in emails and designs can't be replaced: an extension's email or design with an id that's already taken is skipped. `TLibraryEmail`, `TLibraryBlock`, `TLibraryDesign` and `TLibraryTheme` are exported as types.

### Template saved events

`onTemplateSaved(event)` runs after every create, update and delete, from the admin or the Content API:

| `type` | `action` | `record` |
|---|---|---|
| `custom`, `base` | `create`, `update`, `delete` | the row after the change; for a delete, the deleted row |
| `core` | `update` | the core template as the admin API returns it |

### Admin injection zones

From your plugin's admin `bootstrap(app)`:

```ts
app.getPlugin('liquid-templates')?.injectComponent('editTemplate', 'actions', {
  name: 'my-plugin-action',
  Component: MyAction,
});
```

| Zone | Block | Where | Props |
|---|---|---|---|
| `sideNav` | `links` | the plugin's side nav, after the template links | none |
| `editTemplate` | `actions` | the header of the template edit page, before Save | `{ type, templateId, referenceId, values }` (`values` = the current form values, including unsaved changes) |
| `templateList` | `actions` | the header of the base and custom template lists | `{ type }` |

The plugin's `apis` hold `extensionsApiVersion` (`1`) and `SideNavBar`, so an extension's own pages can show the same side nav. Prop types are exported from `strapi-liquid-templates/strapi-admin`.

## ✨ Liquid Email Templates Pro

Liquid Email Templates Pro is a separate paid plugin that works on top of this one. Your templates stay as they are, and it adds:

| Feature | What it does |
| --- | --- |
| Delivery logs | Every email you sent, with its status, attempts and provider events such as delivered, bounced and opened |
| Provider failover | Tries your email providers in order, with retries, so an outage at one provider doesn't stop your emails |
| Triggers | Sends a template when an entry is created, updated, published or deleted, or when a user registers. No code. |
| Test with a real entry | Previews and sends a template with an entry from your own content |
| Partials | Reusable snippets such as footers, buttons and address blocks |

It runs without a license key on local, development and staging sites. See [Liquid Email Templates Pro](https://dovespire.com/products/liquid-templates-pro?utm_source=liquid-templates&utm_medium=readme) and [its documentation](https://dovespire.com/docs/liquid-templates-pro?utm_source=liquid-templates&utm_medium=readme).

Pro adds five more designs to the template library. Until it's installed, they show there as pictures with a lock, and the plugin's side menu has a **Pro** section with a page about it. **Hide Pro from the menu** on that page removes the section in that browser. The plugin sends nothing anywhere.

## 👍 Contribute

If you want to say **Thank You** and/or support the active development of `Strapi Liquid Email Templates`:

1. Add a [GitHub Star](https://github.com/dovespire/strapi-liquid-templates/stargazers) to the project.
2. Support the project by donating a [cup of coffee](https://buymeacoff.ee/dulajdeshan).

## 🧾 License

This plugin is licensed under the MIT License. See the [LICENSE](https://github.com/dovespire/strapi-liquid-templates/blob/main/LICENSE.md) file for more information.

Liquid Email Templates is not affiliated with, endorsed by or sponsored by Strapi Solutions SAS. Strapi is a trademark of Strapi Solutions SAS.
