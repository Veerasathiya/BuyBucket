import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import type { IconName } from '@/types';

import { Icon } from './Icon';
import { PressableScale } from './PressableScale';
import { Text, type ColorToken } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'accent';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  iconRight?: IconName;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

const HEIGHT: Record<ButtonSize, number> = { sm: 36, md: 48, lg: 54 };
const PADDING: Record<ButtonSize, number> = { sm: 14, md: 20, lg: 24 };

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  loading = false,
  disabled = false,
  fullWidth = false,
  style,
  accessibilityLabel,
  accessibilityHint,
  testID,
}: ButtonProps) {
  const { colors, radius } = useTheme();

  const palette: Record<ButtonVariant, { background: string; border: string; text: ColorToken }> = {
    primary: { background: colors.primary, border: colors.primary, text: 'onPrimary' },
    secondary: { background: colors.primarySoft, border: colors.primarySoft, text: 'primary' },
    outline: { background: 'transparent', border: colors.borderStrong, text: 'text' },
    ghost: { background: 'transparent', border: 'transparent', text: 'primary' },
    danger: { background: colors.danger, border: colors.danger, text: 'onStatus' },
    accent: { background: colors.accent, border: colors.accent, text: 'onAccent' },
  };
  const { background, border, text } = palette[variant];
  const inactive = disabled || loading;
  const iconSize = size === 'sm' ? 16 : 20;

  return (
    <PressableScale
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      testID={testID}
      style={[
        styles.base,
        {
          height: HEIGHT[size],
          paddingHorizontal: PADDING[size],
          borderRadius: size === 'sm' ? radius.sm : radius.md,
          backgroundColor: background,
          borderColor: border,
          opacity: disabled && !loading ? 0.5 : 1,
        },
        fullWidth && styles.fullWidth,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={colors[text]} size="small" />
      ) : (
        <View style={styles.content}>
          {icon ? <Icon name={icon} size={iconSize} color={text} /> : null}
          <Text variant={size === 'sm' ? 'captionMedium' : 'bodySemibold'} color={text} numberOfLines={1}>
            {title}
          </Text>
          {iconRight ? <Icon name={iconRight} size={iconSize} color={text} /> : null}
        </View>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
