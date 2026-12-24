import { ENV } from '@/constants/config';
import type {
  AddCardInput,
  Order,
  PaymentIntent,
  PaymentMethodType,
  PaymentProviderId,
  PaymentSelection,
  SavedPaymentMethod,
  UpiValidationResult,
  VerifyPaymentInput,
} from '@/types';
import { CARD_BRAND_LABEL, detectCardBrand, digitsOnly } from '@/utils/card';

import { http } from '../api/client';
import { ENDPOINTS } from '../api/endpoints';
import { mockGateway } from './mockGateway';
import type { PaymentGateway } from './types';

export type { GatewayCheckoutRequest, OnlinePaymentSelection, PaymentGateway } from './types';

/**
 * Registered gateway adapters. To connect a real provider, implement `PaymentGateway`
 * (e.g. `razorpayGateway` using react-native-razorpay, or `stripeGateway` using
 * @stripe/stripe-react-native PaymentSheet), add it here and set
 * EXPO_PUBLIC_PAYMENT_PROVIDER accordingly.
 */
const GATEWAYS: Partial<Record<PaymentProviderId, PaymentGateway>> = {
  mock: mockGateway,
};

export function getPaymentGateway(provider: PaymentProviderId = ENV.paymentProvider): PaymentGateway {
  const gateway = GATEWAYS[provider];
  if (!gateway) {
    throw new Error(
      `Payment provider "${provider}" is not registered. Add its adapter in src/services/payment/index.ts.`
    );
  }
  return gateway;
}

/** Backend payment endpoints. */
export const paymentService = {
  createIntent: (orderId: string) =>
    http.post<PaymentIntent>(ENDPOINTS.payments.intents, { orderId, provider: ENV.paymentProvider }),

  verifyPayment: (input: VerifyPaymentInput) => http.post<Order>(ENDPOINTS.payments.verify, input),

  getSavedMethods: () => http.get<SavedPaymentMethod[]>(ENDPOINTS.payments.methods),

  /**
   * Saves a card. With a real gateway the card is tokenized by the provider SDK and only the
   * token is sent here; the mock stores the brand and last four digits only.
   */
  addCard: (input: AddCardInput) =>
    http.post<SavedPaymentMethod>(ENDPOINTS.payments.cards, {
      brand: detectCardBrand(input.number),
      last4: digitsOnly(input.number).slice(-4),
      expiry: input.expiry,
      holderName: input.holderName,
    }),

  addUpi: (vpa: string) => http.post<SavedPaymentMethod>(ENDPOINTS.payments.upi, { vpa }),

  removeMethod: (id: string) => http.delete<{ success: true }>(ENDPOINTS.payments.method(id)),

  makeDefault: (id: string) => http.post<SavedPaymentMethod[]>(ENDPOINTS.payments.makeDefault(id)),

  validateUpi: (vpa: string) => http.post<UpiValidationResult>(ENDPOINTS.payments.validateUpi, { vpa }),
};

export function selectionMethodType(selection: PaymentSelection): PaymentMethodType {
  if (selection.type === 'saved_card') return 'card';
  return selection.type;
}

/** Label stored on the order, e.g. "UPI · name@okhdfcbank" or "Visa •••• 4242". */
export function describeSelection(selection: PaymentSelection): string {
  switch (selection.type) {
    case 'upi':
      return `UPI · ${selection.vpa}`;
    case 'card': {
      const brand = CARD_BRAND_LABEL[detectCardBrand(selection.card.number)];
      return `${brand} •••• ${digitsOnly(selection.card.number).slice(-4)}`;
    }
    case 'saved_card':
      return `${CARD_BRAND_LABEL[selection.card.brand]} •••• ${selection.card.last4}`;
    case 'cod':
      return 'Cash on Delivery';
  }
}
