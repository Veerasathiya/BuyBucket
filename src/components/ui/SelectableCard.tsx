import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import { haptics } from '@/utils/haptics';

import { PressableScale } from './PressableScale';

export interface SelectableCardProps {
  selected: boolean;
  onPress: () => void;
  children: ReactNode;
  disabled?: boolean;
  /** Radio for single choice (default) or checkbox for multiple choice. */
  indicator?: 'radio' | 'checkbox';
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/** A tappable option row with a radio/checkbox indicator (delivery, payment, reasons…). */
export function SelectableCard({
  selected,
  onPress,
  children,
  disabled,
  indicator = 'radio',
  style,
  accessibilityLabel,
}: SelectableCardProps) {
  const { colors, radius } = useTheme();
  return (
    <PressableScale
      onPress={() => {
        haptics.selection();
        onPress();
      }}
      disabled={disabled}
      scaleTo={0.985}
      accessibilityRole={indicator === 'radio' ? 'radio' : 'checkbox'}
      accessibilityState={{ checked: selected, disabled }}
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.card,
        {
          borderRadius: radius.lg,
          borderColor: selected ? colors.primary : colors.border,
          backgroundColor: selected ? colors.primarySoft : colors.surface,
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}>
      <View
        style={[
          indicator === 'radio' ? styles.radio : styles.checkbox,
          { borderColor: selected ? colors.primary : colors.borderStrong },
          indicator === 'checkbox' && selected && { backgroundColor: colors.primary },
        ]}>
        {selected && indicator === 'radio' ? <View style={[styles.radioDot, { backgroundColor: colors.primary }]} /> : null}
        {selected && indicator === 'checkbox' ? <View style={[styles.check, { borderColor: colors.onPrimary }]} /> : null}
      </View>
      <View style={styles.content}>{children}</View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderWidth: 1.5,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  radioDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  check: {
    width: 10,
    height: 6,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    transform: [{ rotate: '-45deg' }],
    marginTop: -2,
  },
  content: {
    flex: 1,
  },
});
