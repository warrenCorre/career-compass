import type { TextStyle } from 'react-native';

export const colors = {
  /** Headers, name plates, dials and the one main button. Never links, icons or headings. */
  green: '#4A6A3B',
  /** On top of green: a dial, the rest of a progress line. */
  deep: '#2C4222',
  /** The needle of the compass, and nothing else. */
  marigold: '#FFC73D',
  ink: '#1A2016',
  muted: '#51594C',
  /** Behind what is chosen. */
  tint: '#EAF0E5',
  /** Around things to fill in or choose. */
  outline: '#7C8576',
  /** Between rows. */
  line: '#D3D9CE',
  /** In place of what is still loading. */
  shape: '#E3E8DF',
  white: '#FFFFFF',
  danger: '#A5342B',
};

export const fonts = {
  /** For names, questions and numbers. */
  slab: 'Bitter_800ExtraBold',
  body: 'Figtree_400Regular',
  semi: 'Figtree_600SemiBold',
  bold: 'Figtree_700Bold',
};

export const type = {
  display: { fontFamily: fonts.slab, fontSize: 32, lineHeight: 37 },
  title: { fontFamily: fonts.slab, fontSize: 24, lineHeight: 30 },
  heading: { fontFamily: fonts.slab, fontSize: 20, lineHeight: 26 },
  strong: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 22 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23 },
  small: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19 },
  caption: { fontFamily: fonts.semi, fontSize: 12, lineHeight: 16 },
} satisfies Record<string, TextStyle>;

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 };

/** From the side of the screen to the text. Lines, rows and photos run past it, to the side itself. */
export const edge = 20;

/** Where text starts when a dial sits at the side of the screen. */
export const beside = 48;

/** Buttons and boxes to type in. What touches the side of the screen has square corners. */
export const corner = 8;
