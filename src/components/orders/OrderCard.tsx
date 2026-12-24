import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { RemoteImage } from '@/components/ui/RemoteImage';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/context/ThemeContext';
import type { Order } from '@/types';
import { formatDate, formatPrice } from '@/utils/format';
import { isAwaitingPayment, isInTransit, orderHeadline } from '@/utils/orders';

import { OrderStatusBadge } from './OrderStatusBadge';

const MAX_THUMBS = 3;

/** Order summary used in the order history list. */
export function OrderCard({ order }: { order: Order }) {
  const { colors, radius } = useTheme();
  const [first] = order.items;
  const extraItems = order.items.length - 1;
  const extraThumbs = order.items.length - MAX_THUMBS;
  const open = () => router.push(`/orders/${order.id}`);

  return (
    <Card onPress={open} accessibilityLabel={`Order ${order.orderNumber}, ${orderHeadline(order)}, total ${formatPrice(order.pricing.total)}`}>
      <View style={styles.header}>
        <OrderStatusBadge status={order.status} />
        <Text variant="bodySemibold">{formatPrice(order.pricing.total)}</Text>
      </View>
      <Text variant="captionMedium" color={order.status === 'payment_failed' ? 'danger' : 'text'} style={styles.headline}>
        {orderHeadline(order)}
      </Text>

      <View style={styles.items}>
        <View style={styles.thumbs}>
          {order.items.slice(0, MAX_THUMBS).map((item) => (
            <View key={item.id} style={[styles.thumb, { backgroundColor: colors.imageWell, borderRadius: radius.sm }]}>
              <RemoteImage uri={item.image} style={styles.thumbImage} recyclingKey={item.productId} />
            </View>
          ))}
          {extraThumbs > 0 ? (
            <View style={[styles.thumb, styles.more, { backgroundColor: colors.surfaceMuted, borderRadius: radius.sm }]}>
              <Text variant="captionMedium" color="textSecondary">
                +{extraThumbs}
              </Text>
            </View>
          ) : null}
        </View>
        <View style={styles.itemText}>
          <Text variant="caption" numberOfLines={2}>
            {first?.title}
            {extraItems > 0 ? (
              <Text variant="caption" color="textSecondary">
                {` and ${extraItems} more`}
              </Text>
            ) : null}
          </Text>
          <Text variant="small" color="textMuted">
            #{order.orderNumber} · {formatDate(order.placedAt, 'medium')}
          </Text>
        </View>
      </View>

      {isAwaitingPayment(order) ? (
        <Button
          title="Retry payment"
          variant="accent"
          size="sm"
          icon="card-outline"
          onPress={() => router.push(`/payment?orderId=${order.id}`)}
          style={styles.cta}
        />
      ) : isInTransit(order) ? (
        <Button
          title="Track order"
          variant="outline"
          size="sm"
          icon="navigate-outline"
          onPress={() => router.push(`/orders/${order.id}/track`)}
          style={styles.cta}
        />
      ) : order.status === 'delivered' && first ? (
        <Button
          title="Rate & review"
          variant="outline"
          size="sm"
          icon="star-outline"
          onPress={() => router.push(`/write-review?productId=${first.productId}`)}
          style={styles.cta}
        />
      ) : null}
    </Card>
  );
}

export function OrderCardSkeleton() {
  return (
    <Card>
      <View style={styles.header}>
        <Skeleton width={110} height={24} radius={12} />
        <Skeleton width={70} height={18} />
      </View>
      <Skeleton width="60%" height={14} style={styles.headline} />
      <View style={styles.items}>
        <View style={styles.thumbs}>
          <Skeleton width={52} height={52} />
          <Skeleton width={52} height={52} />
        </View>
        <View style={styles.itemText}>
          <Skeleton width="90%" height={14} />
          <Skeleton width="50%" height={12} />
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headline: {
    marginTop: 8,
  },
  items: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
  },
  thumbs: {
    flexDirection: 'row',
    gap: 6,
  },
  thumb: {
    width: 52,
    height: 52,
    padding: 4,
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  more: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: {
    flex: 1,
    gap: 4,
  },
  cta: {
    marginTop: 14,
    alignSelf: 'flex-start',
  },
});
