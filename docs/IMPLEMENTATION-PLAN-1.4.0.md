# Implementation plan: strapi-liquid-templates 1.4.0 (extension API)

Status: planned · Target version: **1.4.0** (minor, no breaking changes) · Repo: `github.com/dovespire/strapi-liquid-templates` (public, MIT)

This release adds a small, documented **extension API**. It lets another Strapi plugin:

- send email through its own transport;
- observe every send (before, after, on error);
- supply extra Liquid templates, such as partials;
- react when a template is saved;
- add UI to the plugin's admin pages.

Nothing changes for current users: with no extension registered, every code path behaves exactly as in 1.3.x.

> This file is public. Keep it about the extension API only. Pricing, licensing and the internals of any commercial add-on don't belong here.

---

## 0. Ground rules

- **Backwards compatible.** No renamed exports, routes, services, content types or config keys. `sendLiquidEmail` keeps its first three parameters and returns the same value when no transport is registered.
- **Generic, not add-on specific.** Every hook must make sense for any third-party plugin. Name things after what they do (`transport`, `beforeSend`), never after a product.
- **Fail safe.** An extension's error never breaks saving or previewing a template. An error in `beforeSend` or in the transport fails the send, as any send error does today. Errors in the other hooks are logged and ignored.
- **One commit per task below**, using Conventional Commits. `feat:` commits make semantic-release cut 1.4.0. Don't add `BREAKING CHANGE:` anywhere.
- **Branching:** work on `feat/extensions-api` from `main`, then open a PR to `main`. After merging, merge `main` into `release` to publish.

---

## 1. Housekeeping (do first, separate commits)

### 1.1 Rename the org in links

The GitHub org is now `dovespire`. GitHub redirects the old URLs, but they should be correct.

| File | Line(s) | Change |
|---|---|---|
| `package.json` | `homepage` | `https://github.com/dovespire/strapi-liquid-templates` |
| `package.json` | `readme` | `https://github.com/dovespire/strapi-liquid-templates#readme` |
| `package.json` | `repository.url` | `git+https://github.com/dovespire/strapi-liquid-templates.git` |
| `package.json` | `bugs.url` | `https://github.com/dovespire/strapi-liquid-templates/issues` |
| `README.md` | ~205 (GitHub Star link) | `dynolabs` → `dovespire` |

```bash
git remote set-url origin git@github.com:dovespire/strapi-liquid-templates.git
grep -rn dynolabs --exclude-dir=node_modules --exclude-dir=dist .   # expect no results
```

Commit: `chore: point repository links to the dovespire org`

### 1.2 Add Vitest

- `yarn add -D vitest` (latest 3.x or 4.x that supports the Node versions in CI: 22, 24, 26).
- Create `vitest.config.ts` at the repo root:

  ```ts
  import { defineConfig } from 'vitest/config';

  export default defineConfig({
    test: {
      include: ['server/tests/**/*.test.ts'],
      environment: 'node',
      restoreMocks: true,
    },
  });
  ```

- In `package.json` `scripts`, add `"test:unit": "vitest run"` and `"test:unit:watch": "vitest"`.
- In `.github/workflows/main.yml`, add a step after "Type checking": `- name: Unit tests` / `run: yarn test:unit`.
- Add `server/tests/tsconfig.json` that extends `../tsconfig.json`, with `"include": ["./", "../src"]`, so editors type-check tests. Tests are not part of `yarn build`: the build starts from `server/src/index.ts` and never imports tests.
- `.npmignore` / `files`: `files` is already `["dist"]`, so tests are never published. Nothing to change.

Commit: `test: add vitest`

---

## 2. Server: types for the extension API

### 2.1 New file `server/src/extensions/types.ts`

These types are the public contract. Export them from the server entry so extensions can import them as types only:
`import type { TLiquidTemplatesExtension } from 'strapi-liquid-templates/strapi-server'`.

