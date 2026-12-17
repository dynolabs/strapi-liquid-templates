/**
 * Lays out a library email in a design. The result is Liquid HTML for the
 * design's layout: tables and inline styles only, so it renders the same in
 * Outlook, Gmail and Apple Mail. Blocks sit in a column about 490 px wide.
 */
import type {
  TLibraryBlock,
  TLibraryEmail,
  TLibraryHero,
  TLibraryTheme,
  TLibraryTone,
} from '../extensions/types';

const TABLE = 'role="presentation" border="0" cellpadding="0" cellspacing="0"';
/** A full-width table; `style` is added to its own */
const full = (style = '') =>
  `${TABLE} width="100%" style="width: 100%; border-collapse: separate${style ? `; ${style}` : ''}"`;
const FULL = full();
const MONO = "ui-monospace, Menlo, Consolas, 'Courier New', monospace";
const BRAND = '{{ BRAND.color }}';

type TTheme = TLibraryTheme;

const TONES: Record<
  Exclude<TLibraryTone, 'neutral' | 'brand'>,
  { light: string[]; dark: string[] }
> = {
  success: { light: ['#15803d', '#dcfce7'], dark: ['#4ade80', '#12301f'] },
  warning: { light: ['#b45309', '#fef3c7'], dark: ['#fbbf24', '#3a2a0c'] },
  danger: { light: ['#b91c1c', '#fee2e2'], dark: ['#f87171', '#3b1416'] },
};

/** Text and background colours of a tone */
const toneColors = (theme: TTheme, tone: TLibraryTone = 'neutral', onHero = false) => {
  if (tone === 'neutral')
    return [onHero && theme.hero ? theme.hero.label : theme.muted, theme.panel];
  if (tone === 'brand') {
    return [
      onHero && theme.hero ? theme.hero.label : theme.dark ? '{{ BRAND.colorLight }}' : BRAND,
      '{{ BRAND.colorSoft }}',
    ];
  }
  const [text, background] = TONES[tone][theme.dark ? 'dark' : 'light'];
  return [text, background];
};

const bodyFont = (theme: TTheme) => (theme.serif && theme.headingFont) || theme.font;
const headingFont = (theme: TTheme) => theme.headingFont || theme.font;
const tracking = (theme: TTheme) =>
  theme.title.tracking ? ` letter-spacing: ${theme.title.tracking};` : '';
const boxStyle = (theme: TTheme, background: string) =>
  `background: ${background}; border: ${theme.box.border}; border-radius: ${theme.box.radius}px;${theme.box.shadow ? ` box-shadow: ${theme.box.shadow};` : ''}`;
const tintAt = (theme: TTheme, index: number) =>
  theme.tints?.length ? theme.tints[index % theme.tints.length] : '{{ BRAND.colorSoft }}';
/** Liquid for the n-th tint in a loop; dark designs get a quiet tile */
const loopTint = (theme: TTheme) =>
  theme.dark
    ? theme.line
    : theme.tints?.length
      ? `{% cycle ${theme.tints.map((tint) => `'${tint}'`).join(', ')} %}`
      : '{{ BRAND.colorSoft }}';

const p = (
  theme: TTheme,
  text: string,
  { size = theme.serif ? 17 : 15, color = theme.body, margin = '0' } = {}
) =>
  `<p style="margin: ${margin}; font-family: ${bodyFont(theme)}; font-size: ${size}px; line-height: 1.65; color: ${color}">${text}</p>`;

const small = (theme: TTheme, text: string, margin = '0') =>
  `<p style="margin: ${margin}; font-family: ${theme.font}; font-size: 13px; line-height: 1.55; color: ${theme.muted}">${text}</p>`;

const subheading = (theme: TTheme, text: string) =>
  theme.serif
    ? `<p style="margin: 0 0 10px; font-family: ${headingFont(theme)}; font-size: 13px; font-style: italic; color: ${theme.muted}">${text}</p>`
    : `<p style="margin: 0 0 10px; font-family: ${theme.font}; font-size: 11px; line-height: 1.4; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: ${theme.muted}">${text}</p>`;

// ------------------------------------------------------------------ Hero

