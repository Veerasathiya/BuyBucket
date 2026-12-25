import { QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider, type Theme as NavigationThemeValue } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, type PropsWithChildren } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Provider as ReduxProvider } from 'react-redux';

import { queryClient, subscribeToAppFocus } from '@/services/query/queryClient';
import { listenForSessionEnd } from '@/services/session';
import { store } from '@/store';

import { ThemeProvider, useTheme } from './ThemeContext';
import { ToastProvider } from './ToastContext';

listenForSessionEnd();

/** Maps the app theme onto the navigation theme (headers, tab bar, screen backgrounds). */
function NavigationThemeBridge({ children }: PropsWithChildren) {
  const theme = useTheme();
  const base = theme.isDark ? DarkTheme : DefaultTheme;
  const navigationTheme: NavigationThemeValue = {
    ...base,
    dark: theme.isDark,
    colors: {
      ...base.colors,
      primary: theme.colors.primary,
      background: theme.colors.background,
      card: theme.colors.surface,
      text: theme.colors.text,
      border: theme.colors.border,
      notification: theme.colors.danger,
    },
  };
  return (
    <NavigationThemeProvider value={navigationTheme}>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      {children}
    </NavigationThemeProvider>
  );
}

export function AppProviders({ children }: PropsWithChildren) {
  useEffect(() => subscribeToAppFocus(), []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <ReduxProvider store={store}>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <NavigationThemeBridge>
              <ToastProvider>{children}</ToastProvider>
            </NavigationThemeBridge>
          </ThemeProvider>
        </QueryClientProvider>
      </ReduxProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
