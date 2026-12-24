/**
 * Color tokens for light and dark mode.
 *
 * Components never use raw hex values: they read semantic tokens (e.g. `textSecondary`,
 * `primarySoft`) so both schemes stay consistent.
 *
 * Every text pairing (text tokens on surfaces, `on*` tokens on their fills, status colours on
 * their soft backgrounds) meets WCAG AA contrast (4.5:1) in both schemes. Dark mode follows
 * Material 3: fills are light tones carrying dark labels.
 */

export interface ColorPalette {
  /** Brand */
  primary: string;
  primaryPressed: string;
  primarySoft: string;
  onPrimary: string;
  accent: string;
  accentSoft: string;
  onAccent: string;
  /** Accent for text and small icons on surfaces (the fill itself is too light for text on white). */
  accentText: string;

  /** Surfaces */
  background: string;
  backgroundAlt: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  overlay: string;

  /** Content */
  text: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;

  /** Lines */
  border: string;
  borderStrong: string;
  divider: string;

  /** Status */
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
  /** Text and icons on solid success, warning, danger, info and rating badge fills. */
  onStatus: string;

  /** Commerce specific */
  ratingBadge: string;
  star: string;
  price: string;
  discount: string;

  /** Misc */
  skeleton: string;
  skeletonHighlight: string;
  shadow: string;
  tabBar: string;
  inputBackground: string;
  /** Backdrop behind transparent product cut-outs. */
  imageWell: string;
}

const brand = {
  violet500: '#5B3DF5',
  violet600: '#4A2DE0',
  violet300: '#8C7BFF',
  orange500: '#FF7A1A',
  orange400: '#FF9248',
};

/**
 * Fixed brand colours for surfaces that look the same in both schemes and always carry white
 * content (the logo mark and hero cards). They match the app icon and the native splash.
 */
export const brandColors = {
  violet: brand.violet500,
  orange: brand.orange500,
  /** Second stop for violet gradients; white text still passes AA on it. */
  violetLight: '#7356FF',
} as const;

export const lightColors: ColorPalette = {
  primary: brand.violet500,
  primaryPressed: brand.violet600,
  primarySoft: '#EFEBFF',
  onPrimary: '#FFFFFF',
  accent: brand.orange500,
  accentSoft: '#FFF1E6',
  onAccent: '#1A0E05',
  accentText: '#C2410C',

  background: '#FFFFFF',
  backgroundAlt: '#F5F6FA',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceMuted: '#F1F2F7',
  overlay: 'rgba(12, 12, 24, 0.55)',

  text: '#12131A',
  textSecondary: '#4B5063',
  textMuted: '#676C82',
  textInverse: '#FFFFFF',

  border: '#E4E6EE',
  borderStrong: '#CFD3DF',
  divider: '#EEF0F5',

  success: '#107A3C',
  successSoft: '#E6F7EE',
  warning: '#B45309',
  warningSoft: '#FFF5DF',
  danger: '#C62828',
  dangerSoft: '#FDECEC',
  info: '#2563EB',
  infoSoft: '#E8F1FF',
  onStatus: '#FFFFFF',

  ratingBadge: '#107A3C',
  star: '#FFB400',
  price: '#12131A',
  discount: '#107A3C',

  skeleton: '#ECEEF4',
  skeletonHighlight: '#F7F8FB',
  shadow: 'rgba(23, 26, 48, 0.10)',
  tabBar: '#FFFFFF',
  inputBackground: '#F5F6FA',
  imageWell: '#F4F5F9',
};

export const darkColors: ColorPalette = {
  // A light violet that reads as text on dark surfaces; buttons carry dark labels on it.
  primary: brand.violet300,
  primaryPressed: '#7C69F5',
  primarySoft: '#25204A',
  onPrimary: '#120E2B',
  accent: brand.orange400,
  accentSoft: '#3A2414',
  onAccent: '#1A0E05',
  accentText: brand.orange400,

  background: '#0C0C12',
  backgroundAlt: '#08080D',
  surface: '#16171F',
  surfaceElevated: '#1D1E28',
  surfaceMuted: '#20222D',
  overlay: 'rgba(0, 0, 0, 0.65)',

  text: '#F2F3F8',
  textSecondary: '#A6AABB',
  textMuted: '#868B9E',
  textInverse: '#12131A',

  border: '#272935',
  borderStrong: '#363947',
  divider: '#1F212B',

  success: '#34C77B',
  successSoft: '#11291D',
  warning: '#F5A524',
  warningSoft: '#2E2410',
  danger: '#FF6369',
  dangerSoft: '#341517',
  info: '#5C9BFF',
  infoSoft: '#132239',
  onStatus: '#0C0C12',

  ratingBadge: '#34C77B',
  star: '#FFC233',
  price: '#F2F3F8',
  discount: '#34C77B',

  skeleton: '#1E2029',
  skeletonHighlight: '#282A35',
  shadow: 'rgba(0, 0, 0, 0.45)',
  tabBar: '#12131A',
  inputBackground: '#1A1B24',
  // Lighter than other surfaces so dark products stay visible.
  imageWell: '#2A2C38',
};

/** Accent colors used for category tiles and banners (work in both schemes). */
export const categoryAccents = {
  violet: '#7C5CFF',
  blue: '#2F7CF6',
  pink: '#FF4F8B',
  orange: '#FF7A1A',
  green: '#12A150',
  teal: '#0EA5A4',
  amber: '#E08A00',
  red: '#E5484D',
} as const;
