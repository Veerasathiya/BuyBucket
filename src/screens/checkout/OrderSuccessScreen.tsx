import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { BackHandler, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SuccessBurst } from '@/components/checkout/SuccessBurst';
import { Button, Icon, RemoteImage, Screen, Skeleton, Text } from '@/components/ui';
import { getDeliveryMethod } from '@/constants/commerce';
import { useTheme } from '@/context/ThemeContext';
import { useOrder } from '@/hooks/queries/orders';
import { openTab } from '@/navigation/tabs';
import { useAuthStore } from '@/store/authStore';
import type { IconName } from '@/types';
import { formatDate, formatPrice, maskEmail } from '@/utils/format';

function InfoRow({ icon, title, value }: { icon: IconName; title: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Icon name={icon} size={18} color="primary" />
      <View style={styles.flex}>
        <Text variant="small" color="textSecondary">
          {title}
        </Text>
        <Text variant="bodyMedium">{value}</Text>
      </View>
    </View>
  );
}

const goHome = () => openTab('/');

export default function OrderSuccessScreen() {
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  const { data: order, isPending } = useOrder(orderId);
  const user = useAuthStore((state) => state.user);
  const { colors, radius, spacing } = useTheme();
  const insets = useSafeAreaInsets();

  // Android back leaves the confirmation for the home screen instead of returning to payment.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      goHome();
      return true;
    });
    return () => subscription.remove();
  }, []);

  const isCod = order?.payment.method === 'cod';
  const firstName = user?.name.split(' ')[0] ?? 'there';

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.xxl, paddingBottom: spacing.xl, paddingHorizontal: spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}>
        <SuccessBurst />
        <Animated.View entering={FadeInDown.delay(250).duration(400)} style={styles.heading}>
          <Text variant="h1" align="center" accessibilityRole="header">
            {isCod ? 'Order placed!' : 'Payment successful!'}
          </Text>
          <Text variant="body" color="textSecondary" align="center">
            Thank you, {firstName}. {order ? `Your order #${order.orderNumber} is confirmed.` : 'Your order is confirmed.'}
          </Text>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(400).duration(400)}
          style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.xl }]}>
          {isPending || !order ? (
            <>
              <Skeleton height={40} />
              <Skeleton height={40} />
              <Skeleton height={40} />
            </>
          ) : (
            <>
              <InfoRow
                icon="cube-outline"
                title={getDeliveryMethod(order.deliveryMethod).title}
                value={`Arriving by ${formatDate(order.expectedDelivery, 'short')}`}
              />
              <InfoRow
                icon="location-outline"
                title={`Delivering to ${order.address.fullName}`}
                value={`${order.address.line1}, ${order.address.city} ${order.address.pincode}`}
              />
              <InfoRow
                icon={isCod ? 'cash-outline' : 'card-outline'}
                title={isCod ? 'Pay on delivery' : `Paid via ${order.payment.label}`}
                value={formatPrice(order.pricing.total)}
              />
              <View style={styles.thumbs}>
                {order.items.slice(0, 5).map((item) => (
                  <View key={item.id} style={[styles.thumb, { backgroundColor: colors.imageWell, borderRadius: radius.sm }]}>
                    <RemoteImage uri={item.image} style={styles.thumbImage} recyclingKey={item.productId} />
                  </View>
                ))}
                {order.items.length > 5 ? (
                  <Text variant="captionMedium" color="textSecondary">
                    +{order.items.length - 5}
                  </Text>
                ) : null}
              </View>
            </>
          )}
        </Animated.View>

        {user ? (
          <Text variant="small" color="textMuted" align="center">
            A confirmation has been sent to {maskEmail(user.email)}.
          </Text>
        ) : null}
      </ScrollView>

      <View style={[styles.actions, { paddingBottom: insets.bottom + spacing.md, paddingHorizontal: spacing.xl }]}>
        <Button
          title={order ? 'Track order' : 'View my orders'}
          icon="navigate-outline"
          fullWidth
          onPress={() => (order ? router.replace(`/orders/${order.id}`) : router.replace('/orders'))}
        />
        <Button title="Continue shopping" variant="outline" fullWidth onPress={goHome} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    alignItems: 'center',
    gap: 20,
  },
  heading: {
    gap: 8,
    maxWidth: 420,
  },
  card: {
    alignSelf: 'stretch',
    borderWidth: StyleSheet.hairlineWidth,
    padding: 18,
    gap: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  thumbs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  thumb: {
    width: 48,
    height: 48,
    padding: 4,
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  actions: {
    gap: 10,
    paddingTop: 12,
  },
});
