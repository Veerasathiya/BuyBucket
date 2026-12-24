import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Divider } from '@/components/ui/Divider';
import { Icon } from '@/components/ui/Icon';
import { Text, type ColorToken } from '@/components/ui/Text';
import { useTheme } from '@/context/ThemeContext';
import type { PriceBreakdown } from '@/types';
import { formatPrice, pluralize } from '@/utils/format';

function Row({ label, value, color, hint }: { label: string; value: ReactNode; color?: ColorToken; hint?: string }) {
  return (
    <View style={styles.row}>
      <View style={styles.label}>
        <Text variant="caption" color="textSecondary">
          {label}
        </Text>
        {hint ? (
          <Text variant="small" color="textMuted">
            {hint}
          </Text>
        ) : null}
      </View>
      {typeof value === 'string' ? (
        <Text variant="captionMedium" color={color ?? 'text'}>
          {value}
        </Text>
      ) : (
        value
      )}
    </View>
  );
}

export interface PriceSummaryProps {
  breakdown: PriceBreakdown;
  /** Label for the delivery line, e.g. "Standard delivery". */
  deliveryLabel?: string;
  /** Fee the delivery method normally costs (shown struck through when waived). */
  deliveryBaseFee?: number;
  title?: string;
}

/** Itemised price details: MRP, discounts, coupon, delivery, GST and total. */
export function PriceSummary({ breakdown, deliveryLabel = 'Delivery', deliveryBaseFee, title = 'Price details' }: PriceSummaryProps) {
  const { colors, radius } = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.lg }]}>
      <Text variant="title">{title}</Text>
      <Row label={`Price (${pluralize(breakdown.itemCount, 'item')})`} value={formatPrice(breakdown.mrpTotal)} />
      {breakdown.productDiscount > 0 ? (
        <Row label="Discount on MRP" value={`− ${formatPrice(breakdown.productDiscount)}`} color="success" />
      ) : null}
      {breakdown.couponDiscount > 0 ? (
        <Row
          label={`Coupon${breakdown.couponCode ? ` (${breakdown.couponCode})` : ''}`}
          value={`− ${formatPrice(breakdown.couponDiscount)}`}
          color="success"
        />
      ) : null}
      <Row
        label={deliveryLabel}
        value={
          breakdown.deliveryFeeWaived ? (
            <View style={styles.free}>
              {deliveryBaseFee ? (
                <Text variant="caption" color="textMuted" strike>
                  {formatPrice(deliveryBaseFee)}
                </Text>
              ) : null}
              <Text variant="captionMedium" color="success">
                FREE
              </Text>
            </View>
          ) : (
            formatPrice(breakdown.deliveryFee)
          )
        }
      />
      <Row label="GST" hint="Calculated on the discounted price" value={formatPrice(breakdown.tax)} />
      <Divider spacing={4} />
      <View style={styles.row}>
        <Text variant="bodySemibold">Total amount</Text>
        <Text variant="price">{formatPrice(breakdown.total)}</Text>
      </View>
      {breakdown.savings > 0 ? (
        <View style={[styles.savings, { backgroundColor: colors.successSoft, borderRadius: radius.sm }]}>
          <Icon name="sparkles" size={14} color="success" />
          <Text variant="captionMedium" color="success">
            You save {formatPrice(breakdown.savings)} on this order
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  label: {
    flex: 1,
  },
  free: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  savings: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
});
