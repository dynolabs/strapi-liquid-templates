import type { TLibraryDesign } from '../extensions/types';
import { LAYOUT_HTML } from './layouts.generated';

export const SANS =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

/** The free design: quiet and neutral, a white card on grey */
export const CLEAN_DESIGN: TLibraryDesign = {
  id: 'clean',
  name: 'Clean',
  description: 'Quiet and neutral: a white card on grey.',
  referenceId: 'library-clean',
  layoutHtml: LAYOUT_HTML.clean,
  swatch: ['#f3f4f6', '#ffffff'],
  theme: {
    font: SANS,
    text: '#111827',
    body: '#4b5563',
    muted: '#6b7280',
    line: '#e8eaef',
    panel: '#f9fafb',
    title: { size: 24, weight: 600, tracking: '-0.01em' },
    box: { radius: 8, border: '1px solid #e8eaef' },
    button: { radius: 6 },
    label: 'caps',
    steps: 'numbered',
    details: 'rows',
  },
};