```ts
import type { TTemplateData } from '../utils/render';

export type TAddress = string | string[];

/** What callers pass to sendLiquidEmail (unchanged from 1.3) */
export type TEmailOptions = {
  to: TAddress;
  cc?: TAddress;
  bcc?: TAddress;
  from?: string;
  replyTo?: TAddress;
  attachments?: unknown[];
  headers?: Record<string, string>;
  [key: string]: unknown;
};

export type TEmailTemplateRef = {
  referenceId: string;
  subject?: string;
};

export type TRenderedEmail = { subject: string; html: string; text: string };

/** Where a send came from. Free-form: extensions may use their own values. */
export type TSendSource = 'api' | 'admin' | (string & {});

export type TSendMeta = {
  source: TSendSource;
  [key: string]: unknown;
};

/** The template row that was rendered */
export type TTemplateRecord = {
  id: number;
  documentId: string;
  referenceId: string;
  name: string;
};

/**
 * Shared by every hook of a send. `options`, `rendered`, `meta` and `state`
 * may be changed in `beforeSend`. After that, treat them as read-only.
 */
export type TSendContext = {
  options: TEmailOptions;
  template: TEmailTemplateRef;
  data: TTemplateData;
  meta: TSendMeta;
  rendered: TRenderedEmail;
  record: TTemplateRecord;
  /** Free space for extensions to pass values between their hooks (e.g. a log id) */
  state: Record<string, unknown>;
};

/** The message a transport sends: the caller's options with the rendered content */
export type TOutgoingEmail = TEmailOptions & TRenderedEmail;

export type TSendResult = {
  /** The provider's message id, when it returns one */
  messageId?: string;
  /** Short name of whatever sent the email, e.g. 'strapi-email' */
  provider: string;
  /** The provider's raw response, for logging */
  raw?: unknown;
};

export type TTransport = {
  name: string;
  send(message: TOutgoingEmail, context: TSendContext): Promise<TSendResult>;
};

export type TTemplateType = 'custom' | 'base' | 'core';
export type TTemplateSavedAction = 'create' | 'update' | 'delete';

export type TTemplateSavedEvent = {
  type: TTemplateType;
  action: TTemplateSavedAction;
  referenceId: string;
  /** The row after the change; for delete, the row that was deleted */
  record: Record<string, unknown>;
};

export type TLiquidTemplatesExtension = {
  /** Unique, e.g. the plugin id of the extension */
  name: string;
  transport?: TTransport;
  beforeSend?(context: TSendContext): void | Promise<void>;
  afterSend?(context: TSendContext, result: TSendResult): void | Promise<void>;
  onSendError?(context: TSendContext, error: unknown): void | Promise<void>;
  /** Extra templates for `{% render %}` / `{% include %}`, keyed by name */
  resolveTemplates?(): Record<string, string> | Promise<Record<string, string>>;
  onTemplateSaved?(event: TTemplateSavedEvent): void | Promise<void>;
};
```

- Move `TAddress`, `TEmailOptions`, `TEmailTemplate` (rename it `TEmailTemplateRef` and alias the old name) and `TRenderedEmail` out of `services/email.ts` into this file, and import them back.
- In `server/src/index.ts`, add `export type * from './extensions/types';` after the default export. Check that `strapi-plugin build` keeps the types in `dist/server/src/index.d.ts`; it builds declarations with `tsc`, so it should.

Commit: `feat: add types for the extension api`

---

## 3. Server: the `extensions` service

### 3.1 New file `server/src/services/extensions.ts`

Reached as `strapi.plugin('liquid-templates').service('extensions')`.

```ts
export const EXTENSIONS_API_VERSION = 1;
```

Public members:

