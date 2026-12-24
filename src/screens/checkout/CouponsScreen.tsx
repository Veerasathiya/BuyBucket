import { useMutation } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge, Button, EmptyState, ErrorState, FormScrollView, Icon, Screen, Skeleton, Text, TextField } from '@/components/ui';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { useCoupons } from '@/hooks/queries/catalog';
import { useCoarseNow } from '@/hooks/useNow';
import { openTab } from '@/navigation/tabs';
import { getErrorMessage } from '@/services/api/errors';
import { cartService } from '@/services/cart.service';
import { useCartStore } from '@/store/cartStore';
import { useCheckoutStore } from '@/store/checkoutStore';
import type { Coupon } from '@/types';
import { formatDate, formatPrice } from '@/utils/format';
import { haptics } from '@/utils/haptics';
import { evaluateCoupon } from '@/utils/pricing';

function CouponCard({
  coupon,
  subtotal,
  now,
  applied,
  onApply,
  onRemove,
}: {
  coupon: Coupon;
  subtotal: number;
  now: number;
  applied: boolean;
  onApply: () => void;
  onRemove: () => void;
}) {
  const { colors, radius } = useTheme();
  const result = evaluateCoupon(coupon, subtotal, now);
  const benefit = result.freeDelivery ? 'Free delivery on this order' : `You save ${formatPrice(result.discount)}`;

  return (
    <View
      style={[
        styles.coupon,
        {
          backgroundColor: colors.surface,
          borderColor: applied ? colors.primary : colors.border,
          borderRadius: radius.lg,
          opacity: result.applicable || applied ? 1 : 0.75,
        },
      ]}>
      <View style={[styles.couponStripe, { backgroundColor: result.applicable ? colors.accent : colors.borderStrong }]} />
      <View style={styles.couponBody}>
        <View style={styles.couponTop}>
          <View style={[styles.code, { borderColor: colors.accent, backgroundColor: colors.accentSoft, borderRadius: radius.sm }]}>
            <Icon name="pricetag" size={13} color="accentText" />
            <Text variant="captionMedium" color="accentText">
              {coupon.code}
            </Text>
          </View>
          {applied ? (
            <Button title="Remove" variant="ghost" size="sm" onPress={onRemove} accessibilityLabel={`Remove ${coupon.code}`} />
          ) : (
            <Button
              title="Apply"
              variant={result.applicable ? 'primary' : 'outline'}
              size="sm"
              disabled={!result.applicable}
              onPress={onApply}
              accessibilityLabel={`Apply ${coupon.code}`}
            />
          )}
        </View>
        <Text variant="bodySemibold">{coupon.title}</Text>
        <Text variant="caption" color="textSecondary">
          {coupon.description}
        </Text>
        {applied ? <Badge label="Applied" tone="primary" icon="checkmark-circle" style={styles.badge} /> : null}
        {result.applicable ? (
          <Text variant="captionMedium" color="success">
            {benefit}
          </Text>
        ) : (
          <Text variant="captionMedium" color="warning">
            {result.message}
          </Text>
        )}
        <Text variant="small" color="textMuted">
          {coupon.minOrderValue > 0 ? `Min. order ${formatPrice(coupon.minOrderValue)} · ` : ''}Valid till{' '}
          {formatDate(coupon.expiresAt, 'medium')}
        </Text>
      </View>
    </View>
  );
}

