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

/**
 * The template library. Each email is written once, as content (`TLibraryEmail`), and a
 * design (`TLibraryDesign`) lays it out. Every email is available in every design.
 * Text in emails is Liquid: `{{ order.total }}`, `{{ BRAND.name }}`.
 */

/** A coloured label above the title, or a status */
export type TLibraryTone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger';

/** The top of an email. Designs place it in the card or in a band of colour. */
export type TLibraryHero = {
  /** A short label above the title, e.g. `Order confirmed` */
  label?: string;
  tone?: TLibraryTone;
  title: string;
  intro?: string;
  /** A large figure, e.g. the total paid */
  figure?: { value: string; caption?: string };
};

/** Shown only when this Liquid condition is true, e.g. `signInUrl != blank` */
type TIf = { if?: string };

/** The building blocks of an email body. `list` names an array in the data. */
export type TLibraryBlock = TIf &
  (
    | { type: 'text'; text: string; small?: boolean }
    | { type: 'button'; label: string; url: string; secondary?: boolean }
    | { type: 'link'; url: string }
    | { type: 'divider' }
    | { type: 'steps'; items: Array<{ title: string; text: string }> }
    | { type: 'details'; rows: Array<[string, string]> }
    /** `list` items: `name`, `details`, `price` and optionally `imageUrl` */
    | { type: 'items'; list: string; title?: string }
    /** `list` items: `label`, `value`; the last one is the total */
    | { type: 'totals'; list: string }
    | { type: 'code'; value: string; caption?: string }
    | { type: 'reference'; label: string; value: string; caption?: string }
    | { type: 'quote'; text: string }
    /** `list` items are strings */
    | { type: 'checklist'; list: string }
    /** `list` items: `label`, `date`, `done` */
    | { type: 'tracker'; list: string }
    /** `list` items: `title`, `text`, `url` */
    | { type: 'stories'; list: string; title?: string }
    /** `list` items: `title`, `text` */
    | { type: 'highlights'; list: string }
    | { type: 'note'; title: string; text: string }
    | { type: 'image'; src: string; alt?: string }
    /** Liquid HTML, as is */
    | { type: 'html'; html: string }
  );

/** One email of the template library */
export type TLibraryEmail = {
  /** Unique id, e.g. `welcome` */
  id: string;
  name: string;
  description: string;
  /** e.g. `account`, `orders`, `billing`, `bookings`, `messages`, `newsletters` */
  category: string;
  subject: string;
  /** The preview text inboxes show after the subject */
  preheader: string;
  hero: TLibraryHero;
  blocks: TLibraryBlock[];
  /** Small print above the footer: why the reader got this email */
  footerNote?: string;
  sampleData: TTemplateData;
  /** Also usable as this users-permissions email */
  coreTemplate?: 'email_confirmation' | 'reset_password';
};

/** How a design styles the blocks. Colours can be Liquid, e.g. `{{ BRAND.color }}`. */
export type TLibraryTheme = {
  /** Dark designs get lighter status colours */
  dark?: boolean;
  font: string;
  /** Font of titles, and of body text when `serif` is set */
  headingFont?: string;
  serif?: boolean;
  /** Headings and strong text */
  text: string;
  /** Paragraphs */
  body: string;
  /** Small print and labels */
  muted: string;
  /** Rules between rows */
  line: string;
  /** Background of boxes: totals, codes, quotes */
  panel: string;
  /** Colours of the hero, when the layout puts it on a coloured band */
  hero?: { text: string; body: string; label: string };
  title: { size: number; weight: number; tracking?: string };
  /** Boxes: corner radius, border and an optional offset shadow */
  box: { radius: number; border: string; shadow?: string };
  button: {
    radius: number;
    background?: string;
    color?: string;
    border?: string;
    shadow?: string;
    weight?: number;
  };
  /** How the hero label looks */
  label: 'caps' | 'pill' | 'italic' | 'code';
  steps: 'numbered' | 'solid' | 'tiles' | 'cards' | 'roman';
  details: 'rows' | 'lines' | 'grid' | 'tiles' | 'ledger';
  /** Tile backgrounds, used in turn; defaults to `BRAND.colorSoft` */
  tints?: string[];
  /** Detail values in a monospace font */
  mono?: boolean;
};

/**
 * A design of the template library. Its layout becomes a base template with
 * `{% block hero %}`, `{% block content %}`, `{% block preheader %}` and
 * `{% block footer_note %}`.
 */
export type TLibraryDesign = {
  /** Unique id, e.g. `clean` */
  id: string;
  name: string;
  description: string;
  /** Reference ID of the base template the layout becomes, e.g. `library-clean` */
  referenceId: string;
  layoutHtml: string;
  theme: TLibraryTheme;
  /** Background and accent of the design's swatch in the admin; `brand` stands for the brand colour */
  swatch: [string, string];
};

/** What an extension adds to the template library */
export type TLibraryContribution = {
  designs?: TLibraryDesign[];
  emails?: TLibraryEmail[];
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
  /** Designs and emails to add to the template library (extension API 2) */
  library?(): TLibraryContribution | Promise<TLibraryContribution>;
};
