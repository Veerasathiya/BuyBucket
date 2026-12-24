import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import type { IconName } from '@/types';
import { haptics } from '@/utils/haptics';

import { Icon } from './Icon';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  /** Small trailing count, e.g. number of products for a brand. */
  count?: number;
  disabled?: boolean;
  /** Visually strikes the label (e.g. sold-out size) while staying readable. */
  unavailable?: boolean;
  /** Colour swatch shown before the label. */
  swatch?: string;
  size?: 'sm' | 'md';
  style?: StyleProp<ViewStyle>;
}

export function Chip({
  label,
  selected = false,
  onPress,
  icon,
  count,
  disabled,
  unavailable,
  swatch,
  size = 'md',
  style,
}: ChipProps) {
  const { colors, radius } = useTheme();
  return (
    <PressableScale
      onPress={() => {
        haptics.selection();
        onPress?.();
      }}
      disabled={disabled || !onPress}
      scaleTo={0.95}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: disabled || unavailable }}
      accessibilityLabel={unavailable ? `${label}, unavailable` : label}
      style={[
        styles.chip,
        size === 'sm' && styles.small,
        {
          borderRadius: radius.pill,
          backgroundColor: selected ? colors.primarySoft : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
          opacity: disabled ? 0.45 : 1,
        },
        style,
      ]}>
      {swatch ? <View style={[styles.swatch, { backgroundColor: swatch, borderColor: colors.borderStrong }]} /> : null}
      {icon ? <Icon name={icon} size={15} color={selected ? 'primary' : 'textSecondary'} /> : null}
      <Text
        variant={size === 'sm' ? 'small' : 'captionMedium'}
        color={selected ? 'primary' : unavailable ? 'textMuted' : 'text'}
        strike={unavailable}
        numberOfLines={1}>
        {label}
      </Text>
      {count !== undefined ? (
        <Text variant="small" color={selected ? 'primary' : 'textMuted'}>
          {count}
        </Text>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 38,
    paddingHorizontal: 14,
    borderWidth: 1.5,
  },
  small: {
    minHeight: 32,
    paddingHorizontal: 11,
  },
  swatch: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
