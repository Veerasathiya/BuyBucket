import { router, useLocalSearchParams } from 'expo-router';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { TrackingTimeline } from '@/components/orders/TrackingTimeline';
import { Card, EmptyState, ErrorState, Icon, LoadingState, Screen, Section, Text } from '@/components/ui';
import { getDeliveryMethod } from '@/constants/commerce';
import { useTheme } from '@/context/ThemeContext';
import { useOrder } from '@/hooks/queries/orders';
import { useRefresh } from '@/hooks/useRefresh';
import { brandColors } from '@/theme';
import type { IconName, OrderStatus } from '@/types';
import { formatAddressInline } from '@/utils/address';
import { pluralize } from '@/utils/format';
import { isAwaitingPayment, orderHeadline } from '@/utils/orders';

const STAGES: { status: OrderStatus; label: string; icon: IconName }[] = [
  { status: 'confirmed', label: 'Confirmed', icon: 'checkmark' },
  { status: 'packed', label: 'Packed', icon: 'cube-outline' },
  { status: 'shipped', label: 'Shipped', icon: 'airplane-outline' },
  { status: 'out_for_delivery', label: 'Out', icon: 'bicycle-outline' },
  { status: 'delivered', label: 'Delivered', icon: 'home-outline' },
];

/** Horizontal summary of the delivery journey. */
function StageBar({ reached }: { reached: number }) {
  const { colors } = useTheme();
  return (
    <View style={styles.stages}>
      {STAGES.map((stage, index) => {
        const done = index <= reached;
        return (
          <View key={stage.status} style={styles.stage}>
            <View style={styles.stageTrack}>
              <View style={[styles.connector, { backgroundColor: index === 0 ? 'transparent' : done ? colors.success : colors.border }]} />
              <View style={[styles.stageDot, { backgroundColor: done ? colors.success : colors.surfaceMuted }]}>
                <Icon name={stage.icon} size={15} color={done ? 'onStatus' : 'textMuted'} />
              </View>
              <View
                style={[
                  styles.connector,
                  { backgroundColor: index === STAGES.length - 1 ? 'transparent' : index < reached ? colors.success : colors.border },
                ]}
              />
            </View>
            <Text
              variant="tiny"
              color={done ? 'text' : 'textMuted'}
              align="center"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}>
              {stage.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export default function TrackOrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const order = useOrder(id);
  const { colors, spacing, radius } = useTheme();
  const { refreshing, onRefresh } = useRefresh(() => order.refetch());

  if (order.isPending) return <LoadingState label="Fetching the latest status…" />;
  if (order.isError) {
    return (
      <Screen>
        <ErrorState error={order.error} onRetry={() => order.refetch()} />
      </Screen>
    );
  }

  const data = order.data;
  if (isAwaitingPayment(data)) {
    return (
      <Screen>
        <EmptyState
          icon="time-outline"
          title="Tracking starts after payment"
          message="Complete the payment to confirm this order and start tracking it."
          actionLabel="Complete payment"
          onAction={() => router.push(`/payment?orderId=${data.id}`)}
        />
      </Screen>
    );
  }

  const itemCount = data.items.reduce((sum, item) => sum + item.quantity, 0);
  const reached = STAGES.reduce(
    (last, stage, index) => (data.timeline.some((event) => event.status === stage.status && event.timestamp) ? index : last),
    -1
  );

  return (
    <Screen background="backgroundAlt">
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}>
        <View style={[styles.hero, { backgroundColor: brandColors.violet, borderRadius: radius.xl }]}>
          <Text variant="small" style={styles.heroMuted}>
            ORDER #{data.orderNumber}
          </Text>
          <Text variant="h2" style={styles.heroText}>
            {orderHeadline(data)}
          </Text>
          <Text variant="caption" style={styles.heroMuted}>
            {getDeliveryMethod(data.deliveryMethod).title} · {pluralize(itemCount, 'item')}
          </Text>
          {data.status !== 'cancelled' ? (
            <View style={[styles.stageCard, { backgroundColor: colors.surface, borderRadius: radius.lg }]}>
              <StageBar reached={reached} />
            </View>
          ) : null}
        </View>

        {data.shipment ? (
          <Card>
            <View style={styles.shipment}>
              <View style={[styles.truck, { backgroundColor: colors.primarySoft }]}>
                <Icon name="car-outline" size={22} color="primary" />
              </View>
              <View style={styles.flex}>
                <Text variant="bodySemibold">{data.shipment.courier}</Text>
                <Text variant="small" color="textSecondary" selectable>
                  Tracking ID (AWB): {data.shipment.trackingNumber}
                </Text>
              </View>
            </View>
          </Card>
        ) : null}

        <Section title="Shipment updates" subtitle="Pull down to refresh">
          <TrackingTimeline events={data.timeline} />
        </Section>

        <Section title="Delivering to">
          <View style={[styles.shipment, styles.addressRow]}>
            <Icon name="location" size={20} color="primary" />
            <View style={styles.flex}>
              <Text variant="bodySemibold">{data.address.fullName}</Text>
              <Text variant="caption" color="textSecondary">
                {formatAddressInline(data.address)}
              </Text>
            </View>
          </View>
        </Section>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  hero: {
    padding: 18,
    gap: 6,
  },
  heroText: {
    color: '#FFFFFF',
  },
  heroMuted: {
    color: 'rgba(255,255,255,0.8)',
  },
  stageCard: {
    marginTop: 12,
    paddingVertical: 14,
    paddingHorizontal: 6,
  },
  stages: {
    flexDirection: 'row',
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  stageTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  connector: {
    flex: 1,
    height: 3,
  },
  stageDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shipment: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  addressRow: {
    alignItems: 'flex-start',
  },
  truck: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
