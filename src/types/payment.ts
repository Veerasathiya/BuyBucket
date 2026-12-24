export type PaymentMethodType = 'upi' | 'card' | 'cod';
export type PaymentProviderId = 'mock' | 'razorpay' | 'stripe';
export type CardBrand = 'visa' | 'mastercard' | 'rupay' | 'amex' | 'unknown';
export type UpiAppId = 'gpay' | 'phonepe' | 'paytm' | 'bhim';

export interface SavedCard {
  id: string;
  type: 'card';
  brand: CardBrand;
  last4: string;
  expiryMonth: number;
  expiryYear: number;
  holderName: string;
  isDefault: boolean;
}

export interface SavedUpi {
  id: string;
  type: 'upi';
  vpa: string;
  isDefault: boolean;
}

export type SavedPaymentMethod = SavedCard | SavedUpi;

/** Raw card details entered by the shopper. Never persisted or sent to our own backend. */
export interface CardDetails {
  number: string;
  expiry: string;
  cvv: string;
  holderName: string;
}

export interface AddCardInput {
  /** Tokenized by the gateway in production; the mock keeps only brand + last 4 digits. */
  number: string;
  expiry: string;
  holderName: string;
}

/** What the shopper picked on the payment screen. */
export type PaymentSelection =
  | { type: 'upi'; vpa: string; app?: UpiAppId }
  | { type: 'card'; card: CardDetails; saveCard: boolean }
  | { type: 'saved_card'; card: SavedCard; cvv: string }
  | { type: 'cod' };

export interface PaymentIntent {
  id: string;
  orderId: string;
  amount: number;
  currency: 'INR';
  provider: PaymentProviderId;
  /** Order/session id issued by the gateway (e.g. Razorpay order_id, Stripe PaymentIntent id). */
  providerReference: string;
  /** Secret used by client SDKs such as Stripe PaymentSheet. */
  clientSecret?: string;
  createdAt: string;
}

export interface PaymentResult {
  status: 'success' | 'failed' | 'cancelled';
  transactionId?: string;
  /** Gateway signature to be verified server-side (e.g. razorpay_signature). */
  signature?: string;
  errorCode?: string;
  errorMessage?: string;
}

export interface VerifyPaymentInput {
  intentId: string;
  orderId: string;
  /** Method used for this attempt (a retry may use a different method). */
  method: PaymentMethodType;
  result: PaymentResult;
  /** Human readable label stored on the order, e.g. "UPI · name@okhdfc". */
  methodLabel: string;
}

export interface UpiValidationResult {
  vpa: string;
  valid: boolean;
  accountName?: string;
}
