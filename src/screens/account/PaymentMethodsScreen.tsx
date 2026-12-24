import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { CardBrandMark } from '@/components/checkout/CardBrandMark';
import { CardFields } from '@/components/checkout/CardFields';
import {
  Badge,
  BottomSheet,
  Button,
  Card,
  EmptyState,
  ErrorState,
  FormTextField,
  Icon,
  Screen,
  Section,
  Skeleton,
  Text,
} from '@/components/ui';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import {
  useAddCard,
  useAddUpi,
  useMakeDefaultPaymentMethod,
  usePaymentMethods,
  useRemovePaymentMethod,
  useValidateUpi,
} from '@/hooks/queries/account';
import { useRefresh } from '@/hooks/useRefresh';
import { getErrorMessage } from '@/services/api/errors';
import { useAuthStore } from '@/store/authStore';
import type { SavedCard, SavedPaymentMethod, SavedUpi } from '@/types';
import { CARD_BRAND_LABEL, isExpiryInFuture } from '@/utils/card';
import { applyServerErrors } from '@/utils/forms';
import { saveCardSchema, upiSchema, type SaveCardFormValues, type UpiFormValues } from '@/utils/validation';

/** e.g. "Visa ending 4242" or "UPI ID aarav@okaxis". */
const methodName = (method: SavedPaymentMethod) =>
  method.type === 'card' ? `${CARD_BRAND_LABEL[method.brand]} ending ${method.last4}` : `UPI ID ${method.vpa}`;

const expiryText = (card: SavedCard) =>
  `${String(card.expiryMonth).padStart(2, '0')}/${String(card.expiryYear % 100).padStart(2, '0')}`;

