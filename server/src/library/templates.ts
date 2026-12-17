import type { TLibraryLayout, TLibraryTemplate } from '../extensions/types';
import {
  blocks,
  button,
  codeBox,
  detailRows,
  divider,
  eyebrow,
  heading,
  linkFallback,
  MUTED,
  outlineButton,
  paragraph,
  quote,
  stack,
  steps,
  strong,
} from './blocks';
import { LAYOUT_HTML } from './layouts.generated';

export const CLEAN_LAYOUT: TLibraryLayout = {
  id: 'clean',
  name: 'Clean',
  referenceId: 'library-clean',
  bodyHtml: LAYOUT_HTML.clean,
};

const small = { size: 14, color: MUTED };
const smaller = { size: 13, color: MUTED };

/**
 * The free templates. Reset password and Confirm email use only the variables
 * users-permissions passes (URL, CODE, TOKEN, USER), so they also work as its
 * built-in emails.
 */
export const FREE_TEMPLATES: TLibraryTemplate[] = [
  {
    id: 'welcome',
    name: 'Welcome',
    description: 'Greets a new user and points to three first steps.',
    category: 'account',
    layout: 'clean',
    referenceId: 'welcome',
    subject: 'Welcome to {{ BRAND.name }}, {{ user.firstName }}',
    bodyHtml: blocks({
      preheader: 'Your account is ready. Here is how to get started.',
      content: stack(
        heading('Welcome to {{ BRAND.name }}, {{ user.firstName }}'),
        paragraph("Your account is ready. Here's what most people do in their first ten minutes."),
        steps([
          ['Complete your profile', 'Add your name and photo so your team knows who you are.'],
          ['Invite your team', 'Work together from day one. Roles can be changed at any time.'],
          ['Read the quick-start guide', 'Learn the basics in about five minutes.'],
        ]),
        button('Open your dashboard', '{{ dashboardUrl }}'),
        paragraph(
          'Need a hand? Just reply to this email. A real person reads every message.',
          small
        )
      ),
      footerNote:
        "You're receiving this email because you created an account with {{ BRAND.name }}.",
    }),
    sampleData: {
      user: { firstName: 'Alex', email: 'alex@example.com' },
      dashboardUrl: 'https://example.com/dashboard',
    },
  },
  {
    id: 'confirm-email',
    name: 'Confirm your email',
    description: 'Asks a new user to confirm their email address.',
    category: 'account',
    layout: 'clean',
    referenceId: 'confirm-email',
    coreTemplate: 'email_confirmation',
    subject: 'Confirm your email address',
    bodyHtml: blocks({
      preheader: 'One more step to finish setting up your account.',
      content: stack(
        heading('Confirm your email address'),
        paragraph(
          `Hi {{ USER.username }}, please confirm that ${strong('{{ USER.email }}')} is your email address. This keeps your account secure and makes sure you receive important updates.`
        ),
        button('Confirm email address', '{{ URL }}?confirmation={{ CODE }}'),
        paragraph('This link expires in 24 hours.', smaller),
        divider(),
        linkFallback('{{ URL }}?confirmation={{ CODE }}')
      ),
      footerNote:
        "If you didn't create an account with {{ BRAND.name }}, you can safely ignore this email.",
    }),
    sampleData: {
      URL: 'https://example.com/api/auth/email-confirmation',
      CODE: '8f2c1d6e9a',
      USER: { username: 'Alex', email: 'alex@example.com' },
    },
  },
  {
    id: 'reset-password',
    name: 'Reset password',
    description: 'Sends a link to choose a new password.',
    category: 'account',
    layout: 'clean',
    referenceId: 'reset-password',
    coreTemplate: 'reset_password',
    subject: 'Reset your password',
    bodyHtml: blocks({
      preheader: 'We received a request to reset your password.',
      content: stack(
        heading('Reset your password'),
        paragraph(
          'Hi {{ USER.username }}, we received a request to reset the password for your {{ BRAND.name }} account. Use the button below to choose a new one.'
        ),
        button('Reset password', '{{ URL }}?code={{ TOKEN }}'),
        paragraph(
          "Didn't request this? You can ignore this email. Your password won't change.",
          small
        ),
        divider(),
        linkFallback('{{ URL }}?code={{ TOKEN }}')
      ),
      footerNote: 'This email was sent to {{ USER.email }} because a password reset was requested.',
    }),
    sampleData: {
      URL: 'https://example.com/reset-password',
      TOKEN: '4b7e90c2f1',
      USER: { username: 'Alex', email: 'alex@example.com' },
    },
  },
  {
    id: 'sign-in-code',
    name: 'Sign-in code',
    description: 'A one-time code, with an optional sign-in link.',
    category: 'account',
    layout: 'clean',
    referenceId: 'sign-in-code',
    subject: 'Your {{ BRAND.name }} sign-in code is {{ code }}',
    bodyHtml: blocks({
      preheader: 'The code expires in {{ expiresInMinutes }} minutes.',
      content: stack(
        heading('Your sign-in code'),
        paragraph(`Enter this code to sign in as ${strong('{{ email }}')}.`),
        codeBox('{{ code }}', 'Expires in {{ expiresInMinutes }} minutes'),
        `{% if signInUrl %}${paragraph('You can also sign in with a one-time link:', { size: 14 })}<div style="height: 12px; line-height: 12px; font-size: 0">&nbsp;</div>${outlineButton('Sign in with a link', '{{ signInUrl }}')}{% endif %}`,
        divider(),
        paragraph(
          "Didn't try to sign in? Someone may have typed your email address by mistake. Nobody can sign in without this code, so you can ignore this email.",
          smaller
        )
      ),
      footerNote:
        'For your security, never share this code. {{ BRAND.name }} will never ask you for it.',
    }),
    sampleData: {
      email: 'alex@example.com',
      code: '482915',
      expiresInMinutes: 10,
      signInUrl: 'https://example.com/sign-in?token=c1d4e7',
    },
  },
  {
    id: 'contact-received',
    name: 'Contact form received',
    description: 'Confirms a message from your contact form, with a copy of it.',
    category: 'messages',
    layout: 'clean',
    referenceId: 'contact-received',
    subject: 'We received your message [#{{ reference }}]',
    bodyHtml: blocks({
      preheader: 'Thanks for getting in touch. We usually reply within one business day.',
      content: stack(
        heading('We received your message'),
        paragraph(
          "Hi {{ name }}, thanks for getting in touch. A member of our team will reply within one business day. Here's a copy of your message for your records."
        ),
        detailRows([
          ['Reference', '#{{ reference }}'],
          ['Topic', '{{ topic }}'],
          ['Received', '{{ receivedAt }}'],
        ]),
        quote('{{ message | newline_to_br }}'),
        paragraph(
          'To add more details, simply reply to this email. Your reply goes to the same conversation.',
          small
        )
      ),
      footerNote: "You're receiving this because you sent us a message through our contact form.",
    }),
    sampleData: {
      name: 'Alex',
      reference: '10482',
      topic: 'Billing',
      receivedAt: '17 December 2026, 10:12',
      message:
        "Hello, can I switch my plan from monthly to yearly billing without losing the projects I've already set up? Thanks!",
    },
  },
  {
    id: 'simple-message',
    name: 'Simple message',
    description: 'A heading, a few lines and an optional button, all from your data.',
    category: 'messages',
    layout: 'clean',
    referenceId: 'simple-message',
    subject: '{{ title }}',
    bodyHtml: blocks({
      preheader: '{{ preview }}',
      content: stack(
        `{% if label %}${eyebrow('{{ label }}', '{{ BRAND.color }}')}{% endif %}${heading('{{ title }}')}`,
        paragraph('{{ message }}'),
        `{% if action.url %}${button('{{ action.label }}', '{{ action.url }}')}{% endif %}`,
        `{% if note %}${paragraph('{{ note }}', smaller)}{% endif %}`
      ),
      footerNote: '{{ reason }}',
    }),
    sampleData: {
      label: 'Export complete',
      title: 'Your export is ready',
      preview: 'Products export · 1,284 entries · available for 7 days.',
      message:
        'Hi Alex, the export you started earlier today has finished. You can download the file for the next 7 days.',
      action: {
        label: 'Download file',
        url: 'https://example.com/exports/products-2026-12-17.csv',
      },
      note: 'Available until 24 December 2026.',
      reason: "You're receiving this because you started an export.",
    },
  },
];
