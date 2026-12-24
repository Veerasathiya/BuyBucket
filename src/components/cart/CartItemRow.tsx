import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { PriceTag } from '@/components/ui/PriceTag';
import { QuantityStepper } from '@/components/ui/QuantityStepper';
import { RemoteImage } from '@/components/ui/RemoteImage';
import { Text } from '@/components/ui/Text';
import { COMMERCE } from '@/constants/commerce';
import { useTheme } from '@/context/ThemeContext';
import type { CheckoutLine } from '@/types';
import { formatPrice } from '@/utils/format';
import { describeVariants } from '@/utils/product';

export interface CartItemRowProps {
  item: CheckoutLine & { maxQuantity?: number };
  /** Omit to render a read-only row (checkout summary, order details). */
  onQuantityChange?: (quantity: number) => void;
  onRemove?: () => void;
  onSaveForLater?: () => void;
  onLimitReached?: () => void;
}

export function CartItemRow({ item, onQuantityChange, onRemove, onSaveForLater, onLimitReached }: CartItemRowProps) {
  const { colors, radius } = useTheme();
  const editable = Boolean(onQuantityChange);
  const variantText = describeVariants(item.variants);
  const maxQuantity = item.maxQuantity ?? COMMERCE.maxQuantityPerItem;

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.lg }]}>
      <View style={styles.row}>
        <Pressable
          onPress={() => router.push(`/product/${item.productId}`)}
          accessibilityRole="imagebutton"
          accessibilityLabel={`Open ${item.title}`}
          style={[styles.imageWrap, { backgroundColor: colors.imageWell, borderRadius: radius.md }]}>
          <RemoteImage uri={item.image} style={styles.image} recyclingKey={item.productId} />
        </Pressable>
        <View style={styles.info}>
          <Text variant="small" color="textSecondary" numberOfLines={1}>
            {item.brand}
          </Text>
          <Text variant="captionMedium" numberOfLines={2}>
            {item.title}
          </Text>
          {variantText ? (
            <Text variant="small" color="textSecondary" numberOfLines={1}>
              {variantText}
            </Text>
          ) : null}
          <PriceTag price={item.price} mrp={item.mrp} size="sm" />
          {!editable ? (
            <Text variant="small" color="textSecondary">
              Qty {item.quantity} · {formatPrice(item.price * item.quantity)}
            </Text>
          ) : maxQuantity <= COMMERCE.lowStockThreshold && maxQuantity < COMMERCE.maxQuantityPerItem ? (
            <Text variant="small" color="warning">
              Only {maxQuantity} left in stock
            </Text>
          ) : null}
        </View>
      </View>
      {editable ? (
        <View style={[styles.actions, { borderTopColor: colors.divider }]}>
          <QuantityStepper
            value={item.quantity}
            max={maxQuantity}
            onChange={(quantity) => onQuantityChange?.(quantity)}
            onRemove={onRemove}
            onLimitReached={onLimitReached}
            size="sm"
          />
          <View style={styles.links}>
            {onSaveForLater ? (
              <Pressable onPress={onSaveForLater} hitSlop={8} accessibilityRole="button" style={styles.link}>
                <Icon name="heart-outline" size={16} color="textSecondary" />
                <Text variant="small" color="textSecondary">
                  Save for later
                </Text>
              </Pressable>
            ) : null}
            {onRemove ? (
              <Pressable onPress={onRemove} hitSlop={8} accessibilityRole="button" style={styles.link}>
                <Icon name="trash-outline" size={16} color="textSecondary" />
                <Text variant="small" color="textSecondary">
                  Remove
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  imageWrap: {
    width: 88,
    height: 88,
    padding: 8,
  },
  image: {
    flex: 1,
  },
  info: {
    flex: 1,
    gap: 3,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
    gap: 8,
  },
  links: {
    flexDirection: 'row',
    gap: 16,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});
