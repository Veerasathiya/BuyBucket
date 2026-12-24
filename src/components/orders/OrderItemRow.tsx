import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { RemoteImage } from '@/components/ui/RemoteImage';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/context/ThemeContext';
import type { IconName, OrderItem } from '@/types';
import { formatPrice } from '@/utils/format';
import { describeVariants } from '@/utils/product';

export interface OrderItemAction {
  label: string;
  icon?: IconName;
  onPress: () => void;
}

/** A purchased item: image, title, variants, quantity and price, with optional actions. */
export function OrderItemRow({ item, actions = [] }: { item: OrderItem; actions?: OrderItemAction[] }) {
  const { colors, radius } = useTheme();
  const variants = describeVariants(item.variants);

  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => router.push(`/product/${item.productId}`)}
        accessibilityRole="imagebutton"
        accessibilityLabel={`Open ${item.title}`}
        style={[styles.imageWrap, { backgroundColor: colors.imageWell, borderRadius: radius.md }]}>
        <RemoteImage uri={item.image} style={styles.image} recyclingKey={item.productId} />
      </Pressable>
      <View style={styles.info}>
        <Text variant="small" color="textMuted" numberOfLines={1}>
          {item.brand}
        </Text>
        <Text variant="bodyMedium" numberOfLines={2}>
          {item.title}
        </Text>
        {variants ? (
          <Text variant="small" color="textSecondary" numberOfLines={1}>
            {variants}
          </Text>
        ) : null}
        <View style={styles.priceRow}>
          <Text variant="captionMedium">{formatPrice(item.price * item.quantity)}</Text>
          {item.mrp > item.price ? (
            <Text variant="small" color="textMuted" strike>
              {formatPrice(item.mrp * item.quantity)}
            </Text>
          ) : null}
          <Text variant="small" color="textSecondary">
            · Qty {item.quantity}
          </Text>
        </View>
        {actions.length > 0 ? (
          <View style={styles.actions}>
            {actions.map((action) => (
              <Pressable
                key={action.label}
                onPress={action.onPress}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`${action.label}: ${item.title}`}
                style={styles.action}>
                {action.icon ? <Icon name={action.icon} size={14} color="primary" /> : null}
                <Text variant="captionMedium" color="primary">
                  {action.label}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  imageWrap: {
    width: 72,
    height: 72,
    padding: 6,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  info: {
    flex: 1,
    gap: 2,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginTop: 6,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 24,
  },
});