/** Coupon picker for the cart or for a buy-now checkout (`?for=buy_now`). */
export default function CouponsScreen() {
  const params = useLocalSearchParams<{ for?: string }>();
  const isBuyNow = params.for === 'buy_now';
  const toast = useToast();
  const now = useCoarseNow();
  const { spacing } = useTheme();

  const cartItems = useCartStore((state) => state.items);
  const cartCoupon = useCartStore((state) => state.coupon);
  const applyCartCoupon = useCartStore((state) => state.applyCoupon);
  const removeCartCoupon = useCartStore((state) => state.removeCoupon);
  const buyNowItem = useCheckoutStore((state) => state.buyNowItem);
  const buyNowCoupon = useCheckoutStore((state) => state.buyNowCoupon);
  const setBuyNowCoupon = useCheckoutStore((state) => state.setBuyNowCoupon);

  const lines = isBuyNow ? (buyNowItem ? [buyNowItem] : []) : cartItems;
  const applied = isBuyNow ? buyNowCoupon : cartCoupon;
  const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);

  const coupons = useCoupons();
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string>();
  const validate = useMutation({ mutationFn: (value: string) => cartService.validateCoupon(value, subtotal) });

  const apply = (coupon: Coupon) => {
    if (isBuyNow) setBuyNowCoupon(coupon);
    else applyCartCoupon(coupon);
    haptics.success();
    toast.show({ message: `${coupon.code} applied`, type: 'success' });
    router.back();
  };

  const remove = () => {
    if (isBuyNow) setBuyNowCoupon(null);
    else removeCartCoupon();
    toast.show({ message: 'Coupon removed', type: 'info' });
  };

  const submitCode = async () => {
    const value = code.trim().toUpperCase();
    if (!value) {
      setCodeError('Enter a coupon code');
      return;
    }
    try {
      apply(await validate.mutateAsync(value));
    } catch (error) {
      haptics.error();
      setCodeError(getErrorMessage(error));
    }
  };

  if (lines.length === 0) {
    return (
      <Screen>
        <EmptyState
          icon="pricetags-outline"
          title="Add items to use coupons"
          message="Coupons apply to the items in your cart. Add something you love first."
          actionLabel="Start shopping"
          onAction={() => openTab('/')}
        />
      </Screen>
    );
  }

  const sorted = [...(coupons.data ?? [])].sort((a, b) => {
    const left = evaluateCoupon(a, subtotal, now);
    const right = evaluateCoupon(b, subtotal, now);
    if (left.applicable !== right.applicable) return left.applicable ? -1 : 1;
    return right.discount - left.discount;
  });

  return (
    <Screen background="backgroundAlt">
      <FormScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
        <View style={styles.inputRow}>
          <TextField
            value={code}
            onChangeText={(text) => {
              setCode(text.toUpperCase());
              setCodeError(undefined);
            }}
            placeholder="Enter coupon code"
            leftIcon="pricetag-outline"
            autoCapitalize="characters"
            autoCorrect={false}
            returnKeyType="done"
            onSubmitEditing={() => submitCode()}
            error={codeError}
            maxLength={20}
            accessibilityLabel="Coupon code"
            containerStyle={styles.flex}
          />
          <Button title="Apply" onPress={() => submitCode()} loading={validate.isPending} style={styles.applyButton} />
        </View>

        <Text variant="overline" color="textSecondary" style={styles.heading}>
          AVAILABLE COUPONS
        </Text>

        {coupons.isPending ? (
          [0, 1, 2].map((key) => <Skeleton key={key} height={132} radius={16} />)
        ) : coupons.isError ? (
          <ErrorState error={coupons.error} onRetry={() => coupons.refetch()} compact />
        ) : sorted.length === 0 ? (
          <EmptyState icon="pricetags-outline" title="No coupons right now" message="Check back soon for new offers." compact />
        ) : (
          sorted.map((coupon) => (
            <CouponCard
              key={coupon.code}
              coupon={coupon}
              subtotal={subtotal}
              now={now}
              applied={applied?.code === coupon.code}
              onApply={() => apply(coupon)}
              onRemove={remove}
            />
          ))
        )}
      </FormScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  applyButton: {
    height: 52,
  },
  heading: {
    marginTop: 8,
  },
  coupon: {
    flexDirection: 'row',
    borderWidth: 1,
    overflow: 'hidden',
  },
  couponStripe: {
    width: 6,
  },
  couponBody: {
    flex: 1,
    padding: 14,
    gap: 4,
  },
  couponTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  code: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  badge: {
    alignSelf: 'flex-start',
  },
});
