import { createContext, use, useEffect, type PropsWithChildren } from 'react';
import { Appearance, Platform, useColorScheme } from 'react-native';

import { usePreferencesStore } from '@/store/preferencesStore';
import { lightTheme, themes, type ColorScheme, type Theme } from '@/theme/theme';

const ThemeContext = createContext<Theme>(lightTheme);

/**
 * Resolves the active theme from the user's preference (System / Light / Dark) and the OS
 * appearance, and keeps native UI (alerts, keyboards, pickers) in the same scheme.
 */
export function ThemeProvider({ children }: PropsWithChildren) {
  const preference = usePreferencesStore((state) => state.themePreference);
  const systemScheme = useColorScheme();
  const scheme: ColorScheme =
    preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;

  useEffect(() => {
    if (Platform.OS === 'web') return;
    Appearance.setColorScheme(preference === 'system' ? 'auto' : preference);
  }, [preference]);

  return <ThemeContext value={themes[scheme]}>{children}</ThemeContext>;
}

export function useTheme(): Theme {
  return use(ThemeContext);
}