| Member | Behaviour |
|---|---|
| `apiVersion: number` | Always `EXTENSIONS_API_VERSION` (1). Extensions check `>= n` at startup. Increase it only when adding to the API; a change that breaks extensions needs a major release. |
| `register(extension): () => void` | Validates and stores the extension, then returns `unregister`. Throws `Error` when: `name` is missing or not a string; an extension with the same `name` is already registered; `extension.transport` is set but another registered extension already has a transport (message: `[liquid-templates] Only one transport can be registered; "<a>" already registers one`). Logs `info`: `[liquid-templates] Extension "<name>" registered`. |
| `unregister(name)` | Removes it; no error if it's missing. Logs `info`. |
| `list(): string[]` | Names, in registration order (for debugging and tests). |
| `getTransport(): TTransport \| null` | The one registered transport, or `null`. |
| `runBeforeSend(ctx)` | Awaits each extension's `beforeSend` in registration order. **Errors propagate** (abort the send). |
| `runAfterSend(ctx, result)` | Awaits each `afterSend` in order; catches, logs `error` and continues. |
| `runOnSendError(ctx, error)` | Same as above for `onSendError`. |
| `resolveTemplates(): Promise<Record<string,string>>` | Calls every `resolveTemplates`, merging the results in registration order (later wins). An extension that throws is logged and skipped. Values that aren't strings are dropped with a `warn`. |
| `emitTemplateSaved(event)` | Awaits each `onTemplateSaved` in order; catches, logs `error` and continues. |

Implementation notes:

- Keep the state in a closure-level `Map<string, TLiquidTemplatesExtension>` inside the service factory. Strapi creates each service once per process, so the map is per process. That's fine: extensions register in their own `bootstrap` in every process.
- Make `unregister` idempotent, so an extension can pause itself (e.g. drop its transport) and register again later.
- An extension can change what it supplies by unregistering and registering again with the same name. Document this.
- Log helper: `const log = (level, msg) => strapi.log[level](`[liquid-templates] ${msg}`)`.

Register the service in `server/src/services/index.ts` as `extensions`.

### 3.2 When extensions register

Document this in the README: extensions call `register` in **their own `bootstrap`**, because by then every plugin's services exist. Core doesn't call any hook before its own `bootstrap` has run. No send can happen during `register` anyway.

Commit: `feat: add the extensions service`

---

## 4. Server: send pipeline (`services/email.ts`)

### 4.1 New signature

```ts
sendLiquidEmail(
  options: TEmailOptions,
  template: TEmailTemplateRef,
  data?: string | TTemplateData | null,
  meta?: Partial<TSendMeta>
)
```

`meta` defaults to `{ source: 'api' }`. If `meta` is given without `source`, `source` becomes `'api'`.

### 4.2 Split rendering so the template row is available

Today `renderLiquidEmail` loads the template and renders it, returning only `{ subject, html, text }`. Refactor it:

- `const loadTemplate = async (template) => …`: validates with `validateEmailTemplate`, then runs `findOne` with `populate: ['baseTemplate']`. Throws `NotFoundError` as today.
- `const renderLoaded = async (row, template, variables, templates) => TRenderedEmail`: the current rendering code, plus the `templates` map (section 5).
- `renderLiquidEmail(template, data)`: public, unchanged signature and result. It calls `loadTemplate`, `extensions.resolveTemplates()` and `renderLoaded`.

### 4.3 Order inside `sendLiquidEmail`

1. `await validateEmailOptions(options)` (unchanged).
2. `row = await loadTemplate(template)`; `variables = parseData(data)`; `templates = await extensions.resolveTemplates()`; `rendered = await renderLoaded(row, template, variables, templates)`.
3. Build `ctx: TSendContext`:
   - `options`: a shallow copy;
   - `template`, `data: variables`, `meta`, `rendered`;
   - `record: { id, documentId, referenceId, name }` from `row`;
   - `state: {}`.
4. `await extensions.runBeforeSend(ctx)`. A throw here rejects `sendLiquidEmail` without calling `onSendError`: the send never started.
5. `const message = { ...ctx.options, ...ctx.rendered }`.
6. Send:
   - **With a transport:** `result = await transport.send(message, ctx)`. The method returns `result`.
   - **Without one (default):** `raw = await strapi.plugin('email').service('email').send(message)`; `result = { provider: 'strapi-email', raw }`. The method returns `raw`, exactly as 1.3 did.