function MethodActions({
  method,
  onMakeDefault,
  onRemove,
}: {
  method: SavedPaymentMethod;
  onMakeDefault: () => void;
  onRemove: () => void;
}) {
  return (
    <View style={styles.actions}>
      {!method.isDefault ? (
        <Pressable
          onPress={onMakeDefault}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Make ${methodName(method)} the default`}
          style={styles.action}>
          <Icon name="star-outline" size={15} color="primary" />
          <Text variant="captionMedium" color="primary">
            Make default
          </Text>
        </Pressable>
      ) : null}
      <Pressable
        onPress={onRemove}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`Remove ${methodName(method)}`}
        style={styles.action}>
        <Icon name="trash-outline" size={15} color="danger" />
        <Text variant="captionMedium" color="danger">
          Remove
        </Text>
      </Pressable>
    </View>
  );
}

function AddCardSheet({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const user = useAuthStore((state) => state.user);
  const addCard = useAddCard();
  const { control, handleSubmit, setError, formState } = useForm<SaveCardFormValues>({
    resolver: zodResolver(saveCardSchema),
    defaultValues: { number: '', expiry: '', holderName: user?.name ?? '' },
    mode: 'onTouched',
  });
  const [formError, setFormError] = useState<string>();

  const onSubmit = handleSubmit(async (values) => {
    try {
      await addCard.mutateAsync(values);
      toast.show({ message: 'Card saved', type: 'success' });
      onClose();
    } catch (error) {
      setFormError(applyServerErrors(error, setError, ['number', 'expiry', 'holderName']));
    }
  });

  return (
    <BottomSheet
      visible
      onClose={onClose}
      title="Add a card"
      footer={<Button title="Save card" onPress={() => onSubmit()} loading={formState.isSubmitting} style={styles.flex} />}>
      <View style={styles.sheetContent}>
        {formError ? (
          <Text variant="small" color="danger">
            {formError}
          </Text>
        ) : null}
        <CardFields control={control} />
        <View style={styles.inline}>
          <Icon name="lock-closed" size={14} color="textMuted" />
          <Text variant="small" color="textMuted" style={styles.flex}>
            Your card is tokenized by our payment partner. We only keep the last 4 digits.
          </Text>
        </View>
      </View>
    </BottomSheet>
  );
}

function AddUpiSheet({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const addUpi = useAddUpi();
  const validateUpi = useValidateUpi();
  const { control, handleSubmit, setError } = useForm<UpiFormValues>({
    resolver: zodResolver(upiSchema),
    defaultValues: { vpa: '' },
    mode: 'onTouched',
  });
  const [busy, setBusy] = useState(false);

  const onSubmit = handleSubmit(async ({ vpa }) => {
    setBusy(true);
    try {
      const result = await validateUpi.mutateAsync(vpa);
      if (!result.valid) {
        setError('vpa', { message: 'We could not verify this UPI ID' });
        return;
      }
      await addUpi.mutateAsync(result.vpa);
      toast.show({ message: `${result.vpa} saved${result.accountName ? ` (${result.accountName})` : ''}`, type: 'success' });
      onClose();
    } catch (error) {
      setError('vpa', { message: getErrorMessage(error) });
    } finally {
      setBusy(false);
    }
  });

  return (
    <BottomSheet
      visible
      onClose={onClose}
      title="Add a UPI ID"
      footer={<Button title="Verify & save" onPress={() => onSubmit()} loading={busy} style={styles.flex} />}>
      <View style={styles.sheetContent}>
        <FormTextField
          control={control}
          name="vpa"
          label="UPI ID"
          placeholder="yourname@okhdfcbank"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          transform={(text) => text.trim()}
        />
        <Text variant="small" color="textMuted">
          We&apos;ll check the UPI ID with your bank before saving it.
        </Text>
      </View>
    </BottomSheet>
  );
}

export default function PaymentMethodsScreen() {
  const { spacing, colors } = useTheme();
  const toast = useToast();
  const methods = usePaymentMethods();
  const removeMethod = useRemovePaymentMethod();
  const makeDefault = useMakeDefaultPaymentMethod();
  const [sheet, setSheet] = useState<'card' | 'upi' | null>(null);
  const { refreshing, onRefresh } = useRefresh(() => methods.refetch());

  const cards = (methods.data ?? []).filter((method): method is SavedCard => method.type === 'card');
  const upis = (methods.data ?? []).filter((method): method is SavedUpi => method.type === 'upi');

  const confirmRemove = (method: SavedPaymentMethod, label: string) =>
    Alert.alert(`Remove ${label}?`, 'You can add it again any time.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () =>
          removeMethod.mutate(method.id, {
            onSuccess: () => toast.show({ message: `${label} removed`, type: 'success' }),
            onError: (error) => toast.show({ message: getErrorMessage(error), type: 'error' }),
          }),
      },
    ]);

  const setDefault = (method: SavedPaymentMethod) =>
    makeDefault.mutate(method.id, {
      onSuccess: () => toast.show({ message: 'Default payment method updated', type: 'success' }),
      onError: (error) => toast.show({ message: getErrorMessage(error), type: 'error' }),
    });

  return (
    <Screen background="backgroundAlt">
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}>
        {methods.isPending ? (
          [0, 1].map((key) => <Skeleton key={key} height={150} radius={16} />)
        ) : methods.isError ? (
          <ErrorState error={methods.error} onRetry={() => methods.refetch()} />
        ) : (
          <>
            <Section title="Saved cards" actionLabel="Add card" onAction={() => setSheet('card')}>
              {cards.length === 0 ? (
                <EmptyState icon="card-outline" title="No saved cards" message="Save a card for one-tap checkout." compact />
              ) : (
                cards.map((card) => {
                  const expired = !isExpiryInFuture(expiryText(card));
                  const label = `${CARD_BRAND_LABEL[card.brand]} •••• ${card.last4}`;
                  return (
                    <Card key={card.id} style={styles.method}>
                      <View style={styles.methodRow}>
                        <CardBrandMark brand={card.brand} />
                        <View style={styles.flex}>
                          <Text variant="bodySemibold">{label}</Text>
                          <Text variant="small" color={expired ? 'danger' : 'textSecondary'}>
                            {expired ? 'Expired' : `Expires ${expiryText(card)}`} · {card.holderName}
                          </Text>
                        </View>
                        {card.isDefault ? <Badge label="Default" tone="primary" /> : null}
                      </View>
                      <MethodActions
                        method={card}
                        onMakeDefault={() => setDefault(card)}
                        onRemove={() => confirmRemove(card, label)}
                      />
                    </Card>
                  );
                })
              )}
            </Section>

            <Section title="UPI IDs" actionLabel="Add UPI ID" onAction={() => setSheet('upi')}>
              {upis.length === 0 ? (
                <EmptyState icon="phone-portrait-outline" title="No saved UPI IDs" message="Save your UPI ID to pay faster." compact />
              ) : (
                upis.map((upi) => (
                  <Card key={upi.id} style={styles.method}>
                    <View style={styles.methodRow}>
                      <View style={[styles.upiIcon, { backgroundColor: colors.primarySoft }]}>
                        <Icon name="phone-portrait-outline" size={18} color="primary" />
                      </View>
                      <View style={styles.flex}>
                        <Text variant="bodySemibold">{upi.vpa}</Text>
                        <Text variant="small" color="textSecondary">
                          UPI ID
                        </Text>
                      </View>
                      {upi.isDefault ? <Badge label="Default" tone="primary" /> : null}
                    </View>
                    <MethodActions method={upi} onMakeDefault={() => setDefault(upi)} onRemove={() => confirmRemove(upi, upi.vpa)} />
                  </Card>
                ))
              )}
            </Section>

            <View style={styles.inline}>
              <Icon name="shield-checkmark" size={16} color="success" />
              <Text variant="small" color="textSecondary" style={styles.flex}>
                We never store your CVV. Cards are saved as tokens by our PCI-DSS compliant payment partner.
              </Text>
            </View>
          </>
        )}
      </ScrollView>

      {sheet === 'card' ? <AddCardSheet onClose={() => setSheet(null)} /> : null}
      {sheet === 'upi' ? <AddUpiSheet onClose={() => setSheet(null)} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  inline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sheetContent: {
    gap: 14,
  },
  method: {
    gap: 12,
  },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  upiIcon: {
    width: 42,
    height: 28,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: 20,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});
