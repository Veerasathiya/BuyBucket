import { Platform, type TextStyle } from 'react-native';

/** 4-point spacing scale. */
export const spacing = {
  none: 0,
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
} as const;

export const radius = {
  xs: 6,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  pill: 999,
} as const;

const WEB_FONT_STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

const fontFamily = Platform.select({
  ios: { regular: 'System', medium: 'System', semibold: 'System', bold: 'System' },
  default: {
    regular: 'sans-serif',
    medium: 'sans-serif-medium',
    semibold: 'sans-serif-medium',
    bold: 'sans-serif',
  },
  web: {
    regular: WEB_FONT_STACK,
    medium: WEB_FONT_STACK,
    semibold: WEB_FONT_STACK,
    bold: WEB_FONT_STACK,
  },
});

type Variant = Pick<TextStyle, 'fontSize' | 'lineHeight' | 'fontWeight' | 'letterSpacing' | 'fontFamily'>;

/** Type scale. Every `<Text variant>` maps to one of these. */
export const typography = {
  display: { fontSize: 30, lineHeight: 36, fontWeight: '800', letterSpacing: -0.6, fontFamily: fontFamily.bold },
  h1: { fontSize: 24, lineHeight: 30, fontWeight: '700', letterSpacing: -0.4, fontFamily: fontFamily.bold },
  h2: { fontSize: 20, lineHeight: 26, fontWeight: '700', letterSpacing: -0.3, fontFamily: fontFamily.bold },
  h3: { fontSize: 17, lineHeight: 22, fontWeight: '700', letterSpacing: -0.2, fontFamily: fontFamily.bold },
  title: { fontSize: 16, lineHeight: 22, fontWeight: '600', fontFamily: fontFamily.semibold },
  body: { fontSize: 15, lineHeight: 21, fontWeight: '400', fontFamily: fontFamily.regular },
  bodyMedium: { fontSize: 15, lineHeight: 21, fontWeight: '500', fontFamily: fontFamily.medium },
  bodySemibold: { fontSize: 15, lineHeight: 21, fontWeight: '600', fontFamily: fontFamily.semibold },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400', fontFamily: fontFamily.regular },
  captionMedium: { fontSize: 13, lineHeight: 18, fontWeight: '600', fontFamily: fontFamily.semibold },
  small: { fontSize: 12, lineHeight: 16, fontWeight: '500', fontFamily: fontFamily.medium },
  tiny: { fontSize: 10, lineHeight: 13, fontWeight: '700', letterSpacing: 0.4, fontFamily: fontFamily.bold },
  overline: { fontSize: 11, lineHeight: 14, fontWeight: '700', letterSpacing: 0.8, fontFamily: fontFamily.bold },
  price: { fontSize: 18, lineHeight: 22, fontWeight: '800', letterSpacing: -0.2, fontFamily: fontFamily.bold },
  priceLarge: { fontSize: 26, lineHeight: 32, fontWeight: '800', letterSpacing: -0.5, fontFamily: fontFamily.bold },
} satisfies Record<string, Variant>;

export type TypographyVariant = keyof typeof typography;

export const layout = {
  /** Horizontal padding used by screens. */
  screenPadding: spacing.lg,
  /** Max width for content on tablets / web. */
  maxContentWidth: 720,
  /** Minimum touch target recommended by both platforms. */
  minTouchTarget: 44,
} as const;
