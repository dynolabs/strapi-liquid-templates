import { yup, validateYupSchema } from '@strapi/utils';

import { REFERENCE_ID_REGEX } from '../utils/constants';

const SIMPLE_EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

/** Accepts `email@example.com` or `Name <email@example.com>` */
const isEmailAddress = (value: string) => {
  const match = value.trim().match(/<([^<>]+)>$/);
  return SIMPLE_EMAIL.test(match ? match[1].trim() : value.trim());
};

const emailAddress = (label: string) =>
  yup
    .string()
    .test(
      'email-address',
      `Invalid "${label}" email address`,
      (value) => value === undefined || value === null || isEmailAddress(value)
    );

/** One address or an array of addresses */
const emailAddressList = (label: string, required = false) =>
  yup.lazy((value) => {
    if (Array.isArray(value)) {
      const list = yup.array().of(emailAddress(label).required());
      return required ? list.min(1, `"${label}" is required`).required() : list;
    }
    const single = emailAddress(label);
    return required ? single.required(`"${label}" is required`) : single.nullable();
  });

const referenceId = () =>
  yup.string().required().matches(REFERENCE_ID_REGEX, 'referenceId must be in kebab-case');

const isJsonObject = (value?: string | null) => {
  if (value === undefined || value === null || value === '') return true;
  try {
    const parsed = JSON.parse(value);
    return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed);
  } catch {
    return false;
  }
};

const sampleData = () =>
  yup.string().nullable().test('is-json', 'sampleData must be a JSON object', isJsonObject);

/** A base template ID, or null to remove it */
const baseTemplateId = () =>
  yup
    .mixed()
    .nullable()
    .test(
      'is-id',
      'baseTemplate must be a base template ID',
      (value) =>
        value === undefined ||
        value === null ||
        (typeof value === 'number' && Number.isInteger(value) && value > 0) ||
        (typeof value === 'string' && /^[1-9][0-9]*$/.test(value))
    );

const templateBody = yup.object().shape({
  referenceId: referenceId(),
  name: yup.string().nullable(),
  subject: yup.string().nullable(),
  bodyHtml: yup.string().required(),
  bodyText: yup.string().nullable(),
  sampleData: sampleData(),
  baseTemplate: baseTemplateId(),
});

const htmlPreviewBody = yup.object().shape({
  template: yup.string().required(),
  sampleData: sampleData(),
  baseTemplate: yup
    .object()
    .shape({
      referenceId: referenceId(),
      bodyHtml: yup.string().nullable(),
    })
    .nullable()
    .default(null),
});

const emailOptions = yup.object().shape({
  to: emailAddressList('to', true),
  cc: emailAddressList('cc'),
  bcc: emailAddressList('bcc'),
  from: emailAddress('from').nullable(),
  replyTo: emailAddressList('replyTo'),
  attachment: yup.mixed().notRequired(),
  attachments: yup.mixed().notRequired(),
  headers: yup.mixed().notRequired(),
});

const emailTemplate = yup.object().shape({
  referenceId: referenceId(),
  subject: yup.string().nullable(),
});

const sendEmailBody = yup.object().shape({
  options: emailOptions.required(),
  template: emailTemplate.required(),
  data: yup.mixed().nullable(),
});

const HTTP_URL = /^https?:\/\/[^\s"'<>]+$/i;

/** Empty, or an http(s) URL */
const optionalUrl = (label: string) =>
  yup
    .string()
    .nullable()
    .test(
      'url',
      `"${label}" must start with http:// or https://`,
      (value) => !value || HTTP_URL.test(value)
    );

const brandBody = yup.object().shape({
  name: yup.string().nullable().max(100),
  logoUrl: optionalUrl('logoUrl'),
  logoOnDarkUrl: optionalUrl('logoOnDarkUrl'),
  logoHeight: yup.number().nullable().integer().min(16).max(120),
  color: yup
    .string()
    .required()
    .matches(/^#[0-9a-fA-F]{6}$/, 'color must be a hex colour like #3a4bd8'),
  websiteUrl: optionalUrl('websiteUrl'),
  supportEmail: yup
    .string()
    .nullable()
    .test(
      'email',
      'Invalid "supportEmail" email address',
      (value) => !value || SIMPLE_EMAIL.test(value)
    ),
  address: yup.string().nullable().max(300),
});

const brandPreviewBody = yup.object().shape({
  design: yup.string().nullable().max(100),
  brand: brandBody.required(),
});

const useLibraryBody = yup.object().shape({
  design: yup.string().nullable().max(100),
  target: yup.string().oneOf(['custom', 'core']).nullable(),
  name: yup.string().nullable().max(255),
  referenceId: yup
    .string()
    .nullable()
    .matches(REFERENCE_ID_REGEX, {
      message: 'referenceId must be in kebab-case',
      excludeEmptyString: true,
    }),
});

/**
 * Throws a `ValidationError` when `body` doesn't match. Typed by hand: the inferred type
 * names yup's internals inside `@strapi/utils`, which declaration files can't reference.
 */
type TValidator = (body: unknown, errorMessage?: string) => Promise<unknown>;

const validateTemplateBody: TValidator = validateYupSchema(templateBody);
const validateHtmlPreviewBody: TValidator = validateYupSchema(htmlPreviewBody);
const validateEmailOptions: TValidator = validateYupSchema(emailOptions);
const validateEmailTemplate: TValidator = validateYupSchema(emailTemplate);
const validateSendEmailBody: TValidator = validateYupSchema(sendEmailBody);
const validateBrandBody: TValidator = validateYupSchema(brandBody);
const validateBrandPreviewBody: TValidator = validateYupSchema(brandPreviewBody);
const validateUseLibraryBody: TValidator = validateYupSchema(useLibraryBody);

export {
  isJsonObject,
  validateTemplateBody,
  validateHtmlPreviewBody,
  validateEmailOptions,
  validateEmailTemplate,
  validateSendEmailBody,
  validateBrandBody,
  validateBrandPreviewBody,
  validateUseLibraryBody,
};
