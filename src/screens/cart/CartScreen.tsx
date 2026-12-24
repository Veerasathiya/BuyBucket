import { router } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';

import { CartItemRow } from '@/components/cart/CartItemRow';
import { CouponRow, FreeDeliveryProgress } from '@/components/cart/CartExtras';
import { PriceSummary } from '@/components/cart/PriceSummary';
import { Button, EmptyState, Icon, Screen, Text } from '@/components/ui';
import { getDeliveryMethod } from '@/constants/commerce';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { useCartActions } from '@/hooks/useCartActions';
import { useCoarseNow } from '@/hooks/useNow';
import { openTab } from '@/navigation/tabs';
import { useCartStore } from '@/store/cartStore';
import { useCheckoutStore } from '@/store/checkoutStore';
import { useWishlistStore } from '@/store/wishlistStore';
import { formatPrice, pluralize } from '@/utils/format';
import { calculatePriceBreakdown } from '@/utils/pricing';

export default function CartScreen() {
  const { colors, spacing } = useTheme();
  const toast = useToast();
  const now = useCoarseNow();
  const items = useCartStore((state) => state.items);
  const coupon = useCartStore((state) => state.coupon);
  const setQuantity = useCartStore((state) => state.setQuantity);
  const removeCoupon = useCartStore((state) => state.removeCoupon);
  const wishlistCount = useWishlistStore((state) => state.items.length);
  const startCartCheckout = useCheckoutStore((state) => state.startCartCheckout);
  const { removeWithUndo, moveToWishlist } = useCartActions();

  if (items.length === 0) {
    return (
      <Screen>
        <EmptyState
          icon="bag-handle-outline"
          title="Your cart is empty"
          message="Looks like you haven't added anything yet. Today's deals are a great place to start."
          actionLabel="Start shopping"
          onAction={() => openTab('/')}
          secondaryLabel={wishlistCount > 0 ? `View wishlist (${wishlistCount})` : undefined}
          onSecondary={wishlistCount > 0 ? () => openTab('/wishlist') : undefined}
        />
      </Screen>
    );
  }

  const standard = getDeliveryMethod('standard');
  const breakdown = calculatePriceBreakdown({ lines: items, coupon, deliveryMethod: 'standard', now });

  const checkout = () => {
    startCartCheckout();
    router.push('/checkout');
  };

  return (
    <Screen background="backgroundAlt">
      <FlatList
        data={items}
        keyExtractor={(item) => item.key}
        contentContainerStyle={[styles.content, { padding: spacing.lg }]}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text variant="caption" color="textSecondary">
              {pluralize(breakdown.itemCount, 'item')} in your cart
            </Text>
            <FreeDeliveryProgress amountForFreeDelivery={breakdown.amountForFreeDelivery} />
          </View>
        }
        renderItem={({ item }) => (
          <CartItemRow
            item={item}
            onQuantityChange={(quantity) => setQuantity(item.key, quantity)}
            onRemove={() => removeWithUndo(item)}
            onSaveForLater={() => moveToWishlist(item)}
            onLimitReached={() =>
              toast.show({ message: `You can buy up to ${item.maxQuantity} of this item per order`, type: 'info' })
            }
          />
        )}
        ListFooterComponent={
          <View style={styles.footer}>
            <CouponRow
              coupon={coupon}
              discount={breakdown.couponDiscount}
              message={breakdown.couponMessage}
              onPress={() => router.push('/coupons')}
              onRemove={removeCoupon}
            />
            <PriceSummary breakdown={breakdown} deliveryLabel="Delivery (standard)" deliveryBaseFee={standard.fee} />
            <View style={styles.trust}>
              <Icon name="shield-checkmark" size={18} color="success" />
              <Text variant="small" color="textSecondary" style={styles.flex}>
                Safe and secure payments. Easy returns. 100% authentic products.
              </Text>
            </View>
          </View>
        }
      />
      <View style={[styles.bar, { backgroundColor: colors.surface, borderTopColor: colors.border, paddingHorizontal: spacing.lg }]}>
        <View style={styles.flex}>
          <Text variant="price">{formatPrice(breakdown.total)}</Text>
          {breakdown.savings > 0 ? (
            <Text variant="small" color="success">
              Saving {formatPrice(breakdown.savings)}
            </Text>
          ) : (
            <Text variant="small" color="textSecondary">
              Incl. GST
            </Text>
          )}
        </View>
        <Button title="Checkout" iconRight="arrow-forward" onPress={checkout} style={styles.checkout} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 12,
  },
  header: {
    gap: 10,
  },
  footer: {
    gap: 12,
    marginTop: 4,
  },
  trust: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 4,
  },
  flex: {
    flex: 1,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  checkout: {
    minWidth: 160,
  },
});