const label = (theme: TTheme, text: string, tone: TLibraryTone | undefined, onHero: boolean) => {
  const [color, background] = toneColors(theme, tone, onHero);
  switch (theme.label) {
    case 'pill': {
      const bg = onHero
        ? 'rgba(255,255,255,0.18)'
        : tone && tone !== 'neutral'
          ? background
          : theme.panel;
      const fg = onHero ? '#ffffff' : color === theme.muted ? theme.text : color;
      const border =
        theme.box.border.startsWith('2px') && !onHero ? ` border: ${theme.box.border};` : '';
      return `<table ${TABLE} style="border-collapse: separate; margin: 0 0 16px"><tr><td style="padding: 5px 12px; border-radius: 999px; background: ${bg};${border} font-family: ${theme.font}; font-size: 12px; line-height: 1.4; font-weight: 700; color: ${fg}">${text}</td></tr></table>`;
    }
    case 'italic':
      return `<p style="margin: 0 0 12px; font-family: ${headingFont(theme)}; font-size: 14px; font-style: italic; color: ${color === theme.muted ? BRAND : color}">${text}</p>`;
    case 'code':
      return `<p style="margin: 0 0 14px; font-family: ${MONO}; font-size: 12px; line-height: 1.5; color: ${color === theme.muted ? '{{ BRAND.colorLight }}' : color}">// ${text}</p>`;
    default:
      return `<p style="margin: 0 0 12px; font-family: ${theme.font}; font-size: 12px; line-height: 1.4; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: ${color}">${text}</p>`;
  }
};

/** The hero; `onBand` when the layout puts it on a band of colour */
export const renderHero = (hero: TLibraryHero, theme: TTheme, onBand: boolean) => {
  const text = onBand && theme.hero ? theme.hero.text : theme.text;
  const body = onBand && theme.hero ? theme.hero.body : theme.body;
  const parts = [
    hero.label ? label(theme, hero.label, hero.tone, onBand) : '',
    `<h1 style="margin: 0; font-family: ${headingFont(theme)}; font-size: ${theme.title.size}px; line-height: 1.2; font-weight: ${theme.title.weight};${tracking(theme)} color: ${text}">${hero.title}</h1>`,
  ];
  if (hero.figure) {
    parts.push(
      `<p style="margin: 14px 0 0; font-family: ${headingFont(theme)}; font-size: ${Math.round(theme.title.size * 1.45)}px; line-height: 1.05; font-weight: ${theme.title.weight};${tracking(theme)} color: ${text}">${hero.figure.value}</p>`
    );
    if (hero.figure.caption)
      parts.push(p(theme, hero.figure.caption, { size: 14, color: body, margin: '8px 0 0' }));
  }
  if (hero.intro)
    parts.push(
      p(theme, hero.intro, { size: theme.serif ? 18 : 16, color: body, margin: '14px 0 0' })
    );
  return parts.filter(Boolean).join('\n');
};

// ------------------------------------------------------------------ Blocks

const button = (theme: TTheme, label: string, url: string, secondary = false) => {
  const b = theme.button;
  if (secondary) {
    const border = b.border ?? `1px solid ${theme.dark ? '#3a4152' : '#d1d5db'}`;
    return `<table ${TABLE} style="border-collapse: separate"><tr><td align="center" style="border: ${border}; border-radius: ${b.radius}px;${b.shadow ? ` box-shadow: ${b.shadow};` : ''}"><a href="${url}" target="_blank" style="display: inline-block; padding: 11px 20px; font-family: ${theme.font}; font-size: 14px; line-height: 20px; font-weight: ${b.weight ?? 600}; color: ${theme.text}; text-decoration: none; border-radius: ${b.radius}px">${label}</a></td></tr></table>`;
  }
  const background = b.background ?? BRAND;
  const color = b.color ?? '{{ BRAND.buttonTextColor }}';
  return `<table ${TABLE} style="border-collapse: separate"><tr><td align="center" bgcolor="${background}" style="background: ${background}; border-radius: ${b.radius}px;${b.border ? ` border: ${b.border};` : ''}${b.shadow ? ` box-shadow: ${b.shadow};` : ''}"><a href="${url}" target="_blank" style="display: inline-block; padding: 13px 24px; font-family: ${theme.font}; font-size: 15px; line-height: 20px; font-weight: ${b.weight ?? 600}; color: ${color}; text-decoration: none; border-radius: ${b.radius}px">${label}</a></td></tr></table>`;
};

