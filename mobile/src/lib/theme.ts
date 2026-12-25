import type { TextStyle } from 'react-native';

export const colors = {
  green: '#4A6A3B',
  greenDark: '#3B562F',
  greenSoft: '#E8F0E6',
  gold: '#92400E',
  amber: '#D97706',
  goldSoft: '#FEF3C7',
  blue: '#075985',
  blueSoft: '#E0F2FE',
  ink: '#1F2937',
  muted: '#4B5563',
  /** Around things to fill in or choose. */
  outline: '#8A938A',
  /** Between rows. */
  line: '#E5E7EB',
  shape: '#E2E6E0',
  /** Behind everything. Groups of content are white on top of it. */
  page: '#F4F6F2',
  white: '#FFFFFF',
  danger: '#A5342B',
  // The names below are used by screens that are still to be moved over.
  soft: '#F9FAFB',
  background: '#FFFFFF',
};

export const fonts = {
  heading: 'Figtree_800ExtraBold',
  body: 'Figtree_400Regular',
  bold: 'Figtree_600SemiBold',
};

export const type = {
  display: { fontFamily: fonts.heading, fontSize: 28, lineHeight: 34 },
  title: { fontFamily: fonts.heading, fontSize: 22, lineHeight: 28 },
  heading: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24 },
  strong: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24 },
  small: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16 },
} satisfies Record<string, TextStyle>;

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 };

export const radius = { s: 12, m: 20, full: 999 };
