import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { BackHandler, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SuccessBurst } from '@/components/checkout/SuccessBurst';
import { Button, Icon, Screen, Text } from '@/components/ui';
import { useTheme } from '@/context/ThemeContext';
import { useOrder } from '@/hooks/queries/orders';
import { openTab } from '@/navigation/tabs';
import { useCheckoutStore } from '@/store/checkoutStore';
import { formatPrice } from '@/utils/format';

export default function PaymentFailedScreen() {
  const params = useLocalSearchParams<{ orderId?: string; message?: string }>();
  const { data: order } = useOrder(params.orderId);
  const source = useCheckoutStore((state) => state.source);
  const { colors, radius, spacing } = useTheme();
  const insets = useSafeAreaInsets();

  const leave = () => {
    if (source === 'cart') {
      openTab('/cart');
    } else {
      router.dismissAll();
    }
  };

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      leave();
      return true;
    });
    return () => subscription.remove();
  });

  const retry = () => {
    if (params.orderId) router.replace(`/payment?orderId=${params.orderId}`);
    else router.back();
  };

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.xxl, paddingBottom: spacing.xl, paddingHorizontal: spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}>
        <SuccessBurst tone="danger" icon="close" />
        <Animated.View entering={FadeInDown.delay(200).duration(400)} style={styles.heading}>
          <Text variant="h1" align="center" accessibilityRole="header">
            Payment failed
          </Text>
          <Text variant="body" color="textSecondary" align="center">
            {params.message || 'Your payment could not be completed.'}
          </Text>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(350).duration(400)}
          style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.xl }]}>
          {order ? (
            <View style={styles.row}>
              <View style={styles.flex}>
                <Text variant="small" color="textSecondary">
                  Order #{order.orderNumber}
                </Text>
                <Text variant="price">{formatPrice(order.pricing.total)}</Text>
              </View>
              <View style={[styles.pill, { backgroundColor: colors.warningSoft, borderRadius: radius.pill }]}>
                <Text variant="small" color="warning">
                  Awaiting payment
                </Text>
              </View>
            </View>
          ) : null}
          <View style={styles.note}>
            <Icon name="time-outline" size={18} color="primary" />
            <Text variant="caption" color="textSecondary" style={styles.flex}>
              Your order is saved. Complete the payment within 24 hours to confirm it — you can also retry from My Orders.
            </Text>
          </View>
          <View style={styles.note}>
            <Icon name="shield-checkmark-outline" size={18} color="success" />
            <Text variant="caption" color="textSecondary" style={styles.flex}>
              If any money was debited, it will be refunded automatically within 5-7 business days.
            </Text>
          </View>
        </Animated.View>
      </ScrollView>

      <View style={[styles.actions, { paddingBottom: insets.bottom + spacing.md, paddingHorizontal: spacing.xl }]}>
        <Button title="Retry payment" variant="accent" icon="refresh" fullWidth onPress={retry} />
        {params.orderId ? (
          <Button title="View order" variant="outline" fullWidth onPress={() => router.replace(`/orders/${params.orderId}`)} />
        ) : null}
        <Button title={source === 'cart' ? 'Back to cart' : 'Continue shopping'} variant="ghost" fullWidth onPress={leave} />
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  note: {
    flexDirection: 'row',
    gap: 10,
  },
  actions: {
    gap: 8,
    paddingTop: 12,
  },
});
