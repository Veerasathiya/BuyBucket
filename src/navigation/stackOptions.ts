import type { NativeStackNavigationOptions } from 'expo-router';

import { useTheme } from '@/context/ThemeContext';

/**
 * Default options for native stacks: opaque themed headers (an explicit background also opts
 * out of the transparent iOS 26 header), no hairline, compact back button.
 */
export function useStackScreenOptions(): NativeStackNavigationOptions {
  const { colors, typography } = useTheme();
  return {
    headerStyle: { backgroundColor: colors.background },
    headerTintColor: colors.text,
    headerTitleStyle: { fontSize: typography.h3.fontSize, fontWeight: '700', color: colors.text },
    headerShadowVisible: false,
    headerBackButtonDisplayMode: 'minimal',
    headerTitleAlign: 'center',
    contentStyle: { backgroundColor: colors.background },
    animation: 'default',
  };
}