const divider = (theme: TTheme) =>
  `<table ${FULL}><tr><td style="border-top: 1px solid ${theme.line}; font-size: 0; line-height: 0; height: 1px">&nbsp;</td></tr></table>`;

const linkFallback = (theme: TTheme, url: string) =>
  `${small(theme, 'Button not working? Paste this link into your browser:')}<table ${full(`margin-top: 8px`)}><tr><td style="${boxStyle(theme, theme.panel)} padding: 10px 12px; font-family: ${MONO}; font-size: 12px; line-height: 1.5; color: ${theme.body}; word-break: break-all">${url}</td></tr></table>`;

const strongText = (theme: TTheme, text: string, size = 15) =>
  `<p style="margin: 0; font-family: ${theme.serif ? headingFont(theme) : theme.font}; font-size: ${theme.serif ? size + 3 : size}px; line-height: 1.4; font-weight: ${theme.serif ? 400 : 600}; color: ${theme.text}">${text}</p>`;

const smallText = (theme: TTheme, text: string) =>
  `<p style="margin: 3px 0 0; font-family: ${theme.font}; font-size: 14px; line-height: 1.55; color: ${theme.dark ? theme.body : theme.muted}">${text}</p>`;

/** Three cells side by side that stack on phones */
const columns = (cells: string[], gap = 12) =>
  `<table ${FULL} class="lt-cols"><tr>${cells
    .map(
      (cell, index) =>
        `<td class="lt-col" valign="top" width="${Math.floor(100 / cells.length)}%" style="padding: 0 ${index === cells.length - 1 ? 0 : gap / 2}px 0 ${index === 0 ? 0 : gap / 2}px">${cell}</td>`
    )
    .join('')}</tr></table>`;

const steps = (theme: TTheme, items: Array<{ title: string; text: string }>) => {
  switch (theme.steps) {
    case 'tiles':
      return columns(
        items.map(
          (item, index) =>
            `<table ${FULL}><tr><td valign="top" style="${boxStyle(theme, tintAt(theme, index))} padding: 18px 16px; height: 150px"><table ${TABLE}><tr><td align="center" valign="middle" width="30" height="30" style="width: 30px; height: 30px; border-radius: 15px; background: ${theme.tints?.length ? theme.text : '#ffffff'}; font-family: ${theme.font}; font-size: 13px; font-weight: 800; color: ${theme.tints?.length ? '#ffffff' : BRAND}">${index + 1}</td></tr></table>${strongText(theme, item.title).replace('margin: 0;', 'margin: 12px 0 0;')}${smallText(theme, item.text)}</td></tr></table>`
        )
      );
    case 'cards':
      return items
        .map(
          (item, index) =>
            `<table ${full(`${index ? ' margin-top: 10px;' : ''}`)}><tr><td style="${boxStyle(theme, theme.panel)} padding: 16px 18px"><table ${TABLE} width="100%"><tr><td width="44" valign="top"><table ${TABLE}><tr><td align="center" valign="middle" width="32" height="32" style="width: 32px; height: 32px; border-radius: 9px; background: {{ BRAND.colorDark }}; font-family: ${MONO}; font-size: 13px; font-weight: 700; color: {{ BRAND.colorLight }}">${index + 1}</td></tr></table></td><td valign="top">${strongText(theme, item.title)}${smallText(theme, item.text)}</td></tr></table></td></tr></table>`
        )
        .join('');
    case 'roman':
      return `<table ${full(`border-bottom: 1px solid ${theme.line}`)}>${items
        .map(
          (item, index) =>
            `<tr><td width="48" valign="top" style="padding: 16px 0; border-top: 1px solid ${theme.line}; font-family: ${headingFont(theme)}; font-size: 22px; font-style: italic; line-height: 1.2; color: ${BRAND}">${['I', 'II', 'III', 'IV', 'V', 'VI'][index] ?? index + 1}.</td><td valign="top" style="padding: 16px 0; border-top: 1px solid ${theme.line}">${strongText(theme, item.title, 16)}${smallText(theme, item.text)}</td></tr>`
        )
        .join('')}</table>`;
    default: {
      const solid = theme.steps === 'solid';
      return `<table ${full(`${solid ? '' : ` border-top: 1px solid ${theme.line}; border-bottom: 1px solid ${theme.line};`}`)}>${items
        .map(
          (item, index) =>
            `<tr><td width="46" valign="top" style="padding: ${solid ? '0 0 20px' : '16px 0'};${index && !solid ? ` border-top: 1px solid ${theme.line};` : ''}"><table ${TABLE}><tr><td align="center" valign="middle" width="32" height="32" bgcolor="${solid ? BRAND : '{{ BRAND.colorSoft }}'}" style="width: 32px; height: 32px; border-radius: 16px; background: ${solid ? BRAND : '{{ BRAND.colorSoft }}'}; font-family: ${theme.font}; font-size: 14px; font-weight: 700; color: ${solid ? '{{ BRAND.buttonTextColor }}' : BRAND}">${index + 1}</td></tr></table></td><td valign="top" style="padding: ${solid ? '5px 0 20px' : '16px 0'};${index && !solid ? ` border-top: 1px solid ${theme.line};` : ''}">${strongText(theme, item.title)}${smallText(theme, item.text)}</td></tr>`
        )
        .join('')}</table>`;
    }
  }
};

