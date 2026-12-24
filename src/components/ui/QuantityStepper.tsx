import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import { haptics } from '@/utils/haptics';

import { Icon } from './Icon';
import { Text } from './Text';

export interface QuantityStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max: number;
  /** When set, the minus button becomes a trash button at the minimum. */
  onRemove?: () => void;
  size?: 'sm' | 'md';
  onLimitReached?: () => void;
}

export function QuantityStepper({ value, onChange, min = 1, max, onRemove, size = 'md', onLimitReached }: QuantityStepperProps) {
  const { colors, radius } = useTheme();
  const height = size === 'sm' ? 32 : 40;
  const atMin = value <= min;
  const atMax = value >= max;
  const showTrash = atMin && Boolean(onRemove);

  const decrement = () => {
    if (showTrash) {
      haptics.medium();
      onRemove?.();
      return;
    }
    if (atMin) return;
    haptics.selection();
    onChange(value - 1);
  };
  const increment = () => {
    if (atMax) {
      haptics.warning();
      onLimitReached?.();
      return;
    }
    haptics.selection();
    onChange(value + 1);
  };

  return (
    <View
      style={[styles.container, { height, borderRadius: radius.sm, borderColor: colors.border, backgroundColor: colors.surface }]}
      accessibilityRole="adjustable"
      accessibilityLabel={`Quantity ${value}`}
      accessibilityValue={{ min, max, now: value }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) => (event.nativeEvent.actionName === 'increment' ? increment() : decrement())}>
      <Pressable
        onPress={decrement}
        disabled={atMin && !onRemove}
        hitSlop={4}
        accessibilityLabel={showTrash ? 'Remove item' : 'Decrease quantity'}
        style={[styles.button, { width: height, opacity: atMin && !onRemove ? 0.35 : 1 }]}>
        <Icon name={showTrash ? 'trash-outline' : 'remove'} size={size === 'sm' ? 16 : 18} color={showTrash ? 'danger' : 'text'} />
      </Pressable>
      <Text variant={size === 'sm' ? 'captionMedium' : 'bodySemibold'} style={styles.value}>
        {value}
      </Text>
      <Pressable
        onPress={increment}
        hitSlop={4}
        accessibilityLabel="Increase quantity"
        style={[styles.button, { width: height, opacity: atMax ? 0.35 : 1 }]}>
        <Icon name="add" size={size === 'sm' ? 16 : 18} color="primary" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  button: {
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    minWidth: 28,
    textAlign: 'center',
  },
});
