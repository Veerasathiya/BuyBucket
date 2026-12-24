import { StyleSheet, View } from 'react-native';

import { Chip } from '@/components/ui/Chip';
import { Text } from '@/components/ui/Text';
import type { SelectedVariants, VariantGroup } from '@/types';
import { formatPrice } from '@/utils/format';

export interface VariantSelectorProps {
  groups: VariantGroup[];
  selected: SelectedVariants;
  onSelect: (groupId: string, optionId: string) => void;
  /** Required groups the shopper still has to pick (shown with an error). */
  missingGroupIds?: string[];
}

/** Size / colour / option pickers for the product page. */
export function VariantSelector({ groups, selected, onSelect, missingGroupIds = [] }: VariantSelectorProps) {
  return (
    <View style={styles.container}>
      {groups.map((group) => {
        const current = group.options.find((option) => option.id === selected[group.id]);
        const missing = missingGroupIds.includes(group.id);
        return (
          <View key={group.id} style={styles.group} accessibilityRole="radiogroup" accessibilityLabel={group.name}>
            <Text variant="bodySemibold">
              {group.name}
              {current ? (
                <Text variant="body" color="textSecondary">
                  {`: ${current.label}`}
                </Text>
              ) : null}
            </Text>
            <View style={styles.options}>
              {group.options.map((option) => {
                const delta = option.priceDelta > 0 ? ` (+${formatPrice(option.priceDelta)})` : '';
                return (
                  <Chip
                    key={option.id}
                    label={`${option.label}${delta}`}
                    swatch={group.kind === 'color' ? option.swatch : undefined}
                    selected={selected[group.id] === option.id}
                    unavailable={!option.inStock}
                    disabled={!option.inStock}
                    onPress={() => onSelect(group.id, option.id)}
                  />
                );
              })}
            </View>
            {missing ? (
              <Text variant="small" color="danger" accessibilityLiveRegion="polite">
                Please select a {group.name.toLowerCase()}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 18,
  },
  group: {
    gap: 10,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
