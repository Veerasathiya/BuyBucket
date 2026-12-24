import { Pressable, StyleSheet, View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/context/ThemeContext';
import type { ProductSort } from '@/types';
import { haptics } from '@/utils/haptics';

export const SORT_OPTIONS: { value: ProductSort; label: string }[] = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'popularity', label: 'Popularity' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest first' },
  { value: 'rating', label: 'Customer rating' },
  { value: 'discount', label: 'Biggest discount' },
];

export function sortLabel(sort: ProductSort): string {
  return SORT_OPTIONS.find((option) => option.value === sort)?.label ?? 'Relevance';
}

export interface SortSheetProps {
  visible: boolean;
  onClose: () => void;
  value: ProductSort;
  onChange: (sort: ProductSort) => void;
}

export function SortSheet({ visible, onClose, value, onChange }: SortSheetProps) {
  const { colors } = useTheme();
  return (
    <BottomSheet visible={visible} onClose={onClose} title="Sort by">
      <View accessibilityRole="radiogroup">
        {SORT_OPTIONS.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              onPress={() => {
                haptics.selection();
                onChange(option.value);
                onClose();
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              style={({ pressed }) => [styles.row, { borderBottomColor: colors.divider }, pressed && { opacity: 0.6 }]}>
              <Text variant={selected ? 'bodySemibold' : 'body'} color={selected ? 'primary' : 'text'}>
                {option.label}
              </Text>
              <Icon
                name={selected ? 'radio-button-on' : 'radio-button-off'}
                size={22}
                color={selected ? 'primary' : 'borderStrong'}
              />
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
