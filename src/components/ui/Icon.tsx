import Ionicons from '@expo/vector-icons/Ionicons';
import type { StyleProp, TextStyle } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import type { IconName } from '@/types';

import type { ColorToken } from './Text';

export interface IconProps {
  name: IconName;
  size?: number;
  /** A theme color token or any color value. */
  color?: ColorToken | (string & {});
  style?: StyleProp<TextStyle>;
}

export function Icon({ name, size = 22, color = 'text', style }: IconProps) {
  const { colors } = useTheme();
  const resolved = color in colors ? colors[color as ColorToken] : color;
  return <Ionicons name={name} size={size} color={resolved} style={style} allowFontScaling={false} />;
}
