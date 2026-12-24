import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import type { IconName } from '@/types';

import { Icon } from './Icon';
import { PressableScale } from './PressableScale';
import { Text, type ColorToken } from './Text';

export interface IconButtonProps {
  name: IconName;
  onPress?: () => void;
  accessibilityLabel: string;
  size?: number;
  iconSize?: number;
  variant?: 'plain' | 'filled' | 'outline' | 'overlay';
  color?: ColorToken | (string & {});
  /** Count shown in a badge (hidden when 0). Say it in `accessibilityLabel` too, e.g. "Cart, 2 items". */
  badge?: number;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  hitSlop?: number;
}

export function IconButton({
  name,
  onPress,
  accessibilityLabel,
  size = 40,
  iconSize = 22,
  variant = 'plain',
  color = 'text',
  badge = 0,
  disabled,
  style,
  hitSlop = 6,
}: IconButtonProps) {
  const { colors, isDark } = useTheme();
  const background = {
    plain: 'transparent',
    filled: colors.surfaceMuted,
    outline: 'transparent',
    overlay: isDark ? 'rgba(22, 23, 31, 0.85)' : 'rgba(255, 255, 255, 0.92)',
  }[variant];

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      scaleTo={0.9}
      hitSlop={hitSlop}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.base,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: background,
          borderWidth: variant === 'outline' ? 1 : 0,
          borderColor: colors.border,
          opacity: disabled ? 0.4 : 1,
        },
        style,
      ]}>
      <Icon name={name} size={iconSize} color={color} />
      {badge > 0 ? (
        <View style={[styles.badge, { backgroundColor: colors.danger, borderColor: colors.background }]}>
          <Text variant="tiny" color="onStatus" style={styles.badgeText}>
            {badge > 99 ? '99+' : badge}
          </Text>
        </View>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 2,
    right: 0,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    letterSpacing: 0,
  },
});
