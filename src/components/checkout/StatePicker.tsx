import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { INDIAN_STATES } from '@/constants/commerce';
import { useTheme } from '@/context/ThemeContext';

export interface StatePickerProps {
  value: string;
  onChange: (state: string) => void;
  error?: string;
}

/** Field that opens a searchable list of Indian states and union territories. */
export function StatePicker({ value, onChange, error }: StatePickerProps) {
  const { colors, radius } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const term = query.trim().toLowerCase();
  const options = term ? INDIAN_STATES.filter((state) => state.toLowerCase().includes(term)) : INDIAN_STATES;

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  return (
    <View style={styles.container}>
      <Text variant="captionMedium" color="textSecondary" style={styles.label}>
        State
      </Text>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={value ? `State: ${value}. Change state` : 'Select state'}
        style={[
          styles.field,
          {
            borderRadius: radius.md,
            borderColor: error ? colors.danger : colors.border,
            backgroundColor: colors.inputBackground,
          },
        ]}>
        <Icon name="map-outline" size={20} color="textMuted" />
        <Text variant="body" color={value ? 'text' : 'textMuted'} style={styles.flex} numberOfLines={1}>
          {value || 'Select state'}
        </Text>
        <Icon name="chevron-down" size={18} color="textMuted" />
      </Pressable>
      {error ? (
        <Text variant="small" color="danger" style={styles.label}>
          {error}
        </Text>
      ) : null}

      <BottomSheet visible={open} onClose={close} title="Select state">
        <TextField
          value={query}
          onChangeText={setQuery}
          placeholder="Search states"
          leftIcon="search"
          autoCorrect={false}
          accessibilityLabel="Search states"
        />
        <View style={styles.list}>
          {options.map((state) => {
            const selected = state === value;
            return (
              <Pressable
                key={state}
                onPress={() => {
                  onChange(state);
                  close();
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                style={[styles.option, { borderBottomColor: colors.divider }]}>
                <Text variant={selected ? 'bodySemibold' : 'body'} color={selected ? 'primary' : 'text'} style={styles.flex}>
                  {state}
                </Text>
                {selected ? <Icon name="checkmark" size={18} color="primary" /> : null}
              </Pressable>
            );
          })}
          {options.length === 0 ? (
            <Text variant="caption" color="textMuted" align="center" style={styles.empty}>
              No state matches “{query}”
            </Text>
          ) : null}
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  label: {
    marginLeft: 2,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 14,
    borderWidth: 1.5,
  },
  flex: {
    flex: 1,
  },
  list: {
    marginTop: 8,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  empty: {
    paddingVertical: 24,
  },
});