const value = (theme: TTheme, text: string, size = 14) =>
  theme.mono
    ? `<span style="font-family: ${MONO}; font-size: ${size - 1}px; color: ${theme.text}">${text}</span>`
    : text;

const details = (theme: TTheme, rows: Array<[string, string]>) => {
  const cell = (labelText: string, valueText: string) =>
    `<p style="margin: 0; font-family: ${theme.font}; font-size: ${theme.details === 'ledger' ? 11 : 12}px; line-height: 1.4;${theme.details === 'ledger' ? ' letter-spacing: 0.14em; text-transform: uppercase;' : ''} color: ${theme.muted}">${labelText}</p><p style="margin: 4px 0 0; font-family: ${theme.serif ? headingFont(theme) : theme.font}; font-size: ${theme.serif ? 16 : 14}px; line-height: 1.45; font-weight: ${theme.serif ? 400 : 600}; color: ${theme.text}">${value(theme, valueText)}</p>`;
  const pairs = (perRow: number) => {
    const out: Array<Array<[string, string]>> = [];
    for (let i = 0; i < rows.length; i += perRow) out.push(rows.slice(i, i + perRow));
    return out;
  };

  switch (theme.details) {
    case 'grid':
    case 'ledger': {
      const perRow = theme.details === 'ledger' ? 3 : 2;
      return `<table ${full(`${theme.details === 'ledger' ? ` border-top: 1px solid ${theme.line}; border-bottom: 1px solid ${theme.line};` : ''}`)}>${pairs(
        perRow
      )
        .map(
          (row) =>
            `<tr>${row.map(([l, v]) => `<td class="lt-col" valign="top" width="${Math.floor(100 / perRow)}%" style="padding: 12px 12px 12px 0">${cell(l, v)}</td>`).join('')}${'<td></td>'.repeat(perRow - row.length)}</tr>`
        )
        .join('')}</table>`;
    }
    case 'tiles':
      return pairs(2)
        .map(
          (row, rowIndex) =>
            `<table ${full(rowIndex ? 'margin-top: 10px' : '')} class="lt-cols"><tr>${row
              .map(
                ([l, v], index) =>
                  `<td class="lt-col" valign="top" width="50%" style="padding: 0 ${index ? 0 : 5}px 0 ${index ? 5 : 0}px"><table ${FULL}><tr><td style="${boxStyle(theme, tintAt(theme, 0))} padding: 14px 16px">${cell(l, v)}</td></tr></table></td>`
              )
              .join('')}${row.length === 1 ? '<td width="50%"></td>' : ''}</tr></table>`
        )
        .join('');
    case 'lines':
      return `<table ${full(`border-bottom: 1px solid ${theme.line}`)}>${rows
        .map(
          ([l, v]) =>
            `<tr><td style="padding: 12px 0; border-top: 1px solid ${theme.line}; font-family: ${theme.font}; font-size: 14px; line-height: 1.5; color: ${theme.muted}">${l}</td><td align="right" style="padding: 12px 0 12px 16px; border-top: 1px solid ${theme.line}; font-family: ${theme.font}; font-size: 14px; line-height: 1.5; font-weight: 600; color: ${theme.text}; text-align: right">${value(theme, v)}</td></tr>`
        )
        .join('')}</table>`;
    default:
      return `<table ${full(`${boxStyle(theme, theme.dark ? theme.panel : 'transparent')}`)}>${rows
        .map(
          ([l, v], index) =>
            `<tr><td style="padding: 11px 16px;${index ? ` border-top: 1px solid ${theme.line};` : ''} font-family: ${theme.font}; font-size: 14px; line-height: 1.5; color: ${theme.muted}">${l}</td><td align="right" style="padding: 11px 16px;${index ? ` border-top: 1px solid ${theme.line};` : ''} font-family: ${theme.font}; font-size: 14px; line-height: 1.5; color: ${theme.text}; text-align: right">${value(theme, v)}</td></tr>`
        )
        .join('')}</table>`;
  }
};

