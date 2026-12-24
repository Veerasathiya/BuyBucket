import { StyleSheet, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

import { useTheme } from '@/context/ThemeContext';

import { darkTheme, lightTheme, type Theme } from './theme';

type NamedStyles = Record<string, ViewStyle | TextStyle | ImageStyle>;

/**
 * Creates a themed StyleSheet hook.
 *
 * The light and dark sheets are built once (when the module loads) and shared by every component
 * instance, so calling the hook during render is just a lookup.
 *
 * @example
 * const useStyles = makeStyles((theme) => ({ card: { backgroundColor: theme.colors.surface } }));
 * function Card() { const styles = useStyles(); ... }
 */
export function makeStyles<T extends NamedStyles>(factory: (theme: Theme) => T): () => T {
  const sheets = {
    light: StyleSheet.create(factory(lightTheme)) as T,
    dark: StyleSheet.create(factory(darkTheme)) as T,
  };
  return function useStyles(): T {
    return sheets[useTheme().scheme];
  };
}
