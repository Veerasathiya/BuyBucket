import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { COMMERCE } from '@/constants/commerce';
import { useTheme } from '@/context/ThemeContext';
import type { IconName } from '@/types';
import { formatPrice } from '@/utils/format';

const ITEMS: { icon: IconName; title: string; subtitle: string }[] = [
  { icon: 'car-outline', title: 'Free delivery', subtitle: `Above ${formatPrice(COMMERCE.freeDeliveryThreshold)}` },
  { icon: 'refresh-circle-outline', title: 'Easy returns', subtitle: 'Up to 30 days' },
  { icon: 'shield-checkmark-outline', title: 'Secure pay', subtitle: 'UPI, card, COD' },
];

/** Compact row of store promises shown under the categories. */
export function ValueProps() {
  const { colors, radius } = useTheme();
  return (
    <View style={[styles.row, { backgroundColor: colors.surfaceMuted, borderRadius: radius.lg }]}>
      {ITEMS.map((item) => (
        <View key={item.title} style={styles.item} accessible accessibilityLabel={`${item.title}, ${item.subtitle}`}>
          <Icon name={item.icon} size={20} color="primary" />
          <View style={styles.copy}>
            <Text variant="small" numberOfLines={1}>
              {item.title}
            </Text>
            <Text variant="tiny" color="textSecondary" numberOfLines={1} style={styles.subtitle}>
              {item.subtitle}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    marginHorizontal: 16,
    paddingVertical: 12,
    paddingHorizontal: 8,
    flexDirection: 'row',
  },
  item: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 4,
  },
  copy: {
    flex: 1,
  },
  subtitle: {
    fontWeight: '500',
    letterSpacing: 0,
  },
});
