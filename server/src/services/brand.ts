import type { Core } from '@strapi/strapi';

import { PLUGIN_ID } from '../utils/constants';

/** Brand settings, shared by every template as the `BRAND` variable */
export type TBrand = {
  name: string;
  logoUrl: string;
  /** A light version of the logo, for designs with a dark background */
  logoOnDarkUrl: string;
  /** Height of the logo in emails, in pixels */
  logoHeight: number;
  /** Main colour, as #rrggbb */
  color: string;
  websiteUrl: string;
  supportEmail: string;
  address: string;
};

/** What templates read as `BRAND`: the settings and two colours worked out from them */
export type TBrandGlobals = TBrand & {
  /** White or near-black, whichever reads better on `color` */
  buttonTextColor: string;
  /** `color` mixed with white, for tinted backgrounds */
  colorSoft: string;
  /** A lighter `color`, for text and icons on dark backgrounds */
  colorLight: string;
  /** A deeper `color`, for gradients and dark bands */
  colorDark: string;
};

export const DEFAULT_BRAND: TBrand = {
  name: 'Your Company',
  logoUrl: '',
  logoOnDarkUrl: '',
  logoHeight: 32,
  color: '#3a4bd8',
  websiteUrl: '',
  supportEmail: '',
  address: '',
};

const STORE_KEY = 'brand';
const HEX = /^#[0-9a-f]{6}$/i;
const DARK_TEXT = '#111827';

const channels = (hex: string) =>
  [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));

const luminance = (hex: string) => {
  const [r, g, b] = channels(hex).map((value) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: string, b: string) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

/** White text unless near-black text reads clearly better on the colour */
export const buttonTextColor = (color: string) =>
  contrast(color, '#ffffff') >= 4.5 || contrast(color, '#ffffff') >= contrast(color, DARK_TEXT)
    ? '#ffffff'
    : DARK_TEXT;

/** Mixes a colour with white; `amount` is the share of the colour */
export const tint = (color: string, amount = 0.12) =>
  '#' +
  channels(color)
    .map((value) =>
      Math.round(255 - (255 - value) * amount)
        .toString(16)
        .padStart(2, '0')
    )
    .join('');

/** Mixes a colour with a deep navy; `amount` is the share of the colour */
export const shade = (color: string, amount = 0.62) => {
  const navy = channels('#0b1020');
  return (
    '#' +
    channels(color)
      .map((value, index) =>
        Math.round(navy[index] + (value - navy[index]) * amount)
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
  );
};

/** The colours worked out from the brand colour */
export const derivedColors = (color: string) => ({
  buttonTextColor: buttonTextColor(color),
  colorSoft: tint(color),
  colorLight: tint(color, 0.6),
  colorDark: shade(color),
});

/** Keeps known keys with values of the right type */
const clean = (value: unknown): Partial<TBrand> => {
  if (!value || typeof value !== 'object') return {};
  const input = value as Record<string, unknown>;
  const result: Partial<TBrand> = {};

  for (const key of [
    'name',
    'logoUrl',
    'logoOnDarkUrl',
    'websiteUrl',
    'supportEmail',
    'address',
  ] as const) {
    if (typeof input[key] === 'string') result[key] = (input[key] as string).trim();
  }
  if (typeof input.color === 'string' && HEX.test(input.color.trim())) {
    result.color = input.color.trim().toLowerCase();
  }
  const height = Number(input.logoHeight);
  if (Number.isFinite(height) && height >= 16 && height <= 120) {
    result.logoHeight = Math.round(height);
  }
  return result;
};

const brand = ({ strapi }: { strapi: Core.Strapi }) => {
  const store = () => strapi.store({ type: 'plugin', name: PLUGIN_ID });

  const service = {
    async get(): Promise<TBrand> {
      const saved = clean(await store().get({ key: STORE_KEY }));
      return { ...DEFAULT_BRAND, ...saved, name: saved.name || DEFAULT_BRAND.name };
    },

    /** Saves the settings and re-renders the core templates, which store rendered HTML */
    async set(value: Partial<TBrand>): Promise<TBrand> {
      await store().set({ key: STORE_KEY, value: { ...(await service.get()), ...clean(value) } });

      try {
        await strapi.plugin(PLUGIN_ID).service('coreTemplate').refreshAll();
      } catch (error) {
        strapi.log.error(
          `[${PLUGIN_ID}] Could not refresh the core templates: ${(error as Error).message}`
        );
      }

      return service.get();
    },

    async getGlobals(): Promise<TBrandGlobals> {
      const settings = await service.get();
      return { ...settings, ...derivedColors(settings.color) };
    },

    /** The globals with unsaved changes on top of the saved settings, for a live preview */
    async getDraftGlobals(draft: unknown): Promise<TBrandGlobals> {
      const saved = await service.get();
      const changes = clean(draft);
      const settings = { ...saved, ...changes, name: changes.name || saved.name };
      return { ...settings, ...derivedColors(settings.color) };
    },
  };

  return service;
};

export type TBrandService = ReturnType<typeof brand>;

export { brand };
