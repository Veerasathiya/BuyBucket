import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import { haptics } from '@/utils/haptics';

import { Icon } from './Icon';
import { Text } from './Text';

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: ReactNode;
  error?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function Checkbox({ checked, onChange, label, error, disabled, style, accessibilityLabel }: CheckboxProps) {
  const { colors } = useTheme();
  return (
    <View style={style}>
      <Pressable
        onPress={() => {
          haptics.selection();
          onChange(!checked);
        }}
        disabled={disabled}
        hitSlop={6}
        accessibilityRole="checkbox"
        accessibilityState={{ checked, disabled }}
        accessibilityLabel={accessibilityLabel ?? (typeof label === 'string' ? label : undefined)}
        style={styles.row}>
        <View
          style={[
            styles.box,
            {
              borderColor: error ? colors.danger : checked ? colors.primary : colors.borderStrong,
              backgroundColor: checked ? colors.primary : 'transparent',
            },
          ]}>
          {checked ? <Icon name="checkmark" size={15} color="onPrimary" /> : null}
        </View>
        {typeof label === 'string' ? (
          <Text variant="caption" color="textSecondary" style={styles.label}>
            {label}
          </Text>
        ) : (
          <View style={styles.label}>{label}</View>
        )}
      </Pressable>
      {error ? (
        <Text variant="small" color="danger" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  label: {
    flex: 1,
  },
  error: {
    marginTop: 4,
    marginLeft: 32,
  },
});
