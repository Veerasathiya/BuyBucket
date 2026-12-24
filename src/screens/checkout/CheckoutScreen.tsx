import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { CartItemRow } from '@/components/cart/CartItemRow';
import { CouponRow } from '@/components/cart/CartExtras';
import { PriceSummary } from '@/components/cart/PriceSummary';
import { AddressCard } from '@/components/checkout/AddressCard';
import {
  Button,
  EmptyState,
  ErrorState,
  Icon,
  Screen,
  Section,
  SelectableCard,
  Skeleton,
  StepIndicator,
  StickyFooter,
  Text,
} from '@/components/ui';
import { CHECKOUT_STEPS, DELIVERY_METHODS, getDeliveryMethod } from '@/constants/commerce';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { useCheckoutSession } from '@/hooks/useCheckoutSession';
import { openTab } from '@/navigation/tabs';
import { useCartStore } from '@/store/cartStore';
import { useCheckoutStore } from '@/store/checkoutStore';
import type { DeliveryEstimate } from '@/types';
import { deliveryLabel } from '@/utils/delivery';
import { formatPrice } from '@/utils/format';
import { calculatePriceBreakdown } from '@/utils/pricing';

function Serviceability({ loading, estimate }: { loading: boolean; estimate: DeliveryEstimate | undefined }) {
  if (loading) {
    return (
      <Text variant="small" color="textMuted" style={styles.serviceability}>
        Checking delivery options…
      </Text>
    );
  }
  if (!estimate) return null;
  if (!estimate.serviceable) {
    return (
      <View style={[styles.serviceability, styles.inline]}>
        <Icon name="alert-circle" size={15} color="danger" />
        <Text variant="small" color="danger" style={styles.flex}>
          We don&apos;t deliver to {estimate.pincode} yet. Choose another address.
        </Text>
      </View>
    );
  }
  return (
    <View style={[styles.serviceability, styles.inline]}>
      <Icon name="checkmark-circle" size={15} color="success" />
      <Text variant="small" color="success" style={styles.flex}>
        Delivery available{estimate.codAvailable ? ' · Cash on Delivery eligible' : ''}
      </Text>
    </View>
  );
}

