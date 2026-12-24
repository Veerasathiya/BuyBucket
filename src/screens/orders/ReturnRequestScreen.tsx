import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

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
import { RETURN_REASONS } from '@/constants/commerce';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { useOrder, useReturnOrder } from '@/hooks/queries/orders';
import { useCoarseNow } from '@/hooks/useNow';
import { useHeaderHeight } from '@/navigation/useHeaderHeight';
import { getErrorMessage } from '@/services/api/errors';
import type { Order, OrderItem } from '@/types';
import { formatAddressInline } from '@/utils/address';
import { formatDate, formatPrice } from '@/utils/format';
import { haptics } from '@/utils/haptics';
import { estimateRefund } from '@/utils/orders';
import { describeVariants } from '@/utils/product';
import { returnRequestSchema, type ReturnRequestFormValues } from '@/utils/validation';

const DAY = 24 * 60 * 60 * 1000;

function returnDeadline(order: Order, item: OrderItem): number | null {
  if (!order.deliveredAt || item.returnDays <= 0) return null;
  return Date.parse(order.deliveredAt) + item.returnDays * DAY;
}

function ReturnForm({ order }: { order: Order }) {
  const { colors, radius } = useTheme();
  const toast = useToast();
  const now = useCoarseNow();
  const headerHeight = useHeaderHeight();
  const requestReturn = useReturnOrder(order.id);
  const [formError, setFormError] = useState<string>();

  const eligible = order.items.filter((item) => {
    const deadline = returnDeadline(order, item);
    return deadline !== null && now <= deadline;
  });
  const { control, handleSubmit } = useForm<ReturnRequestFormValues>({
    resolver: zodResolver(returnRequestSchema),
    defaultValues: {
      itemIds: eligible.length === 1 ? [eligible[0].id] : [],
      reason: '',
      comment: '',
      refundMethod: 'original',
    },
    mode: 'onTouched',
  });
  const selectedIds = useWatch({ control, name: 'itemIds' });
  const reason = useWatch({ control, name: 'reason' });
  const refund = estimateRefund(order, selectedIds);
  const isCod = order.payment.method === 'cod';

  const submit = handleSubmit((values) => {
    setFormError(undefined);
    requestReturn.mutate(
      { itemIds: values.itemIds, reason: values.reason, comment: values.comment || undefined, refundMethod: values.refundMethod },
      {
        onSuccess: () => {
          haptics.success();
          toast.show({ message: 'Return requested. Pickup will be scheduled within 2 days.', type: 'success', durationMs: 4500 });
          router.back();
        },
        onError: (error) => setFormError(getErrorMessage(error)),
      }
    );
  });

  return (
    <Screen>
      <FormScrollView
        headerOffset={headerHeight}
        contentContainerStyle={styles.content}
        footer={
          <View style={styles.footer}>
            <View style={styles.flex}>
              <Text variant="small" color="textSecondary">
                Estimated refund
              </Text>
              <Text variant="price">{formatPrice(refund)}</Text>
            </View>
            <Button title="Request return" onPress={() => submit()} loading={requestReturn.isPending} style={styles.submit} />
          </View>
        }>
        {formError ? <FormError message={formError} /> : null}

        <Text variant="h3">Which items are you returning?</Text>
        <Controller
          control={control}
          name="itemIds"
          render={({ field, fieldState }) => (
            <View style={styles.list}>
              {order.items.map((item) => {
                const deadline = returnDeadline(order, item);
                const returnable = deadline !== null && now <= deadline;
                const checked = field.value.includes(item.id);
                const variants = describeVariants(item.variants);
                return (
                  <SelectableCard
                    key={item.id}
                    indicator="checkbox"
                    selected={checked}
                    disabled={!returnable}
                    onPress={() =>
                      field.onChange(checked ? field.value.filter((id) => id !== item.id) : [...field.value, item.id])
                    }
                    accessibilityLabel={`${item.title}${returnable ? '' : ', not returnable'}`}>
                    <View style={styles.item}>
                      <View style={[styles.thumb, { backgroundColor: colors.imageWell, borderRadius: radius.sm }]}>
                        <RemoteImage uri={item.image} style={styles.thumbImage} recyclingKey={item.productId} />
                      </View>
                      <View style={styles.flex}>
                        <Text variant="bodyMedium" numberOfLines={2}>
                          {item.title}
                        </Text>
                        <Text variant="small" color="textSecondary">
                          {variants ? `${variants} · ` : ''}Qty {item.quantity} · {formatPrice(item.price * item.quantity)}
                        </Text>
                        <Text variant="small" color={returnable ? 'success' : 'textMuted'}>
                          {item.returnDays <= 0
                            ? 'Not returnable'
                            : returnable && deadline
                              ? `Returnable till ${formatDate(deadline, 'medium')}`
                              : 'Return window closed'}
                        </Text>
                      </View>
                    </View>
                  </SelectableCard>
                );
              })}
              {fieldState.error ? (
                <Text variant="small" color="danger">
                  {fieldState.error.message}
                </Text>
              ) : null}
            </View>
          )}
        />

        <Text variant="h3" style={styles.heading}>
          What went wrong?
        </Text>
        <Controller
          control={control}
          name="reason"
          render={({ field, fieldState }) => (
            <View style={styles.list}>
              {RETURN_REASONS.map((option) => (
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
          label={reason === 'Other' ? 'Describe the issue' : 'Additional details (optional)'}
          placeholder="Help us understand what happened"
          multiline
          maxLength={500}
          showCount
        />

        <Text variant="h3" style={styles.heading}>
          Refund to
        </Text>
        <Controller
          control={control}
          name="refundMethod"
          render={({ field }) => (
            <View style={styles.list}>
              <SelectableCard selected={field.value === 'original'} onPress={() => field.onChange('original')}>
                <Text variant="bodySemibold">{isCod ? 'Bank account' : order.payment.label}</Text>
                <Text variant="small" color="textSecondary">
                  {isCod ? 'Credited to your linked bank account / UPI' : 'Original payment method'} · 5-7 business days
                  after pickup
                </Text>
              </SelectableCard>
              <SelectableCard selected={field.value === 'wallet'} onPress={() => field.onChange('wallet')}>
                <Text variant="bodySemibold">BuyBucket Wallet</Text>
                <Text variant="small" color="textSecondary">
                  Instant credit after pickup · use it on your next order
                </Text>
              </SelectableCard>
            </View>
          )}
        />

        <View style={[styles.note, { backgroundColor: colors.surfaceMuted, borderRadius: radius.md }]}>
          <Icon name="cube-outline" size={18} color="primary" />
          <Text variant="caption" color="textSecondary" style={styles.flex}>
            Pickup from {formatAddressInline(order.address)} within 2 days. Keep the item with its tags and original
            packaging.
          </Text>
        </View>
      </FormScrollView>
    </Screen>
  );
}

export default function ReturnRequestScreen() {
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
  if (!order.data.canReturn) {
    return (
      <Screen>
        <EmptyState
          icon="return-up-back-outline"
          title="Return not available"
          message={
            order.data.returnRequest
              ? 'A return has already been requested for this order.'
              : 'Items can be returned only after delivery and within their return window.'
          }
          actionLabel="Back to order"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }
  return <ReturnForm order={order.data} />;
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    gap: 14,
  },
  heading: {
    marginTop: 6,
  },
  list: {
    gap: 8,
  },
  item: {
    flexDirection: 'row',
    gap: 12,
  },
  thumb: {
    width: 56,
    height: 56,
    padding: 4,
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  note: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  submit: {
    minWidth: 160,
  },
});
