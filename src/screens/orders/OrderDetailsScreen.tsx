import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { PriceSummary } from '@/components/cart/PriceSummary';
import { AddressCard } from '@/components/checkout/AddressCard';
import { OrderItemRow, type OrderItemAction } from '@/components/orders/OrderItemRow';
import { OrderStatusBadge } from '@/components/orders/OrderStatusBadge';
import { TrackingTimeline } from '@/components/orders/TrackingTimeline';
import {
  Badge,
  Button,
  Card,
  Divider,
  EmptyState,
  ErrorState,
  Icon,
  ListItem,
  Screen,
  Section,
  Skeleton,
  Text,
} from '@/components/ui';
import { getDeliveryMethod } from '@/constants/commerce';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { useOrder } from '@/hooks/queries/orders';
import { useRefresh } from '@/hooks/useRefresh';
import { getErrorMessage, toApiError } from '@/services/api/errors';
import type { Order, OrderItem } from '@/types';
import { formatDate, formatDateTime } from '@/utils/format';
import { shareInvoice } from '@/utils/invoice';
import { canDownloadInvoice, isAwaitingPayment, orderHeadline, PAYMENT_STATUS_META, refundSummary } from '@/utils/orders';

function itemActions(order: Order, item: OrderItem): OrderItemAction[] {
  const buyAgain: OrderItemAction = {
    label: 'Buy again',
    icon: 'refresh',
    onPress: () => router.push(`/product/${item.productId}`),
  };
  if (order.status === 'delivered' || order.status === 'returned' || order.status === 'return_requested') {
    return [
      { label: 'Write a review', icon: 'star-outline', onPress: () => router.push(`/write-review?productId=${item.productId}`) },
      buyAgain,
    ];
  }
  if (order.status === 'cancelled') return [buyAgain];
  return [];
}

function OrderDetails({ order }: { order: Order }) {
  const { spacing } = useTheme();
  const toast = useToast();
  const [downloading, setDownloading] = useState(false);
  const paymentMeta = PAYMENT_STATUS_META[order.payment.status];
  const refund = refundSummary(order);
  const trackable = !isAwaitingPayment(order) && order.timeline.some((event) => event.status === 'confirmed');
  const method = getDeliveryMethod(order.deliveryMethod);

  const downloadInvoice = async () => {
    setDownloading(true);
    try {
      await shareInvoice(order);
    } catch (error) {
      toast.show({ message: getErrorMessage(error), type: 'error' });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <Card>
        <View style={styles.statusRow}>
          <OrderStatusBadge status={order.status} />
          <Text variant="small" color="textMuted">
            #{order.orderNumber}
          </Text>
        </View>
        <Text variant="h3" style={styles.headline}>
          {orderHeadline(order)}
        </Text>
        <Text variant="caption" color="textSecondary">
          Placed on {formatDateTime(order.placedAt)} · {method.title}
        </Text>
        {order.cancellation ? (
          <Text variant="caption" color="textSecondary" style={styles.note}>
            Reason: {order.cancellation.reason}
          </Text>
        ) : null}
        {refund ? (
          <View style={styles.inline}>
            <Icon name="wallet-outline" size={15} color="success" />
            <Text variant="captionMedium" color="success">
              {refund}
            </Text>
          </View>
        ) : null}
        {isAwaitingPayment(order) ? (
          <Button
            title="Complete payment"
            variant="accent"
            icon="card-outline"
            onPress={() => router.push(`/payment?orderId=${order.id}`)}
            style={styles.cta}
          />
        ) : null}
      </Card>

      <Section
        title="Order status"
        actionLabel={trackable ? 'Track' : undefined}
        onAction={() => router.push(`/orders/${order.id}/track`)}>
        <TrackingTimeline events={order.timeline} compact />
      </Section>

      <Section title={`Items (${order.items.length})`}>
        {order.items.map((item, index) => (
          <View key={item.id} style={styles.itemBlock}>
            {index > 0 ? <Divider spacing={spacing.md} /> : null}
            <OrderItemRow item={item} actions={itemActions(order, item)} />
          </View>
        ))}
      </Section>

      <Section title="Delivery address">
        <AddressCard address={order.address} bare />
      </Section>

      <Section title="Payment">
        <View style={styles.paymentRow}>
          <Icon name={order.payment.method === 'cod' ? 'cash-outline' : 'card-outline'} size={20} color="primary" />
          <Text variant="bodyMedium" style={styles.flex}>
            {order.payment.label}
          </Text>
          <Badge label={paymentMeta.label} tone={paymentMeta.tone} size="md" />
        </View>
        {order.payment.transactionId ? (
          <Text variant="small" color="textMuted">
            Transaction ID: {order.payment.transactionId}
          </Text>
        ) : null}
        {order.payment.paidAt ? (
          <Text variant="small" color="textMuted">
            Paid on {formatDateTime(order.payment.paidAt)}
          </Text>
        ) : null}
      </Section>

      <PriceSummary
        breakdown={order.pricing}
        title="Order summary"
        deliveryLabel={`Delivery (${method.title})`}
        deliveryBaseFee={method.fee}
      />

      <View style={styles.actions}>
        {order.canReturn ? (
          <>
            <Button
              title="Return items"
              variant="outline"
              icon="return-up-back-outline"
              fullWidth
              onPress={() => router.push(`/orders/${order.id}/return`)}
            />
            {order.returnWindowEndsAt ? (
              <Text variant="small" color="textMuted" align="center">
                Return window closes on {formatDate(order.returnWindowEndsAt, 'medium')}
              </Text>
            ) : null}
          </>
        ) : null}
        {canDownloadInvoice(order) ? (
          <Button
            title="Download invoice"
            variant="outline"
            icon="download-outline"
            fullWidth
            loading={downloading}
            onPress={() => downloadInvoice()}
          />
        ) : null}
        {order.canCancel ? (
          <Button
            title="Cancel order"
            variant="ghost"
            icon="close-circle-outline"
            fullWidth
            onPress={() => router.push(`/orders/${order.id}/cancel`)}
          />
        ) : null}
      </View>

      <Card padding={0}>
        <ListItem
          icon="help-buoy-outline"
          title="Need help with this order?"
          subtitle="Call, email or raise a request"
          onPress={() => router.push(`/help?orderNumber=${order.orderNumber}`)}
        />
      </Card>
    </>
  );
}

export default function OrderDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const order = useOrder(id);
  const { spacing, colors } = useTheme();
  const { refreshing, onRefresh } = useRefresh(() => order.refetch());

  if (order.isError) {
    const notFound = toApiError(order.error).status === 404;
    return (
      <Screen>
        {notFound ? (
          <EmptyState
            icon="receipt-outline"
            title="Order not found"
            message="This order doesn't exist or belongs to another account."
            actionLabel="My orders"
            onAction={() => router.replace('/orders')}
          />
        ) : (
          <ErrorState error={order.error} onRetry={() => order.refetch()} />
        )}
      </Screen>
    );
  }

  return (
    <Screen background="backgroundAlt">
      <Stack.Screen options={{ title: order.data ? `Order #${order.data.orderNumber}` : 'Order details' }} />
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}>
        {order.data ? (
          <OrderDetails order={order.data} />
        ) : (
          <>
            <Skeleton height={150} radius={16} />
            <Skeleton height={220} radius={16} />
            <Skeleton height={180} radius={16} />
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headline: {
    marginTop: 12,
    marginBottom: 4,
  },
  note: {
    marginTop: 6,
  },
  inline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  cta: {
    marginTop: 14,
  },
  itemBlock: {
    gap: 0,
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  actions: {
    gap: 10,
  },
});