export default function CheckoutScreen() {
  const { spacing } = useTheme();
  const toast = useToast();
  const { now, source, lines, coupon, addresses, address, estimate, sameDayAvailable, deliveryMethod, breakdown } =
    useCheckoutSession();
  const setDeliveryMethod = useCheckoutStore((state) => state.setDeliveryMethod);
  const setBuyNowQuantity = useCheckoutStore((state) => state.setBuyNowQuantity);
  const setBuyNowCoupon = useCheckoutStore((state) => state.setBuyNowCoupon);
  const removeCartCoupon = useCartStore((state) => state.removeCoupon);

  if (lines.length === 0) {
    return (
      <Screen>
        <EmptyState
          icon="bag-handle-outline"
          title="Nothing to check out"
          message="Your cart is empty. Add a few things and come back."
          actionLabel="Start shopping"
          onAction={() => openTab('/')}
        />
      </Screen>
    );
  }

  const isBuyNow = source === 'buy_now';
  const method = getDeliveryMethod(deliveryMethod);
  const pincodeDays = estimate.data?.estimatedDays;
  const notServiceable = Boolean(estimate.data && !estimate.data.serviceable);

  const proceed = () => {
    if (!address) {
      router.push('/addresses/form?select=1');
      return;
    }
    if (notServiceable) {
      toast.show({ message: 'Choose an address we can deliver to', type: 'error' });
      return;
    }
    router.push('/payment');
  };

  return (
    <Screen background="backgroundAlt">
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }} showsVerticalScrollIndicator={false}>
        <StepIndicator steps={CHECKOUT_STEPS} current={1} />

        <Section
          title="Delivery address"
          actionLabel={address ? 'Change' : undefined}
          onAction={() => router.push('/addresses?select=1')}>
          {addresses.isPending ? (
            <Skeleton height={112} radius={12} />
          ) : addresses.isError ? (
            <ErrorState error={addresses.error} onRetry={() => addresses.refetch()} compact />
          ) : address ? (
            <AddressCard
              address={address}
              footer={<Serviceability loading={estimate.isPending && estimate.fetchStatus !== 'idle'} estimate={estimate.data} />}
            />
          ) : (
            <EmptyState
              icon="location-outline"
              title="Add a delivery address"
              message="Tell us where to deliver your order."
              actionLabel="Add address"
              onAction={() => router.push('/addresses/form?select=1')}
              compact
            />
          )}
        </Section>

        <Section title="Delivery method">
          {DELIVERY_METHODS.map((option) => {
            const unavailable = option.id === 'same_day' && Boolean(estimate.data) && !sameDayAvailable;
            const optionBreakdown = calculatePriceBreakdown({ lines, coupon, deliveryMethod: option.id, now });
            return (
              <SelectableCard
                key={option.id}
                selected={deliveryMethod === option.id}
                onPress={() => setDeliveryMethod(option.id)}
                disabled={unavailable}
                accessibilityLabel={`${option.title}, ${optionBreakdown.deliveryFeeWaived ? 'free' : formatPrice(option.fee)}`}>
                <View style={styles.methodTop}>
                  <Text variant="bodySemibold" style={styles.flex}>
                    {option.title}
                  </Text>
                  {optionBreakdown.deliveryFeeWaived ? (
                    <View style={styles.inline}>
                      <Text variant="small" color="textMuted" strike>
                        {formatPrice(option.fee)}
                      </Text>
                      <Text variant="captionMedium" color="success">
                        FREE
                      </Text>
                    </View>
                  ) : (
                    <Text variant="captionMedium">{formatPrice(option.fee)}</Text>
                  )}
                </View>
                <Text variant="caption" color={unavailable ? 'textMuted' : 'textSecondary'}>
                  {unavailable
                    ? 'Not available for this pincode'
                    : `Get it by ${deliveryLabel(option.id, new Date(now), pincodeDays)}${
                        option.id === 'same_day' ? ' · order before 2 PM' : ''
                      }`}
                </Text>
                {option.id === 'standard' && !optionBreakdown.deliveryFeeWaived ? (
                  <Text variant="small" color="primary">
                    Free on orders above {formatPrice(option.freeAbove ?? 0)}
                  </Text>
                ) : null}
              </SelectableCard>
            );
          })}
        </Section>

        <Section
          title={`Items (${breakdown.itemCount})`}
          actionLabel={isBuyNow ? undefined : 'Edit cart'}
          onAction={() => openTab('/cart')}>
          {lines.map((line) => (
            <CartItemRow
              key={line.key}
              item={line}
              onQuantityChange={isBuyNow ? setBuyNowQuantity : undefined}
              onLimitReached={() =>
                toast.show({ message: `You can buy up to ${line.maxQuantity} of this item per order`, type: 'info' })
              }
            />
          ))}
        </Section>

        <CouponRow
          coupon={coupon}
          discount={breakdown.couponDiscount}
          message={breakdown.couponMessage}
          onPress={() => router.push(isBuyNow ? '/coupons?for=buy_now' : '/coupons')}
          onRemove={() => (isBuyNow ? setBuyNowCoupon(null) : removeCartCoupon())}
        />

        <PriceSummary breakdown={breakdown} deliveryLabel={`Delivery (${method.title})`} deliveryBaseFee={method.fee} />

        <View style={styles.inline}>
          <Icon name="lock-closed" size={14} color="textMuted" />
          <Text variant="small" color="textMuted" style={styles.flex}>
            Prices are confirmed by our servers when you place the order.
          </Text>
        </View>
      </ScrollView>

      <StickyFooter style={styles.footer}>
        <View style={styles.flex}>
          <Text variant="price">{formatPrice(breakdown.total)}</Text>
          <Text variant="small" color="textSecondary">
            Incl. GST & delivery
          </Text>
        </View>
        <Button
          title={address ? 'Continue to payment' : 'Add address'}
          iconRight="arrow-forward"
          onPress={proceed}
          disabled={addresses.isPending || notServiceable}
        />
      </StickyFooter>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  inline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  serviceability: {
    marginTop: 6,
  },
  methodTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
});
