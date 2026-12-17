/**
 * Public types of the extension API. Other plugins import them as types only:
 * `import type { TLiquidTemplatesExtension } from 'strapi-liquid-templates/strapi-server'`
 */

export type TTemplateData = Record<string, unknown>;

export type TAddress = string | string[];

/** What callers pass to `sendLiquidEmail` */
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
  /** Overrides the template's subject. Liquid variables are rendered. */
  subject?: string;
};

/** @deprecated Use `TEmailTemplateRef` */
export type TEmailTemplate = TEmailTemplateRef;

export type TRenderedEmail = {
  subject: string;
  html: string;
  text: string;
};

/** Where a send came from. Extensions may use their own values. */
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
 * Shared by every hook of one send. `options`, `rendered`, `meta` and `state`
 * may be changed in `beforeSend`; treat them as read-only after that.
 */
export type TSendContext = {
  options: TEmailOptions;
  template: TEmailTemplateRef;
  data: TTemplateData;
  meta: TSendMeta;
  rendered: TRenderedEmail;
  record: TTemplateRecord;
  /** Free space for extensions to pass values between their hooks */
  state: Record<string, unknown>;
};

/** The message a transport sends: the caller's options with the rendered content */
export type TOutgoingEmail = TEmailOptions & TRenderedEmail;

export type TSendResult = {
  /** The provider's message id, when it returns one */
  messageId?: string;
  /** Short name of whatever sent the email, e.g. `strapi-email` */
  provider: string;
  /** The provider's raw response */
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
  /** The row after the change; for a delete, the row that was deleted */
  record: Record<string, unknown>;
};

/** A layout of the template library. It becomes a base template when a template that uses it is added. */
export type TLibraryLayout = {
  /** Unique id, e.g. `clean` */
  id: string;
  name: string;
  /** Reference ID of the base template it becomes */
  referenceId: string;
  /** Liquid HTML with `{% block content %}` (and optionally `preheader` and `footer_note` blocks) */
  bodyHtml: string;
};

/** A ready-made template of the template library */
export type TLibraryTemplate = {
  /** Unique id, e.g. `welcome` */
  id: string;
  name: string;
  description: string;
  /** e.g. `account`, `orders`, `billing`, `messages`, `newsletters` */
  category: string;
  /** Id of a library layout */
  layout: string;
  /** Reference ID the copy gets (a number is added when it's taken) */
  referenceId: string;
  subject: string;
  bodyHtml: string;
  bodyText?: string;
  sampleData: TTemplateData;
  /** Also usable as this users-permissions email */
  coreTemplate?: 'email_confirmation' | 'reset_password';
};

/** What an extension adds to the template library */
export type TLibraryContribution = {
  templates?: TLibraryTemplate[];
  layouts?: TLibraryLayout[];
};

export type TLiquidTemplatesExtension = {
  /** Unique name, e.g. the extension's plugin id */
  name: string;
  /** Sends every email instead of the Strapi email plugin. Only one extension may set it. */
  transport?: TTransport;
  /** Runs before sending. Throwing aborts the send. */
  beforeSend?(context: TSendContext): void | Promise<void>;
  /** Runs after a successful send. Errors are logged and ignored. */
  afterSend?(context: TSendContext, result: TSendResult): void | Promise<void>;
  /** Runs when sending failed; the error is re-thrown afterwards. Errors are logged and ignored. */
  onSendError?(context: TSendContext, error: unknown): void | Promise<void>;
  /** Extra templates for `{% render %}` and `{% include %}`, keyed by name (e.g. `partials/footer`) */
  resolveTemplates?(): Record<string, string> | Promise<Record<string, string>>;
  /** Runs after a template is created, updated or deleted. Errors are logged and ignored. */
  onTemplateSaved?(event: TTemplateSavedEvent): void | Promise<void>;
  /** Templates and layouts to add to the template library (extension API 2) */
  library?(): TLibraryContribution | Promise<TLibraryContribution>;
};