const items = (theme: TTheme, list: string, title?: string) => {
  const pop = Boolean(theme.tints?.length);
  const size = theme.steps === 'tiles' ? 56 : 48;
  return `${title ? subheading(theme, title) : ''}<table ${full(`border-bottom: 1px solid ${theme.line}`)}>{% for item in ${list} %}<tr><td width="${size + 14}" valign="middle" style="padding: 12px 0; border-top: 1px solid ${theme.line}">{% if item.imageUrl != blank %}<img src="{{ item.imageUrl }}" alt="" width="${size}" height="${size}" style="display: block; width: ${size}px; height: ${size}px; border-radius: ${Math.min(theme.box.radius, 14)}px; object-fit: cover;${pop ? ` border: ${theme.box.border};` : ''}">{% else %}<table ${TABLE}><tr><td width="${size}" height="${size}" style="width: ${size}px; height: ${size}px; border-radius: ${Math.min(theme.box.radius, 14)}px; background: ${loopTint(theme)};${pop ? ` border: ${theme.box.border};` : ''} font-size: 0">&nbsp;</td></tr></table>{% endif %}</td><td valign="middle" style="padding: 12px 0; border-top: 1px solid ${theme.line}">${strongText(theme, '{{ item.name }}')}{% if item.details != blank %}${smallText(theme, '{{ item.details }}')}{% endif %}</td><td align="right" valign="middle" style="padding: 12px 0 12px 12px; border-top: 1px solid ${theme.line}; font-family: ${theme.serif ? headingFont(theme) : theme.font}; font-size: ${theme.serif ? 17 : 15}px; font-weight: ${theme.serif ? 400 : 600}; color: ${theme.text}; white-space: nowrap">{{ item.price }}</td></tr>{% endfor %}</table>`;
};

const totals = (theme: TTheme, list: string) =>
  `<table ${full(`${boxStyle(theme, tintAt(theme, 0) === '{{ BRAND.colorSoft }}' ? theme.panel : tintAt(theme, 0))}`)}><tr><td style="padding: 16px 20px"><table ${FULL}>{% for row in ${list} %}{% if forloop.last %}<tr><td style="padding: 12px 0 0; border-top: 1px solid ${theme.box.border.startsWith('2px') ? theme.text : theme.line}; font-family: ${theme.serif ? headingFont(theme) : theme.font}; font-size: ${theme.serif ? 18 : 15}px; font-weight: ${theme.serif ? 400 : 700}; color: ${theme.text}">{{ row.label }}</td><td align="right" style="padding: 12px 0 0; border-top: 1px solid ${theme.box.border.startsWith('2px') ? theme.text : theme.line}; font-family: ${headingFont(theme)}; font-size: 22px; font-weight: ${theme.serif ? 400 : 700}; color: ${theme.text}; white-space: nowrap">{{ row.value }}</td></tr>{% else %}<tr><td style="padding: 0 0 8px; font-family: ${theme.font}; font-size: 14px; color: ${theme.body}">{{ row.label }}</td><td align="right" style="padding: 0 0 8px; font-family: ${theme.font}; font-size: 14px; color: ${theme.body}; white-space: nowrap">{{ row.value }}</td></tr>{% endif %}{% endfor %}</table></td></tr></table>`;

