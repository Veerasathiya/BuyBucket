import { useState } from 'react';
import { FlatList, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { OrderCard, OrderCardSkeleton } from '@/components/orders/OrderCard';
import { Chip, EmptyState, ErrorState, Screen } from '@/components/ui';
import { useTheme } from '@/context/ThemeContext';
import { useOrders } from '@/hooks/queries/orders';
import { useRefresh } from '@/hooks/useRefresh';
import { openTab } from '@/navigation/tabs';
import type { OrderFilter } from '@/types';
import { ORDER_FILTERS } from '@/utils/orders';

const EMPTY_COPY: Record<OrderFilter, { title: string; message: string }> = {
  all: { title: 'No orders yet', message: 'When you place an order, you can track it here.' },
  active: { title: 'No active orders', message: 'Orders on their way to you will show up here.' },
  delivered: { title: 'No delivered orders', message: 'Delivered orders and invoices will show up here.' },
  cancelled: { title: 'No cancelled orders', message: 'Nice — nothing has been cancelled.' },
  returns: { title: 'No returns', message: 'Items you return will show up here with their refund status.' },
};

export default function OrdersScreen() {
  const { spacing } = useTheme();
  const [filter, setFilter] = useState<OrderFilter>('all');
  const orders = useOrders(filter);
  const { refreshing, onRefresh } = useRefresh(() => orders.refetch());

  return (
    <Screen background="backgroundAlt">
      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.filters, { paddingHorizontal: spacing.lg }]}>
          {ORDER_FILTERS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={filter === option.value}
              onPress={() => setFilter(option.value)}
            />
          ))}
        </ScrollView>
      </View>

      {orders.isPending ? (
        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          {[0, 1, 2].map((key) => (
            <OrderCardSkeleton key={key} />
          ))}
        </View>
      ) : orders.isError ? (
        <ErrorState error={orders.error} onRetry={() => orders.refetch()} />
      ) : (
        <FlatList
          data={orders.data}
          keyExtractor={(order) => order.id}
          renderItem={({ item }) => <OrderCard order={item} />}
          contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.xs, gap: spacing.md, flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <EmptyState
              icon="receipt-outline"
              title={EMPTY_COPY[filter].title}
              message={EMPTY_COPY[filter].message}
              actionLabel={filter === 'all' ? 'Start shopping' : undefined}
              onAction={filter === 'all' ? () => openTab('/') : undefined}
            />
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: {
    gap: 8,
    paddingVertical: 12,
  },
});