7. On success: `await extensions.runAfterSend(ctx, result)`, then return as above.
8. On error in step 6: `await extensions.runOnSendError(ctx, error)`, then **re-throw the original error**.

Edge cases:

- When the email plugin isn't installed, `strapi.plugin('email')` is undefined today and the call throws a `TypeError`. Keep that behaviour, but throw a clear `ApplicationError('The Strapi email plugin is not installed')` instead. Do it only in the default path, since a transport doesn't need the email plugin.
- `meta` must be JSON-serialisable. Document it, but don't validate it.

### 4.4 Admin `/send-email` route

In `controllers/liquid-template.ts` `sendEmail`, pass `{ source: 'admin', adminUserId: ctx.state.user?.id }` as `meta`.

Commit: `feat: run extension hooks and transports around each send`

---

## 5. Server: extra templates and render limits (`utils/render.ts`)

### 5.1 `createEngine`

```ts
type TEngineOptions = {
  baseTemplate?: TBaseTemplate | null;
  templates?: Record<string, string>;
};

const createEngine = ({ baseTemplate, templates }: TEngineOptions = {}) =>
  new Liquid({
    templates: {
      ...(templates ?? {}),
      // The base template wins over an extra template with the same name
      ...(baseTemplate?.referenceId ? { [baseTemplate.referenceId]: baseTemplate.bodyHtml ?? '' } : {}),
    },
    ...RENDER_LIMITS,
  });
```

- `templates` keeps rendering in memory only: no `root`, no `fs`. The existing comment about not reading from disk still holds.
- Naming convention (documented, not enforced): extensions prefix their names, e.g. `partials/<id>`. Base template reference IDs match `REFERENCE_ID_REGEX`, which has no `/`, so a prefixed name never collides with one.

### 5.2 Render limits

LiquidJS 10 supports `parseLimit`, `renderLimit` (ms) and `memoryLimit`. Check the exact option names in the installed `liquidjs` version's `LiquidOptions` type before relying on them. They stop a recursive `{% render %}` or a huge loop from hanging a send.

Add to `utils/constants.ts`:

```ts
export const RENDER_LIMITS = {
  parseLimit: 1_000_000, // characters of template source per parse
  renderLimit: 5_000, // ms of render time
  memoryLimit: 100_000_000, // roughly bytes, as LiquidJS counts it
};
```

Make the limits overridable from the plugin config: in `server/src/config/index.ts`, set `default: { renderLimits: {} }` and validate that each given key is a positive integer. `createEngine` reads `strapi.config.get('plugin::liquid-templates.renderLimits')`. But `render.ts` doesn't receive `strapi`, so pass the merged limits in through `TEngineOptions.limits` from the callers. Keep `render.ts` free of `strapi` so it stays easy to unit-test.

### 5.3 `renderTemplate` and `renderString`

- `renderTemplate({ template, baseTemplate, data, templates?, limits? })`
- `renderString(template, data?, { templates?, limits? } = {})`: subjects and text bodies can also use `{% render "partials/x" %}`.

### 5.4 Callers

| Caller | Change |
|---|---|
| `services/email.ts` `renderLoaded` | pass `templates` to all three renders (HTML, subject, text) |
| `services/utils/generateHtmlTemplate.ts` (admin `/html` preview) | becomes async-aware of extensions: the controller calls `extensions.resolveTemplates()` and passes `templates` in. Keep `generateHtmlTemplate` itself pure, and add a `templates` param. |
| `services/core-template.ts` `renderMessage` / `renderSubject` | fetch `templates` once per update/refresh and pass them. Core templates are rendered at save time, so a partial used in one is baked into the stored message. That is why `refreshAll` (section 6) exists. |

Commit: `feat: render extra templates from extensions and cap render time`

---

## 6. Server: `coreTemplate.refreshAll()`

In `services/core-template.ts`:

- Extract the per-key re-render loop body of `refreshBaseTemplate` into `rerender(key, coreTemplates, templates)`.
- `refreshBaseTemplate(id)` keeps its behaviour, using the helper.
- New `refreshAll()`:
  - re-renders `email_confirmation` and `reset_password` from their stored `bodyHtml`, with their current base template and the current extension templates;
  - writes the store once if anything changed;
  - never touches `object` (the subject). The stored subject is already rendered and its Liquid source isn't kept, so it can't be re-rendered. Document that partials in a core template's subject are rendered at save time only.
  - Errors are logged per key; the other key is still refreshed.

When extensions call it: after anything their `resolveTemplates()` returns has changed, e.g. a partial was edited.

Commit: `feat: add coreTemplate.refreshAll`

---

## 7. Server: `onTemplateSaved` hook

Emit after each successful write, inside the services, so content-API writes are covered too:

| Service method | Event |
|---|---|
| `liquidTemplate.create(data)` | `{ type: 'custom', action: 'create', referenceId, record: created }` |
| `liquidTemplate.update(id, data)` | `{ type: 'custom', action: 'update', … record: updated }` (only if a row was updated) |
| `liquidTemplate.delete(id)` | load the row first, then delete; if the delete returned a row, emit `{ type: 'custom', action: 'delete', record: deletedRow }` |
| `liquidBaseTemplate.create/update/delete` | same, with `type: 'base'`. Keep the existing `refreshCoreTemplates` call before emitting. |
| `coreTemplate.update(key, data)` | `{ type: 'core', action: 'update', referenceId: 'email-confirmation' \| 'reset-password', record: result of findOne }` |

- Always `await extensions.emitTemplateSaved(event)`. It never throws, because the service catches errors.
- `liquidTemplate.delete` currently returns whatever `db.query.delete` returns. Keep that return value.

Commit: `feat: add the onTemplateSaved hook`

---

## 8. Admin: injection zones

### 8.1 Register zones (`admin/src/index.ts`)

```ts
app.registerPlugin({
  id: PLUGIN_ID,
  initializer: Initializer,
  isReady: false,
  name: PLUGIN_ID,
  injectionZones: {
    sideNav: { links: [] },
    editTemplate: { actions: [] },
    templateList: { actions: [] },
  },
  apis: { extensionsApiVersion: 1 },
});
```

Extensions inject from their own admin `bootstrap(app)`:

```ts
app.getPlugin('liquid-templates')?.injectComponent('sideNav', 'links', { name: 'my-ext-links', Component: MyLinks });
```

Check: `Plugin.injectComponent(containerName, blockName, { name, Component })` and `getInjectedComponents(containerName, blockName)` exist in `@strapi/admin` 5 (seen in `dist/admin/src/core/apis/Plugin.d.ts` for 5.66). Check that they also exist in the lowest supported version, 5.15.1. If they don't, raise the peer range in a later release.

### 8.2 Hook to read them: `admin/src/hooks/useInjectedComponents.ts`

```ts
import { useStrapiApp } from '@strapi/strapi/admin';
import { PLUGIN_ID } from '../pluginId';

export const useInjectedComponents = (zone: 'sideNav' | 'editTemplate' | 'templateList', block: string) => {
  const getPlugin = useStrapiApp('LiquidTemplates', (state) => state.getPlugin);
  return getPlugin(PLUGIN_ID)?.getInjectedComponents(zone, block) ?? [];
};
```

Check that `useStrapiApp` is exported from `@strapi/strapi/admin` and how its selector is typed (seen as `StrapiAppContextValue` with `getPlugin` in 5.66).

### 8.3 Where each zone renders

