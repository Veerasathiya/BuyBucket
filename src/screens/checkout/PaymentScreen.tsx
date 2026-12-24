import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { PriceSummary } from '@/components/cart/PriceSummary';
import { CardBrandMark } from '@/components/checkout/CardBrandMark';
import { CardFields } from '@/components/checkout/CardFields';
import { ChoiceRow, PaymentOption } from '@/components/checkout/PaymentOption';
import {
  Button,
  Checkbox,
  EmptyState,
  ErrorState,
  Icon,
  LoadingState,
  Screen,
  StepIndicator,
  StickyFooter,
  Text,
  TextField,
} from '@/components/ui';
import { CHECKOUT_STEPS, COMMERCE, getDeliveryMethod, UPI_APPS } from '@/constants/commerce';
import { ENV, MOCK_HINTS } from '@/constants/config';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { usePaymentMethods, useValidateUpi } from '@/hooks/queries/account';
import { useDeliveryEstimate } from '@/hooks/queries/catalog';
import { useOrder, usePlaceOrder } from '@/hooks/queries/orders';
import { useCheckoutSession } from '@/hooks/useCheckoutSession';
import { openTab } from '@/navigation/tabs';
import { getErrorMessage } from '@/services/api/errors';
import type { CheckoutRequest } from '@/services/checkout.service';
import { paymentService } from '@/services/payment';
import { queryKeys } from '@/services/query/keys';
import { useAuthStore } from '@/store/authStore';
import { useCartStore } from '@/store/cartStore';
import { useCheckoutStore } from '@/store/checkoutStore';
import type { Address, PaymentSelection, PriceBreakdown, SavedCard, SavedUpi, DeliveryMethodId } from '@/types';
import { CARD_BRAND_LABEL, cvvLength, digitsOnly, isExpiryInFuture } from '@/utils/card';
import { formatPrice, pluralize } from '@/utils/format';
import { haptics } from '@/utils/haptics';
import { isAwaitingPayment } from '@/utils/orders';
import { cardSchema, upiSchema, type CardFormValues } from '@/utils/validation';


type MethodKey = 'upi' | 'card' | 'cod';

interface PaymentContext {
  amount: number;
  breakdown: PriceBreakdown;
  deliveryMethod: DeliveryMethodId;
  address: Address;
  codAvailableForPincode: boolean;
  /** Paying an order that already exists (retry); otherwise a new order is placed. */
  existingOrderId?: string;
  orderNumber?: string;
  draft?: Omit<CheckoutRequest, 'selection' | 'customer' | 'existingOrderId'>;
}

const savedCardExpiry = (card: SavedCard) => `${String(card.expiryMonth).padStart(2, '0')}/${String(card.expiryYear % 100).padStart(2, '0')}`;

function UpiAppTile({ name, color, selected, onPress }: { name: string; color: string; selected: boolean; onPress: () => void }) {
  const { colors, radius } = useTheme();
  return (
    <Pressable
      onPress={() => {
        haptics.selection();
        onPress();
      }}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`Pay with ${name}`}
      style={[
        styles.appTile,
        {
          borderRadius: radius.md,
          borderColor: selected ? colors.primary : colors.border,
          backgroundColor: selected ? colors.primarySoft : colors.surface,
        },
      ]}>
      <View style={[styles.appLogo, { backgroundColor: color }]}>
        <Text variant="captionMedium" style={styles.appInitial}>
          {name.charAt(0)}
        </Text>
      </View>
      <Text variant="small" numberOfLines={1} color={selected ? 'primary' : 'text'}>
        {name}
      </Text>
    </Pressable>
  );
}