const code = (theme: TTheme, text: string, caption?: string) =>
  `<table ${full(`${boxStyle(theme, theme.panel)}`)}><tr><td align="center" style="padding: 28px 24px ${caption ? 8 : 28}px; font-family: ${MONO}; font-size: 34px; line-height: 1.2; font-weight: 600; letter-spacing: 0.3em; color: ${theme.text}">${text}</td></tr>${caption ? `<tr><td align="center" style="padding: 0 24px 26px; font-family: ${theme.font}; font-size: 13px; line-height: 1.5; color: ${theme.muted}">${caption}</td></tr>` : ''}</table>`;

const reference = (theme: TTheme, labelText: string, valueText: string, caption?: string) =>
  `<table ${full(`${boxStyle(theme, theme.panel)}`)}><tr><td style="padding: 16px 20px"><p style="margin: 0; font-family: ${theme.font}; font-size: 12px; line-height: 1.4; color: ${theme.muted}">${labelText}</p><p style="margin: 4px 0 0; font-family: ${MONO}; font-size: 18px; line-height: 1.4; font-weight: 600; letter-spacing: 0.04em; color: ${theme.text}">${valueText}</p>${caption ? small(theme, caption, '4px 0 0') : ''}</td></tr></table>`;

const quote = (theme: TTheme, text: string) =>
  `<table ${full(`${boxStyle(theme, theme.panel)}`)}><tr><td style="padding: 16px 18px; border-left: 3px solid ${BRAND}; font-family: ${bodyFont(theme)}; font-size: 14px; line-height: 1.65; color: ${theme.body}">${text}</td></tr></table>`;

const checklist = (theme: TTheme, list: string) =>
  `<table ${FULL}>{% for entry in ${list} %}<tr><td width="28" valign="top" style="padding: 0 0 10px; font-family: ${theme.font}; font-size: 15px; line-height: 1.5; font-weight: 700; color: ${theme.dark ? '{{ BRAND.colorLight }}' : BRAND}">&#10003;</td><td valign="top" style="padding: 0 0 10px; font-family: ${bodyFont(theme)}; font-size: 15px; line-height: 1.5; color: ${theme.body}">{{ entry }}</td></tr>{% endfor %}</table>`;

const tracker = (theme: TTheme, list: string) =>
  `<table ${FULL}><tr>{% for step in ${list} %}<td valign="top" style="padding: 0 4px"><table ${FULL}><tr><td style="height: 6px; border-radius: 3px; background: {% if step.done %}${BRAND}{% else %}${theme.tints?.length ? '#e5e7eb' : theme.line}{% endif %}; font-size: 0; line-height: 0">&nbsp;</td></tr></table><p style="margin: 10px 0 0; font-family: ${theme.font}; font-size: 13px; line-height: 1.35; font-weight: 600; color: {% if step.done %}${theme.text}{% else %}${theme.muted}{% endif %}">{{ step.label }}</p>{% if step.date != blank %}<p style="margin: 2px 0 0; font-family: ${theme.font}; font-size: 12px; color: ${theme.muted}">{{ step.date }}</p>{% endif %}</td>{% endfor %}</tr></table>`;

const stories = (theme: TTheme, list: string, title?: string) =>
  `${title ? subheading(theme, title) : ''}<table ${full(`border-bottom: 1px solid ${theme.line}`)}>{% for story in ${list} %}<tr><td style="padding: 16px 0; border-top: 1px solid ${theme.line}"><a href="{{ story.url }}" target="_blank" style="text-decoration: none">${strongText(theme, '{{ story.title }}', 16)}</a>${smallText(theme, '{{ story.text }}')}<p style="margin: 8px 0 0; font-family: ${theme.font}; font-size: 13px; font-weight: 600"><a href="{{ story.url }}" target="_blank" style="color: ${theme.dark ? '{{ BRAND.colorLight }}' : BRAND}; text-decoration: none">Read more &rarr;</a></p></td></tr>{% endfor %}</table>`;