| Zone / block | File | Rendered as | Props passed |
|---|---|---|---|
| `sideNav.links` | `components/SideNavBar/SideNavBar.tsx` | After the existing "Template types" `SubNavSection`, render `{components.map(({ name, Component }) => <Component key={name} />)}`. Extensions render their own `SubNavSection` and `SubNavLink`s. | none |
| `editTemplate.actions` | `components/TemplateForm/TemplateForm.tsx` | New optional prop `headerActions?: React.ReactNode`, rendered in the `Layouts.Header` `primaryAction` area in a `Flex gap={2}` before the Save button. `EditTemplatePage` builds it from the injected components. | `{ type: TTemplateType, templateId: string, referenceId?: string, values: TTemplateFormValues }` (current form values, so an extension can preview unsaved changes) |
| `templateList.actions` | `pages/TemplateList.tsx` | Next to the "Create" `primaryAction`, same `Flex` pattern | `{ type: TTemplateType }` |

- `CreateTemplatePage` gets no actions: there's no saved template yet.
- To get current form values into `headerActions`, `TemplateForm` must expose them. Render `headerActions` as a function prop: `headerActions?: (values: TTemplateFormValues) => React.ReactNode`, called inside Formik's render where `values` exists.
- Export the props types from a new `admin/src/extensions.ts` and from the admin entry (`export type { TEditTemplateActionProps, TTemplateListActionProps } from './extensions'`). The Pro side imports them as types.

### 8.4 Expose the side nav to extensions (optional but recommended)

An extension's own pages should look like part of this plugin, with the same side nav. Add `apis: { extensionsApiVersion: 1, SideNavBar }` so an extension can render `app.getPlugin('liquid-templates').apis.SideNavBar` inside its own `Layouts.Root sideNav={…}`. Note: `apis` is read at the extension's render time with `useStrapiApp`, as in 8.2.

Commit: `feat(admin): add injection zones for extensions`

---

## 9. Unit tests (`server/tests/`)

| File | Cases |
|---|---|
| `render.test.ts` | Base layout wraps the body via `block content`; a body with its own `{% layout %}` isn't wrapped; `{% render "partials/a" %}` resolves from `templates`; a partial including another partial works; the base template beats an extra template with the same name; `{% include "/etc/passwd" %}` fails (no disk access); render limit: a self-recursive partial rejects within ~the limit, not forever; `renderString` renders a partial in a subject; `parseTemplateData` (empty, JSON string, object, array → error, invalid JSON → error). |
| `extensions.test.ts` | Registers and lists in order; duplicate name throws; second transport throws; unregister is idempotent and re-register works; `runBeforeSend` propagates errors; `runAfterSend`/`runOnSendError`/`emitTemplateSaved` swallow and log errors (assert `strapi.log.error` called) and still call later extensions; `resolveTemplates` merges in order, skips a throwing extension and drops non-strings. |
| `email.test.ts` | With a mocked `strapi` (`db.query().findOne`, `plugin('email').service('email').send`, `plugin('liquid-templates').service('extensions')`, `log`): no extensions → email plugin called with `{...options, subject, html, text}` and its return value returned unchanged; hook order `beforeSend → transport → afterSend`; `beforeSend` changing `ctx.options.headers` reaches the transport; transport error → `onSendError` called → original error re-thrown; `beforeSend` error → transport and `onSendError` not called; `meta` defaults to `{ source: 'api' }`; missing email plugin with no transport → clear error. |
| `core-template.test.ts` | `refreshAll` re-renders both keys with a partial; one key failing still refreshes the other; `update` emits `onTemplateSaved`. |

Mocking approach: build a small `createStrapiMock()` in `server/tests/helpers.ts` that returns an object with `log`, `db.query(uid)`, `plugin(name).service(name)`, `store()` and `config.get`. Then call the service factories directly, e.g. `email({ strapi: mock })`. Some files reference the global `strapi`, such as `controllers/utils.ts` and `service()` in controllers. Tests cover services only, but set `globalThis.strapi = mock` in `beforeEach` in case a service touches the global.

Commit: `test: cover rendering, extensions and the send pipeline`

---

## 10. Manual checks in `my-strapi-project`