function PaymentForm({ context }: { context: PaymentContext }) {
  const { colors, radius, spacing } = useTheme();
  const toast = useToast();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const activeOrderId = useCheckoutStore((state) => state.activeOrderId);
  const source = useCheckoutStore((state) => state.source);
  const setActiveOrderId = useCheckoutStore((state) => state.setActiveOrderId);
  const completeCheckout = useCheckoutStore((state) => state.completeCheckout);
  const clearCart = useCartStore((state) => state.clear);
  const placeOrder = usePlaceOrder();
  const validateUpi = useValidateUpi();
  const methods = usePaymentMethods();

  const savedCards = (methods.data ?? []).filter((method): method is SavedCard => method.type === 'card');
  const savedUpis = (methods.data ?? []).filter((method): method is SavedUpi => method.type === 'upi');
  const usableCards = savedCards.filter((card) => isExpiryInFuture(savedCardExpiry(card)));
  const defaultMethod = (methods.data ?? []).find((method) => method.isDefault);

  const codReason =
    context.amount > COMMERCE.codLimit
      ? `Available on orders up to ${formatPrice(COMMERCE.codLimit)}`
      : !context.codAvailableForPincode
        ? `Not available for pincode ${context.address.pincode}`
        : undefined;
  const codAvailable = !codReason;

  // Choices start from the shopper's default saved method until they pick something themselves.
  const [methodChoice, setMethodChoice] = useState<MethodKey | null>(null);
  const method: MethodKey = methodChoice ?? (defaultMethod?.type === 'card' && usableCards.length ? 'card' : 'upi');

  const [upiChoice, setUpiChoice] = useState<string | null>(null);
  const defaultUpi = savedUpis.find((upi) => upi.isDefault) ?? savedUpis[0];
  const upi = upiChoice ?? (defaultUpi ? `saved:${defaultUpi.id}` : `app:${UPI_APPS[0].id}`);
  const [vpa, setVpa] = useState('');
  const [vpaError, setVpaError] = useState<string>();
  const verifiedName =
    validateUpi.data?.valid && validateUpi.data.vpa.toLowerCase() === vpa.trim().toLowerCase()
      ? validateUpi.data.accountName
      : undefined;

  const [cardChoice, setCardChoice] = useState<string | null>(null);
  const defaultCard = usableCards.find((card) => card.isDefault) ?? usableCards[0];
  const card = cardChoice ?? defaultCard?.id ?? 'new';
  const [savedCvv, setSavedCvv] = useState('');
  const [savedCvvError, setSavedCvvError] = useState<string>();
  const form = useForm<CardFormValues>({
    resolver: zodResolver(cardSchema),
    defaultValues: { number: '', expiry: '', cvv: '', holderName: user?.name ?? '', saveCard: true },
    mode: 'onTouched',
  });
  const saveCard = useWatch({ control: form.control, name: 'saveCard' });

  const [processing, setProcessing] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  const verifyVpa = async () => {
    const parsed = upiSchema.safeParse({ vpa });
    if (!parsed.success) {
      setVpaError(parsed.error.issues[0]?.message);
      return null;
    }
    try {
      const result = await validateUpi.mutateAsync(parsed.data.vpa);
      if (!result.valid) {
        setVpaError('We could not verify this UPI ID. Check it and try again.');
        return null;
      }
      return result;
    } catch (error) {
      setVpaError(getErrorMessage(error));
      return null;
    }
  };

  const buildSelection = async (): Promise<PaymentSelection | null> => {
    if (method === 'cod') return codAvailable ? { type: 'cod' } : null;

    if (method === 'upi') {
      if (upi.startsWith('app:')) {
        const app = UPI_APPS.find((candidate) => `app:${candidate.id}` === upi) ?? UPI_APPS[0];
        // The UPI app collects the payment; the handle identifies the payer's account there.
        const handle = digitsOnly(user?.phone ?? '').slice(-10) || 'buyer';
        return { type: 'upi', vpa: `${handle}@${app.handle}`, app: app.id };
      }
      if (upi.startsWith('saved:')) {
        const saved = savedUpis.find((candidate) => `saved:${candidate.id}` === upi);
        return saved ? { type: 'upi', vpa: saved.vpa } : null;
      }
      const result = verifiedName ? { vpa: vpa.trim() } : await verifyVpa();
      return result ? { type: 'upi', vpa: result.vpa } : null;
    }

    if (card !== 'new') {
      const saved = savedCards.find((candidate) => candidate.id === card);
      if (!saved) return null;
      const length = cvvLength(saved.brand);
      if (!new RegExp(`^\\d{${length}}$`).test(savedCvv)) {
        setSavedCvvError(`Enter the ${length}-digit CVV`);
        return null;
      }
      return { type: 'saved_card', card: saved, cvv: savedCvv };
    }

    if (!(await form.trigger(undefined, { shouldFocus: true }))) return null;
    const values = form.getValues();
    return {
      type: 'card',
      card: { number: values.number, expiry: values.expiry, cvv: values.cvv, holderName: values.holderName.trim() },
      saveCard: values.saveCard,
    };
  };

  const pay = async () => {
    if (!user || processing) return;
    setProcessing(true);
    try {
      const selection = await buildSelection();
      if (!selection) {
        haptics.warning();
        return;
      }
      const request: CheckoutRequest = {
        lines: context.draft?.lines ?? [],
        addressId: context.draft?.addressId ?? context.address.id,
        deliveryMethod: context.deliveryMethod,
        couponCode: context.draft?.couponCode,
        selection,
        customer: { name: user.name, email: user.email, phone: user.phone },
        existingOrderId: context.existingOrderId,
      };
      const outcome = await placeOrder.mutateAsync(request);
      const orderId = outcome.order.id;
      // Orders created by this checkout clear the cart (or buy-now item) once paid.
      const fromThisCheckout = !context.existingOrderId || context.existingOrderId === activeOrderId;

      if (outcome.status === 'success') {
        haptics.success();
        if (fromThisCheckout) {
          if (source === 'cart') clearCart();
          completeCheckout();
        }
        if (selection.type === 'card' && selection.saveCard) {
          paymentService
            .addCard({ number: selection.card.number, expiry: selection.card.expiry, holderName: selection.card.holderName })
            .then(() => queryClient.invalidateQueries({ queryKey: queryKeys.paymentMethods() }))
            .catch(() => undefined);
        }
        router.dismissAll();
        router.push(`/order-success?orderId=${orderId}`);
        return;
      }

      if (fromThisCheckout) setActiveOrderId(orderId);
      if (outcome.status === 'failed') {
        haptics.error();
        router.replace(`/payment-failed?orderId=${orderId}&message=${encodeURIComponent(outcome.message)}`);
        return;
      }
      // Cancelled in the gateway: stay here and pay the same order next time.
      router.setParams({ orderId });
      toast.show({ message: 'Payment cancelled. You can try again.', type: 'info' });
    } catch (error) {
      haptics.error();
      toast.show({ message: getErrorMessage(error), type: 'error', durationMs: 5000 });
    } finally {
      setProcessing(false);
    }
  };

  const payLabel = method === 'cod' ? 'Place order' : `Pay ${formatPrice(context.amount)}`;

  return (
    <Screen background="backgroundAlt">
      <Stack.Screen options={{ gestureEnabled: !processing, headerBackVisible: !processing }} />
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}>
        {context.existingOrderId ? null : <StepIndicator steps={CHECKOUT_STEPS} current={2} />}

        <View style={[styles.amountCard, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.lg }]}>
          <View style={styles.amountRow}>
            <View style={styles.flex}>
              <Text variant="caption" color="textSecondary">
                {context.orderNumber ? `Order #${context.orderNumber}` : 'Amount payable'}
              </Text>
              <Text variant="priceLarge">{formatPrice(context.amount)}</Text>
            </View>
            <Pressable
              onPress={() => setShowDetails((value) => !value)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityState={{ expanded: showDetails }}
              style={styles.inline}>
              <Text variant="captionMedium" color="primary">
                {showDetails ? 'Hide details' : 'Price details'}
              </Text>
              <Icon name={showDetails ? 'chevron-up' : 'chevron-down'} size={16} color="primary" />
            </Pressable>
          </View>
          <View style={styles.inline}>
            <Icon name="location-outline" size={14} color="textMuted" />
            <Text variant="small" color="textSecondary" numberOfLines={1} style={styles.flex}>
              {pluralize(context.breakdown.itemCount, 'item')} · Deliver to {context.address.fullName}, {context.address.city}{' '}
              {context.address.pincode}
            </Text>
          </View>
        </View>
        {showDetails ? (
          <PriceSummary
            breakdown={context.breakdown}
            deliveryLabel={`Delivery (${getDeliveryMethod(context.deliveryMethod).title})`}
            deliveryBaseFee={getDeliveryMethod(context.deliveryMethod).fee}
          />
        ) : null}

        {ENV.useMockApi ? (
          <View style={[styles.testBanner, { backgroundColor: colors.infoSoft, borderRadius: radius.md }]}>
            <Icon name="flask-outline" size={16} color="info" />
            <Text variant="small" color="info" style={styles.flex}>
              Test mode: no real money moves. Any UPI ID with &quot;fail&quot; (e.g. {MOCK_HINTS.failingUpi}) or card{' '}
              {MOCK_HINTS.failingCard} simulates a failed payment.
            </Text>
          </View>
        ) : null}

        <Text variant="overline" color="textSecondary">
          CHOOSE A PAYMENT METHOD
        </Text>

        <PaymentOption
          title="UPI"
          subtitle="Google Pay, PhonePe, Paytm & more"
          icon="phone-portrait-outline"
          selected={method === 'upi'}
          onSelect={() => setMethodChoice('upi')}>
          <View style={styles.appsRow}>
            {UPI_APPS.map((app) => (
              <UpiAppTile
                key={app.id}
                name={app.name}
                color={app.color}
                selected={upi === `app:${app.id}`}
                onPress={() => setUpiChoice(`app:${app.id}`)}
              />
            ))}
          </View>
          {savedUpis.map((saved) => (
            <ChoiceRow
              key={saved.id}
              selected={upi === `saved:${saved.id}`}
              onPress={() => setUpiChoice(`saved:${saved.id}`)}
              title={saved.vpa}
              subtitle={saved.isDefault ? 'Default · saved UPI ID' : 'Saved UPI ID'}
            />
          ))}
          <ChoiceRow
            selected={upi === 'new'}
            onPress={() => setUpiChoice('new')}
            title="Enter UPI ID"
            subtitle="Pay using any UPI app with a collect request">
            <View style={styles.vpaRow}>
              <TextField
                value={vpa}
                onChangeText={(text) => {
                  setVpa(text.trim());
                  setVpaError(undefined);
                }}
                placeholder="yourname@bank"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                error={vpaError}
                hint={verifiedName ? `Verified · ${verifiedName}` : undefined}
                accessibilityLabel="UPI ID"
                containerStyle={styles.flex}
              />
              <Button
                title={verifiedName ? 'Verified' : 'Verify'}
                icon={verifiedName ? 'checkmark-circle' : undefined}
                variant="outline"
                onPress={() => verifyVpa()}
                loading={validateUpi.isPending}
                disabled={Boolean(verifiedName) || !vpa}
                style={styles.verifyButton}
              />
            </View>
          </ChoiceRow>
        </PaymentOption>

        <PaymentOption
          title="Credit / Debit card"
          subtitle="Visa, Mastercard, RuPay & Amex"
          icon="card-outline"
          selected={method === 'card'}
          onSelect={() => setMethodChoice('card')}
          right={<CardBrandMark brand="visa" />}>
          {savedCards.map((saved) => {
            const expired = !isExpiryInFuture(savedCardExpiry(saved));
            return (
              <ChoiceRow
                key={saved.id}
                selected={card === saved.id}
                onPress={() => {
                  setCardChoice(saved.id);
                  setSavedCvv('');
                  setSavedCvvError(undefined);
                }}
                disabled={expired}
                leading={<CardBrandMark brand={saved.brand} />}
                title={`${CARD_BRAND_LABEL[saved.brand]} •••• ${saved.last4}`}
                subtitle={expired ? 'Expired' : `Expires ${savedCardExpiry(saved)}${saved.isDefault ? ' · Default' : ''}`}>
                <TextField
                  value={savedCvv}
                  onChangeText={(text) => {
                    setSavedCvv(digitsOnly(text));
                    setSavedCvvError(undefined);
                  }}
                  label="CVV"
                  placeholder={'•'.repeat(cvvLength(saved.brand))}
                  keyboardType="number-pad"
                  secureTextEntry
                  maxLength={cvvLength(saved.brand)}
                  error={savedCvvError}
                  containerStyle={styles.cvv}
                />
              </ChoiceRow>
            );
          })}
          <ChoiceRow
            selected={card === 'new'}
            onPress={() => setCardChoice('new')}
            title={savedCards.length ? 'Use a new card' : 'Card details'}
            leading={<Icon name="add-circle-outline" size={22} color="primary" />}>
            <CardFields control={form.control} withCvv />
            <Checkbox
              checked={saveCard}
              onChange={(checked) => form.setValue('saveCard', checked)}
              label="Save this card for faster checkout (CVV is never stored)"
            />
          </ChoiceRow>
        </PaymentOption>

        <PaymentOption
          title="Cash on Delivery"
          subtitle={codReason ?? 'Pay with cash or UPI when your order arrives'}
          icon="cash-outline"
          selected={method === 'cod'}
          onSelect={() => setMethodChoice('cod')}
          disabled={!codAvailable}>
          <Text variant="caption" color="textSecondary">
            Keep {formatPrice(context.amount)} ready. Our delivery partner also accepts UPI at your doorstep.
          </Text>
        </PaymentOption>

        <View style={styles.secure}>
          <Icon name="shield-checkmark" size={16} color="success" />
          <Text variant="small" color="textSecondary" style={styles.flex}>
            Payments are encrypted and processed by a PCI-DSS compliant gateway. We never store your CVV.
          </Text>
        </View>
      </ScrollView>

      <StickyFooter style={styles.footer}>
        <View style={styles.flex}>
          <Text variant="price">{formatPrice(context.amount)}</Text>
          <Text variant="small" color="textSecondary">
            {method === 'cod' ? 'Pay on delivery' : 'Total payable'}
          </Text>
        </View>
        <Button
          title={payLabel}
          variant="accent"
          icon={method === 'cod' ? 'checkmark-circle-outline' : 'lock-closed'}
          onPress={() => pay()}
          loading={processing}
          disabled={method === 'cod' && !codAvailable}
          style={styles.payButton}
        />
      </StickyFooter>

      <Modal visible={processing && placeOrder.isPending} transparent animationType="fade" onRequestClose={() => undefined}>
        <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
          <View style={[styles.processing, { backgroundColor: colors.surface, borderRadius: radius.xl }]}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text variant="h3" align="center">
              {method === 'cod' ? 'Placing your order' : 'Processing your payment'}
            </Text>
            <Text variant="caption" color="textSecondary" align="center">
              Please don&apos;t close the app or press back.
            </Text>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

/** Pays for the current checkout, or retries payment for `?orderId=` (an unpaid order). */
export default function PaymentScreen() {
  const params = useLocalSearchParams<{ orderId?: string }>();
  const retryOrder = useOrder(params.orderId);
  const session = useCheckoutSession();
  const retryEstimate = useDeliveryEstimate(retryOrder.data?.address.pincode);

  if (params.orderId) {
    if (retryOrder.isPending) return <LoadingState label="Loading your order…" />;
    if (retryOrder.isError) {
      return (
        <Screen>
          <ErrorState error={retryOrder.error} onRetry={() => retryOrder.refetch()} />
        </Screen>
      );
    }
    const order = retryOrder.data;
    if (!isAwaitingPayment(order)) {
      return (
        <Screen>
          <Stack.Screen options={{ title: 'Payment' }} />
          <EmptyState
            icon="checkmark-done-circle-outline"
            title={order.status === 'cancelled' ? 'This order was cancelled' : 'Nothing to pay'}
            message={
              order.status === 'cancelled'
                ? 'Payment was not completed in time, so the order was cancelled. You can place it again.'
                : 'This order has already been paid for.'
            }
            actionLabel="View order"
            onAction={() => router.replace(`/orders/${order.id}`)}
          />
        </Screen>
      );
    }
    return (
      <>
        <Stack.Screen options={{ title: 'Complete payment' }} />
        <PaymentForm
          key={order.id}
          context={{
            amount: order.pricing.total,
            breakdown: order.pricing,
            deliveryMethod: order.deliveryMethod,
            address: order.address,
            codAvailableForPincode: retryEstimate.data?.codAvailable ?? false,
            existingOrderId: order.id,
            orderNumber: order.orderNumber,
          }}
        />
      </>
    );
  }

  if (session.lines.length === 0 || !session.address) {
    return (
      <Screen>
        <EmptyState
          icon="bag-handle-outline"
          title={session.lines.length === 0 ? 'Nothing to pay for' : 'Choose a delivery address'}
          message={
            session.lines.length === 0
              ? 'Your cart is empty. Add something and check out again.'
              : 'Pick where your order should go before paying.'
          }
          actionLabel={session.lines.length === 0 ? 'Start shopping' : 'Back to checkout'}
          onAction={() => (session.lines.length === 0 ? openTab('/') : router.back())}
        />
      </Screen>
    );
  }

  return (
    <PaymentForm
      context={{
        amount: session.breakdown.total,
        breakdown: session.breakdown,
        deliveryMethod: session.deliveryMethod,
        address: session.address,
        codAvailableForPincode: session.estimate.data?.codAvailable ?? false,
        draft: {
          lines: session.lines,
          addressId: session.address.id,
          deliveryMethod: session.deliveryMethod,
          couponCode: session.breakdown.couponCode,
        },
      }}
    />
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  inline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  amountCard: {
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 8,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  testBanner: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
  },
  appsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  appTile: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderWidth: 1.5,
  },
  appLogo: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appInitial: {
    color: '#FFFFFF',
    fontSize: 15,
  },
  vpaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  verifyButton: {
    height: 52,
  },
  cvv: {
    maxWidth: 140,
  },
  secure: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 4,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  payButton: {
    minWidth: 170,
  },
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  processing: {
    width: '100%',
    maxWidth: 320,
    alignItems: 'center',
    gap: 12,
    padding: 28,
  },
});