const highlights = (theme: TTheme, list: string) =>
  `<table ${FULL}>{% for highlight in ${list} %}<tr><td width="20" valign="top" style="padding: 0 0 18px"><table ${TABLE}><tr><td width="8" height="8" style="width: 8px; height: 8px; border-radius: 4px; background: ${BRAND}; font-size: 0; line-height: 0; margin-top: 8px">&nbsp;</td></tr></table></td><td valign="top" style="padding: 0 0 18px">${strongText(theme, '{{ highlight.title }}', 16)}${smallText(theme, '{{ highlight.text }}')}</td></tr>{% endfor %}</table>`;

const note = (theme: TTheme, title: string, text: string) =>
  `<table ${full(`${boxStyle(theme, tintAt(theme, theme.tints?.length ? 1 : 0) === '{{ BRAND.colorSoft }}' ? theme.panel : tintAt(theme, 1))}`)}><tr><td style="padding: 18px 20px">${strongText(theme, title)}${p(theme, text, { size: 14, margin: '6px 0 0' })}</td></tr></table>`;

const image = (theme: TTheme, src: string, alt = '') =>
  `<img src="${src}" alt="${alt}" width="488" style="display: block; width: 100%; max-width: 100%; height: auto; border-radius: ${Math.min(theme.box.radius, 14)}px;${theme.box.border.startsWith('2px') ? ` border: ${theme.box.border};` : ''}">`;

export const renderBlock = (block: TLibraryBlock, theme: TTheme): string => {
  let html: string;
  switch (block.type) {
    case 'text':
      html = block.small ? small(theme, block.text) : p(theme, block.text);
      break;
    case 'button':
      html = button(theme, block.label, block.url, block.secondary);
      break;
    case 'link':
      html = linkFallback(theme, block.url);
      break;
    case 'divider':
      html = divider(theme);
      break;
    case 'steps':
      html = steps(theme, block.items);
      break;
    case 'details':
      html = details(theme, block.rows);
      break;
    case 'items':
      html = items(theme, block.list, block.title);
      break;
    case 'totals':
      html = totals(theme, block.list);
      break;
    case 'code':
      html = code(theme, block.value, block.caption);
      break;
    case 'reference':
      html = reference(theme, block.label, block.value, block.caption);
      break;
    case 'quote':
      html = quote(theme, block.text);
      break;
    case 'checklist':
      html = checklist(theme, block.list);
      break;
    case 'tracker':
      html = tracker(theme, block.list);
      break;
    case 'stories':
      html = stories(theme, block.list, block.title);
      break;
    case 'highlights':
      html = highlights(theme, block.list);
      break;
    case 'note':
      html = note(theme, block.title, block.text);
      break;
    case 'image':
      html = image(theme, block.src, block.alt);
      break;
    case 'html':
      html = block.html;
      break;
    default:
      html = '';
  }
  return block.if ? `{% if ${block.if} %}${html}{% endif %}` : html;
};

/** Stacks blocks with 24 px between them; a block whose condition is false leaves no gap */
const stack = (blocks: TLibraryBlock[], theme: TTheme) =>
  blocks
    .map((block) => {
      const html = renderBlock({ ...block, if: undefined } as TLibraryBlock, theme);
      const row = `<tr><td class="lt-block" style="padding: 0 0 24px">\n${html}\n</td></tr>`;
      return block.if ? `{% if ${block.if} %}${row}{% endif %}` : row;
    })
    .join('\n');

/**
 * The body of a template: the blocks the design's layout fills. A theme with
 * `hero` colours has its hero on a band of colour.
 */
export const renderEmail = (email: TLibraryEmail, theme: TTheme) =>
  [
    `{% block preheader %}${email.preheader}{% endblock %}`,
    `{% block hero %}\n${renderHero(email.hero, theme, Boolean(theme.hero))}\n{% endblock %}`,
    `{% block content %}\n<table ${FULL}>\n${stack(email.blocks, theme)}\n</table>\n{% endblock %}`,
    email.footerNote ? `{% block footer_note %}${email.footerNote}{% endblock %}` : '',
  ]
    .filter(Boolean)
    .join('\n');
