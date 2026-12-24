import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Alert, StyleSheet, View } from 'react-native';

import { FormError } from '@/components/auth/AuthParts';
import {
  Button,
  EmptyState,
  ErrorState,
  FormScrollView,
  FormTextField,
  Icon,
  LoadingState,
  RemoteImage,
  Screen,
  SelectableCard,
  Text,
} from '@/components/ui';
import { CANCELLATION_REASONS } from '@/constants/commerce';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { useCancelOrder, useOrder } from '@/hooks/queries/orders';
import { useHeaderHeight } from '@/navigation/useHeaderHeight';
import { getErrorMessage } from '@/services/api/errors';
import type { Order } from '@/types';
import { formatPrice, pluralize } from '@/utils/format';
import { haptics } from '@/utils/haptics';
import { cancelOrderSchema, type CancelOrderFormValues } from '@/utils/validation';

function refundNote(order: Order): string {
  switch (order.payment.status) {
    case 'paid':
      return `A refund of ${formatPrice(order.pricing.total)} will be initiated to ${order.payment.label} right away. It usually reflects in 5-7 business days.`;
    case 'cod_pending':
      return 'This is a Cash on Delivery order, so you have not been charged anything.';
    default:
      return 'No payment has been taken for this order.';
  }
}

function CancelForm({ order }: { order: Order }) {
  const { colors, radius } = useTheme();
  const toast = useToast();
  const headerHeight = useHeaderHeight();
  const cancelOrder = useCancelOrder(order.id);
  const [formError, setFormError] = useState<string>();
  const { control, handleSubmit } = useForm<CancelOrderFormValues>({
    resolver: zodResolver(cancelOrderSchema),
    defaultValues: { reason: '', comment: '' },
    mode: 'onTouched',
  });
  const reason = useWatch({ control, name: 'reason' });

  const submit = handleSubmit((values) => {
    Alert.alert('Cancel this order?', 'This cannot be undone.', [
      { text: 'Keep order', style: 'cancel' },
      {
        text: 'Cancel order',
        style: 'destructive',
        onPress: () => {
          setFormError(undefined);
          cancelOrder.mutate(
            { reason: values.reason, comment: values.comment || undefined },
            {
              onSuccess: () => {
                haptics.success();
                toast.show({ message: `Order #${order.orderNumber} cancelled`, type: 'success' });
                router.back();
              },
              onError: (error) => setFormError(getErrorMessage(error)),
            }
          );
        },
      },
    ]);
  });

  return (
    <Screen>
      <FormScrollView
        headerOffset={headerHeight}
        contentContainerStyle={styles.content}
        footer={
          <Button
            title="Cancel order"
            variant="danger"
            fullWidth
            size="lg"
            loading={cancelOrder.isPending}
            onPress={() => submit()}
          />
        }>
        <View style={styles.summary}>
          <View style={styles.thumbs}>
            {order.items.slice(0, 3).map((item) => (
              <View key={item.id} style={[styles.thumb, { backgroundColor: colors.imageWell, borderRadius: radius.sm }]}>
                <RemoteImage uri={item.image} style={styles.thumbImage} recyclingKey={item.productId} />
              </View>
            ))}
          </View>
          <View style={styles.flex}>
            <Text variant="bodySemibold">Order #{order.orderNumber}</Text>
            <Text variant="caption" color="textSecondary">
              {pluralize(order.items.reduce((sum, item) => sum + item.quantity, 0), 'item')} ·{' '}
              {formatPrice(order.pricing.total)}
            </Text>
          </View>
        </View>

        {formError ? <FormError message={formError} /> : null}

        <Text variant="h3">Why are you cancelling?</Text>
        <Controller
          control={control}
          name="reason"
          render={({ field, fieldState }) => (
            <View style={styles.reasons} accessibilityRole="radiogroup">
              {CANCELLATION_REASONS.map((option) => (
                <SelectableCard key={option} selected={field.value === option} onPress={() => field.onChange(option)}>
                  <Text variant="bodyMedium">{option}</Text>
                </SelectableCard>
              ))}
              {fieldState.error ? (
                <Text variant="small" color="danger">
                  Please choose a reason
                </Text>
              ) : null}
            </View>
          )}
        />
        <FormTextField
          control={control}
          name="comment"
          label={reason === 'Other' ? 'Tell us more' : 'Comments (optional)'}
          placeholder="Anything we could have done better?"
          multiline
          maxLength={300}
          showCount
        />

        <View style={[styles.note, { backgroundColor: colors.infoSoft, borderRadius: radius.md }]}>
          <Icon name="information-circle" size={18} color="info" />
          <Text variant="caption" color="info" style={styles.flex}>
            {refundNote(order)}
          </Text>
        </View>
      </FormScrollView>
    </Screen>
  );
}

export default function CancelOrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const order = useOrder(id);

  if (order.isPending) return <LoadingState />;
  if (order.isError) {
    return (
      <Screen>
        <ErrorState error={order.error} onRetry={() => order.refetch()} />
      </Screen>
    );
  }
  if (!order.data.canCancel) {
    return (
      <Screen>
        <EmptyState
          icon="close-circle-outline"
          title="This order can't be cancelled"
          message={
            order.data.status === 'cancelled'
              ? 'It has already been cancelled.'
              : 'It has already shipped. You can return it after delivery instead.'
          }
          actionLabel="Back to order"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }
  return <CancelForm order={order.data} />;
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    gap: 14,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  thumbs: {
    flexDirection: 'row',
    gap: 6,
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
  reasons: {
    gap: 8,
  },
  note: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
  },
});
