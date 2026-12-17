import { PLUGIN_ID } from '../pluginId';

export type TLibraryEmail = {
  id: string;
  name: string;
  description: string;
  category: string;
  source: string;
  coreTemplate?: 'email_confirmation' | 'reset_password';
};

export type TLibraryDesign = {
  id: string;
  name: string;
  description: string;
  /** Background and accent; `brand` stands for the brand colour */
  swatch: [string, string];
  source?: string;
};

/** An email in a design, ready to be used */
export type TLibraryChoice = { email: TLibraryEmail; design: TLibraryDesign };

export const DEFAULT_DESIGN = 'clean';

/** The reference ID a copy gets, as the server suggests it */
export const suggestedReferenceId = ({ email, design }: TLibraryChoice) =>
  design.id === DEFAULT_DESIGN ? email.id : `${email.id}-${design.id}`;

export type TBrand = {
  name: string;
  logoUrl: string;
  logoOnDarkUrl: string;
  logoHeight: number;
  color: string;
  websiteUrl: string;
  supportEmail: string;
  address: string;
};

export const DEFAULT_BRAND_NAME = 'Your Company';

/** Liquid Email Templates Pro's designs, shown locked until Pro adds them */
export const PRO_DESIGNS: TLibraryDesign[] = [
  {
    id: 'bold',
    name: 'Bold',
    description: 'A dark header band and a big headline.',
    swatch: ['#0f172a', 'brand'],
  },
  {
    id: 'modern',
    name: 'Modern',
    description: 'A gradient header in your colour, large type and rounded tiles.',
    swatch: ['brand', '#ffffff'],
  },
  {
    id: 'editorial',
    name: 'Editorial',
    description: 'Serif type on warm paper, like a letter or magazine.',
    swatch: ['#f5f2ec', '#1c1917'],
  },
  {
    id: 'pop',
    name: 'Pop',
    description: 'Playful: thick outlines, offset shadows and pastel blocks.',
    swatch: ['#ffe58f', '#111111'],
  },
  {
    id: 'midnight',
    name: 'Midnight',
    description: 'A dark email with a glowing accent line.',
    swatch: ['#0b0d14', 'brand'],
  },
];

export const CATEGORY_ORDER = [
  'account',
  'orders',
  'billing',
  'bookings',
  'messages',
  'newsletters',
];

export const libraryUrl = (path = '') => `/${PLUGIN_ID}/library${path}`;