1. With **no extension**: send from the admin "send test" flow and via `strapi.plugin('liquid-templates').service('email').sendLiquidEmail(...)` from the console (`yarn strapi console`). The email arrives as before, and the return value is the same as 1.3.
2. Edit and save a custom, base and core template. Preview works and nothing appears in the log except existing messages.
3. A **throwaway local extension** in `my-strapi-project/src/index.ts` `bootstrap`:

   ```ts
   const ext = strapi.plugin('liquid-templates').service('extensions');
   ext.register({
     name: 'local-test',
     resolveTemplates: () => ({ 'partials/footer': '<p>Footer {{ company }}</p>' }),
     beforeSend: (ctx) => { strapi.log.info(`before ${ctx.record.referenceId} ${ctx.meta.source}`); },
     afterSend: (_ctx, r) => { strapi.log.info(`after ${r.provider}`); },
     onTemplateSaved: (e) => { strapi.log.info(`saved ${e.type} ${e.action} ${e.referenceId}`); },
   });
   ```

   Then:
   - a template using `{% render "partials/footer", company: "ACME" %}` previews and sends correctly;
   - the log shows `before … admin` / `after strapi-email`;
   - saving shows `saved custom update …`;
   - calling `coreTemplate.refreshAll()` from the console updates the stored core message.

   **Don't commit this to the test app**; remove it after checking.
4. Admin injection: in `my-strapi-project/src/admin/app.tsx` `bootstrap(app)`, inject a dummy `SubNavLink` into `sideNav.links` and a dummy button into `editTemplate.actions`. Check both render and receive `values`. Remove it afterwards.
5. `yarn build`, `yarn verify`, `yarn test:ts:front`, `yarn test:ts:back` and `yarn test:unit` all pass.

---

## 11. README: "Extending" section

Add after the existing usage sections:

- What the extension API is for (one paragraph).
- `apiVersion` and how to check it.
- `register()` with a full example of every hook, and the rule to register in `bootstrap`.
- The `TSendContext` shape and which fields may change in `beforeSend`.
- The transport contract, the single-transport rule, and what happens without one (the Strapi email plugin).
- Error rules: `beforeSend` and transport errors fail the send; other hook errors are logged.
- `resolveTemplates` naming convention (`<prefix>/<name>`), and `coreTemplate.refreshAll()`.
- `onTemplateSaved` events table.
- Admin injection zones table with props.
- The types import path: `strapi-liquid-templates/strapi-server`.

Don't add the link to any paid add-on in this release. Decide that separately later, after checking the Strapi Marketplace guidelines on links to paid add-ons.

Commit: `docs: document the extension api`

---

## 12. Release

1. Open a PR from `feat/extensions-api` to `main`. CI must be green on Node 22, 24 and 26.
2. Run the **Release Preview** workflow on the branch. It must say **1.4.0** (minor). If it says 2.0.0, a commit has `BREAKING CHANGE` or `!`: reword it before merging.
3. Merge to `main`, then merge `main` into `release`. `release.yml` publishes 1.4.0 to npm via trusted publishing.
4. Check on npmjs.com that 1.4.0's `dist/server/src/index.d.ts` contains the exported extension types.
5. In `my-strapi-project`, run the manual checks again against the published 1.4.0 instead of the local `resolve` path, if practical.

## 13. Done when

- 1.4.0 is on npm.
- With no extension, behaviour is identical to 1.3.x (manual check 1 and `email.test.ts` "no extensions").
- An extension can supply a transport, hooks, partials and admin UI without touching this repo's files.

## 14. Open items to verify while building

- `liquidjs` option names for limits in the installed version.
- `injectComponent`, `getInjectedComponents` and `useStrapiApp` in Strapi **5.15.1** (the lowest peer). The peer range stays `^5.15.1` unless an API used here is missing there. In that case, raise the floor to the first 5.x version that has it, and say so in the release notes.
- That `export type *` survives the `strapi-plugin build` declaration output.
- Whether `ctx.state.user` holds the admin user in admin routes in Strapi 5 (for `meta.adminUserId`).
