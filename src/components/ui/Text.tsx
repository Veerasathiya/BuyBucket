import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import type { ColorPalette, TypographyVariant } from '@/theme';

export type ColorToken = keyof ColorPalette;

export interface TextProps extends RNTextProps {
  variant?: TypographyVariant;
  color?: ColorToken;
  align?: TextStyle['textAlign'];
  weight?: TextStyle['fontWeight'];
  /** Strike-through, e.g. for MRP. */
  strike?: boolean;
  uppercase?: boolean;
}

/** Themed text. Every piece of copy in the app goes through this component. */
export function Text({
  variant = 'body',
  color = 'text',
  align,
  weight,
  strike,
  uppercase,
  style,
  maxFontSizeMultiplier = 1.5,
  ...rest
}: TextProps) {
  const theme = useTheme();
  return (
    <RNText
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      {...rest}
      style={[
        theme.typography[variant],
        { color: theme.colors[color] },
        align ? { textAlign: align } : null,
        weight ? { fontWeight: weight } : null,
        strike ? { textDecorationLine: 'line-through' } : null,
        uppercase ? { textTransform: 'uppercase' } : null,
        style,
      ]}
    />
  );
}
