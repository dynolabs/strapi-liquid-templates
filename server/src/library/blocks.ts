/**
 * Email-safe building blocks for the library templates: tables and inline
 * styles only, so they render the same in Outlook, Gmail and Apple Mail.
 * They go inside a layout's content block (about 488 px wide).
 */

export const INK = '#111827';
export const BODY = '#4b5563';
export const MUTED = '#6b7280';
export const LINE = '#e8eaef';
export const SUBTLE = '#f9fafb';

const TABLE = 'role="presentation" border="0" cellpadding="0" cellspacing="0"';

/** Stacks blocks with 24 px between them */
export const stack = (...blocks: Array<string | false | null | undefined>) => {
  const rows = blocks.filter(Boolean) as string[];
  // One block per line, so the template stays readable in the editor
  return `<table ${TABLE} width="100%" style="width: 100%">\n${rows
    .map(
      (block, index) =>
        `<tr><td style="padding: 0 0 ${index === rows.length - 1 ? 0 : 24}px">\n${block}\n</td></tr>`
    )
    .join('\n')}\n</table>`;
};

export const heading = (text: string) =>
  `<h1 style="margin: 0; font-size: 24px; line-height: 1.3; font-weight: 600; letter-spacing: -0.01em; color: ${INK}">${text}</h1>`;

export const paragraph = (text: string, { size = 15, color = BODY } = {}) =>
  `<p style="margin: 0; font-size: ${size}px; line-height: 1.65; color: ${color}">${text}</p>`;

export const strong = (text: string) =>
  `<strong style="color: ${INK}; font-weight: 600">${text}</strong>`;

export const eyebrow = (text: string, color = MUTED) =>
  `<p style="margin: 0 0 10px; font-size: 11px; line-height: 1.4; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: ${color}">${text}</p>`;

/** A button that also works in Outlook: the colour sits on the cell */
export const button = (label: string, href: string) =>
  `<table ${TABLE} style="border-collapse: separate"><tr><td align="center" bgcolor="{{ BRAND.color }}" style="border-radius: 6px; background: {{ BRAND.color }}"><a href="${href}" target="_blank" style="display: inline-block; padding: 12px 22px; font-size: 14px; line-height: 20px; font-weight: 600; color: {{ BRAND.buttonTextColor }}; text-decoration: none; border-radius: 6px">${label}</a></td></tr></table>`;

export const outlineButton = (label: string, href: string) =>
  `<table ${TABLE} style="border-collapse: separate"><tr><td align="center" style="border: 1px solid #d1d5db; border-radius: 6px; background: #ffffff"><a href="${href}" target="_blank" style="display: inline-block; padding: 11px 20px; font-size: 14px; line-height: 20px; font-weight: 600; color: ${INK}; text-decoration: none; border-radius: 6px">${label}</a></td></tr></table>`;

export const divider = () =>
  `<table ${TABLE} width="100%" style="width: 100%"><tr><td style="border-top: 1px solid ${LINE}; font-size: 0; line-height: 0; height: 1px">&nbsp;</td></tr></table>`;

/** Label and value rows in a bordered box */
export const detailRows = (rows: Array<[string, string]>) =>
  `<table ${TABLE} width="100%" style="width: 100%; border: 1px solid ${LINE}; border-radius: 8px; border-collapse: separate">${rows
    .map(
      ([label, value], index) =>
        `<tr><td style="padding: 11px 16px; font-size: 14px; line-height: 1.5; color: ${MUTED};${index ? ` border-top: 1px solid ${LINE};` : ''}">${label}</td><td align="right" style="padding: 11px 16px; font-size: 14px; line-height: 1.5; color: ${INK}; text-align: right;${index ? ` border-top: 1px solid ${LINE};` : ''}">${value}</td></tr>`
    )
    .join('')}</table>`;

/** A grey box for quoted text */
export const quote = (text: string) =>
  `<table ${TABLE} width="100%" style="width: 100%; border: 1px solid ${LINE}; border-radius: 8px; border-collapse: separate; background: ${SUBTLE}"><tr><td style="padding: 16px 18px; font-size: 14px; line-height: 1.65; color: ${BODY}">${text}</td></tr></table>`;

/** A one-time code in large type */
export const codeBox = (code: string, caption: string) =>
  `<table ${TABLE} width="100%" style="width: 100%; border: 1px solid ${LINE}; border-radius: 8px; border-collapse: separate; background: ${SUBTLE}"><tr><td align="center" style="padding: 28px 24px 8px; font-size: 34px; line-height: 1.2; font-weight: 600; letter-spacing: 0.3em; color: ${INK}; font-family: ui-monospace, Menlo, Consolas, 'Courier New', monospace">${code}</td></tr><tr><td align="center" style="padding: 0 24px 26px; font-size: 13px; line-height: 1.5; color: ${MUTED}">${caption}</td></tr></table>`;

/** The link of the button, to copy when the button doesn't work */
export const linkFallback = (href: string) =>
  `${paragraph('Button not working? Paste this link into your browser:', { size: 13, color: MUTED })}<table ${TABLE} width="100%" style="width: 100%; margin-top: 8px; border: 1px solid ${LINE}; border-radius: 6px; border-collapse: separate; background: ${SUBTLE}"><tr><td style="padding: 10px 12px; font-size: 12px; line-height: 1.5; color: ${BODY}; font-family: ui-monospace, Menlo, Consolas, monospace; word-break: break-all">${href}</td></tr></table>`;

/** Numbered steps with a line between them */
export const steps = (items: Array<[string, string]>) =>
  `<table ${TABLE} width="100%" style="width: 100%; border-top: 1px solid ${LINE}; border-bottom: 1px solid ${LINE}">${items
    .map(
      ([title, text], index) =>
        `<tr><td width="44" valign="top" style="padding: 16px 0;${index ? ` border-top: 1px solid ${LINE};` : ''}"><table ${TABLE}><tr><td align="center" valign="middle" width="30" height="30" bgcolor="{{ BRAND.colorSoft }}" style="width: 30px; height: 30px; border-radius: 15px; background: {{ BRAND.colorSoft }}; font-size: 13px; font-weight: 700; color: {{ BRAND.color }}">${index + 1}</td></tr></table></td><td valign="top" style="padding: 16px 0;${index ? ` border-top: 1px solid ${LINE};` : ''}"><p style="margin: 0; font-size: 15px; line-height: 1.5; font-weight: 600; color: ${INK}">${title}</p><p style="margin: 2px 0 0; font-size: 14px; line-height: 1.55; color: ${MUTED}">${text}</p></td></tr>`
    )
    .join('')}</table>`;

/** Wraps a template body in the blocks a layout fills */
export const blocks = ({
  preheader,
  content,
  footerNote,
}: {
  preheader: string;
  content: string;
  footerNote?: string;
}) =>
  `{% block preheader %}${preheader}{% endblock %}\n{% block content %}\n${content}\n{% endblock %}` +
  (footerNote ? `\n{% block footer_note %}${footerNote}{% endblock %}` : '');
