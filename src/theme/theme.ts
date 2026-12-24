import { darkColors, lightColors, type ColorPalette } from './colors';
import { layout, radius, spacing, typography } from './tokens';

export type ColorScheme = 'light' | 'dark';
export type ThemePreference = 'system' | ColorScheme;

export interface Theme {
  scheme: ColorScheme;
  isDark: boolean;
  colors: ColorPalette;
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
  layout: typeof layout;
  shadows: {
    sm: string;
    md: string;
    lg: string;
  };
}

function createTheme(scheme: ColorScheme): Theme {
  const isDark = scheme === 'dark';
  return {
    scheme,
    isDark,
    colors: isDark ? darkColors : lightColors,
    spacing,
    radius,
    typography,
    layout,
    // `boxShadow` is supported on iOS, Android and web by React Native's new architecture.
    // Dark surfaces rely on borders/elevation tones instead of shadows.
    shadows: isDark
      ? { sm: 'none', md: 'none', lg: '0px 12px 32px rgba(0, 0, 0, 0.5)' }
      : {
          sm: '0px 1px 3px rgba(23, 26, 48, 0.06), 0px 1px 2px rgba(23, 26, 48, 0.04)',
          md: '0px 6px 16px rgba(23, 26, 48, 0.08)',
          lg: '0px 16px 40px rgba(23, 26, 48, 0.14)',
        },
  };
}

export const lightTheme = createTheme('light');
export const darkTheme = createTheme('dark');
export const themes: Record<ColorScheme, Theme> = { light: lightTheme, dark: darkTheme };
