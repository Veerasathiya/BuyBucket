import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { COMMERCE } from '@/constants/commerce';
import { useTheme } from '@/context/ThemeContext';
import type { Coupon } from '@/types';
import { formatPrice } from '@/utils/format';

/** Progress towards free standard delivery. */
export function FreeDeliveryProgress({ amountForFreeDelivery }: { amountForFreeDelivery: number }) {
  const { colors, radius } = useTheme();
  const reached = amountForFreeDelivery <= 0;
  const progress = Math.min(1, Math.max(0, 1 - amountForFreeDelivery / COMMERCE.freeDeliveryThreshold));

  return (
    <View
      style={[styles.progressCard, { backgroundColor: reached ? colors.successSoft : colors.primarySoft, borderRadius: radius.lg }]}
      accessible
      accessibilityLabel={
        reached
          ? 'Your order qualifies for free delivery'
          : `Add ${formatPrice(amountForFreeDelivery)} more for free delivery`
      }>
      <View style={styles.progressRow}>
        <Icon name={reached ? 'checkmark-circle' : 'car-outline'} size={18} color={reached ? 'success' : 'primary'} />
        <Text variant="caption" color="text" style={styles.flex}>
          {reached ? (
            <Text variant="captionMedium" color="success">
              Yay! Your order qualifies for FREE delivery
            </Text>
          ) : (
            <>
              Add <Text variant="captionMedium">{formatPrice(amountForFreeDelivery)}</Text> more for{' '}
              <Text variant="captionMedium" color="primary">
                FREE delivery
              </Text>
            </>
          )}
        </Text>
      </View>
      {!reached ? (
        <View style={[styles.track, { backgroundColor: colors.surface }]}>
          <View style={[styles.fill, { width: `${progress * 100}%`, backgroundColor: colors.primary }]} />
        </View>
      ) : null}
    </View>
  );
}

export interface CouponRowProps {
  coupon: Coupon | null;
  /** Discount the applied coupon gives right now. */
  discount: number;
  /** Explains why an applied coupon currently gives nothing (e.g. minimum not met). */
  message?: string;
  onPress: () => void;
  onRemove: () => void;
}

/** "Apply coupon" entry, or the applied coupon with its savings and a remove action. */
export function CouponRow({ coupon, discount, message, onPress, onRemove }: CouponRowProps) {
  const { colors, radius } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={coupon ? `Coupon ${coupon.code} applied. Change coupon` : 'Apply a coupon'}
      style={[styles.couponCard, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.lg }]}>
      <View style={[styles.couponIcon, { backgroundColor: colors.accentSoft }]}>
        <Icon name="pricetag" size={18} color="accent" />
      </View>
      <View style={styles.flex}>
        {coupon ? (
          <>
            <Text variant="bodySemibold">
              {coupon.code} <Text variant="caption" color="textSecondary">applied</Text>
            </Text>
            {message ? (
              <Text variant="small" color="warning">
                {message}
              </Text>
            ) : (
              <Text variant="small" color="success">
                {discount > 0 ? `You save ${formatPrice(discount)}` : coupon.title}
              </Text>
            )}
          </>
        ) : (
          <>
            <Text variant="bodySemibold">Apply coupon</Text>
            <Text variant="small" color="textSecondary">
              Save more with available offers
            </Text>
          </>
        )}
      </View>
      {coupon ? (
        <Pressable onPress={onRemove} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Remove coupon ${coupon.code}`}>
          <Text variant="captionMedium" color="danger">
            Remove
          </Text>
        </Pressable>
      ) : (
        <Icon name="chevron-forward" size={18} color="textMuted" />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  progressCard: {
    padding: 12,
    gap: 10,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  track: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 3,
  },
  couponCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  couponIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
