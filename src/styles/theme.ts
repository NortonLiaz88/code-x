// CodeX design tokens, from the "Components, refreshed" board of the UI
// refresh canvas. Every colour pair used for text passes WCAG AA (4.5:1);
// `brand` is only for tints, decoration and large shapes, never for text or
// for text on top of it (it is about 2.5:1 on white).
const colors = {
  /** Green for text, icons, filled buttons and the active state. */
  primary: '#2E7D32',
  /** The CodeX green: decoration, progress and loading marks. */
  brand: '#60B761',
  /** Soft green behind selected items and secondary buttons. */
  tint: '#E8F5E9',
  tintBorder: '#C8E6C9',
  danger: '#B3261E',

  /** Headings and main text. */
  ink: '#081340',
  /** Body text that is not a heading. */
  text: '#3D4870',
  /** Captions, hints and inactive icons (5.6:1 on white). */
  muted: '#5B6687',
  /** Text on primary or danger. */
  onPrimary: '#FFFFFF',

  /** Screen background. */
  ground: '#F6F8FC',
  /** Cards, sheets, headers. */
  surface: '#FFFFFF',
  line: '#E6EAF2',
  /**
   * What shows where to type or to tap: the line around a field or an
   * option, a switch that is off. 3.3:1 on white, 3.1:1 on the screen.
   */
  lineStrong: '#848DA8',
  disabled: '#EDF1F7',
  backdrop: '#121320bb',
} as const;

// Nunito is the only family; these are the font files in src/assets/fonts.
const fonts = {
  regular: 'Nunito-Regular',
  medium: 'Nunito-Medium',
  semiBold: 'Nunito-SemiBold',
  bold: 'Nunito-Bold',
  extraBold: 'Nunito-ExtraBold',
} as const;

/** Type scale: size, line height and font. */
const type = {
  title: {fontSize: 22, lineHeight: 28, fontFamily: fonts.extraBold},
  heading: {fontSize: 17, lineHeight: 24, fontFamily: fonts.extraBold},
  body: {fontSize: 16, lineHeight: 24, fontFamily: fonts.regular},
  label: {fontSize: 14, lineHeight: 20, fontFamily: fonts.bold},
  caption: {fontSize: 13, lineHeight: 18, fontFamily: fonts.semiBold},
} as const;

const radii = {
  small: 6,
  field: 12,
  card: 16,
  bubble: 20,
  pill: 999,
} as const;

const spacing = {
  xs: 4,
  s: 8,
  m: 12,
  l: 16,
  xl: 24,
  xxl: 32,
} as const;

export default {colors, fonts, type, radii, spacing};
