import type { PaymentIntent, PaymentProviderId, PaymentResult, PaymentSelection } from '@/types';

export type OnlinePaymentSelection = Exclude<PaymentSelection, { type: 'cod' }>;

export interface GatewayCheckoutRequest {
  /** Created by our backend (`POST /payments/intents`) before the gateway is opened. */
  intent: PaymentIntent;
  selection: OnlinePaymentSelection;
  customer: { name: string; email: string; phone: string };
  description: string;
}

/**
 * Contract every payment provider adapter implements.
 *
 * The app never talks to a gateway SDK directly: screens call
 * `checkoutService.placeOrderAndPay()`, which creates an intent on the backend, hands it to the
 * configured gateway, and then asks the backend to verify the result. Adding Razorpay or Stripe
 * means implementing this interface and registering it in `./index.ts` (see README > Payments).
 */
export interface PaymentGateway {
  readonly id: PaymentProviderId;
  readonly displayName: string;
  /** Opens the provider's checkout and resolves when the shopper completes or abandons it. */
  pay(request: GatewayCheckoutRequest): Promise<PaymentResult>;
}
