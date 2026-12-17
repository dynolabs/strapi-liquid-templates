import { PLUGIN_ID } from '../pluginId';

export type TLibraryItem = {
  id: string;
  name: string;
  description: string;
  category: string;
  layout: string;
  layoutName: string;
  referenceId: string;
  subject: string;
  source: string;
  coreTemplate?: 'email_confirmation' | 'reset_password';
};

export type TBrand = {
  name: string;
  logoUrl: string;
  logoHeight: number;
  color: string;
  websiteUrl: string;
  supportEmail: string;
  address: string;
};

export const DEFAULT_BRAND_NAME = 'Your Company';

/** The look of a layout, for the drawn thumbnails of templates that aren't installed */
export type TLayoutStyle = 'clean' | 'bold' | 'editorial';

/** Liquid Email Templates Pro's templates, shown locked until Pro is installed */
export const PRO_LIBRARY: Array<{
  id: string;
  name: string;
  category: string;
  layout: TLayoutStyle;
}> = [
  { id: 'order-confirmation', name: 'Order confirmation', category: 'orders', layout: 'clean' },
  { id: 'shipping-update', name: 'Shipping update', category: 'orders', layout: 'bold' },
  { id: 'refund-issued', name: 'Refund issued', category: 'orders', layout: 'clean' },
  { id: 'payment-failed', name: 'Payment failed', category: 'billing', layout: 'clean' },
  { id: 'invoice', name: 'Invoice', category: 'billing', layout: 'clean' },
  { id: 'trial-ending', name: 'Trial ending', category: 'billing', layout: 'bold' },
  { id: 'team-invite', name: 'Team invite', category: 'account', layout: 'bold' },
  { id: 'new-sign-in', name: 'New sign-in', category: 'account', layout: 'clean' },
  { id: 'password-changed', name: 'Password changed', category: 'account', layout: 'clean' },
  { id: 'booking-confirmation', name: 'Booking confirmation', category: 'bookings', layout: 'bold' },
  { id: 'weekly-digest', name: 'Weekly digest', category: 'newsletters', layout: 'editorial' },
  { id: 'product-update', name: 'Product update', category: 'newsletters', layout: 'editorial' },
];

export const CATEGORY_ORDER = ['account', 'orders', 'billing', 'bookings', 'messages', 'newsletters'];

export const libraryUrl = (path = '') => `/${PLUGIN_ID}/library${path}`;
