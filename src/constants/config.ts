import type { PaymentProviderId } from '@/types';

/**
 * Runtime configuration read from `EXPO_PUBLIC_*` environment variables (see `.env`).
 *
 * Expo inlines these values into the JavaScript bundle, so only publishable values belong
 * here (API URLs, feature flags, publishable gateway keys). Secrets must stay on the server.
 */

function readBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value.trim() === '') return fallback;
  return ['true', '1', 'yes'].includes(value.trim().toLowerCase());
}

function readNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return value === undefined || value.trim() === '' || Number.isNaN(parsed) ? fallback : parsed;
}

const PAYMENT_PROVIDERS: PaymentProviderId[] = ['mock', 'razorpay', 'stripe'];

function readPaymentProvider(value: string | undefined): PaymentProviderId {
  return PAYMENT_PROVIDERS.includes(value as PaymentProviderId) ? (value as PaymentProviderId) : 'mock';
}

export const ENV = {
  apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL || 'https://api.buybucket.example.com/v1',
  /** When true, requests are served by the in-app mock backend (src/services/mock). */
  useMockApi: readBoolean(process.env.EXPO_PUBLIC_USE_MOCK_API, true),
  /** Average artificial latency of the mock backend, in ms. */
  mockLatencyMs: readNumber(process.env.EXPO_PUBLIC_MOCK_LATENCY_MS, 550),
  /** Probability (0-1) that a mock GET request fails with a network error. Useful to test error states. */
  mockFailureRate: Math.min(1, Math.max(0, readNumber(process.env.EXPO_PUBLIC_MOCK_FAILURE_RATE, 0))),
  paymentProvider: readPaymentProvider(process.env.EXPO_PUBLIC_PAYMENT_PROVIDER),
  razorpayKeyId: process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID ?? '',
  stripePublishableKey: process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? '',
  supportEmail: process.env.EXPO_PUBLIC_SUPPORT_EMAIL || 'support@buybucket.example.com',
  supportPhone: process.env.EXPO_PUBLIC_SUPPORT_PHONE || '1800-123-4567',
} as const;

export const APP_NAME = 'BuyBucket';

/** Must match `expo-splash-screen` backgroundColor in app.json so the hand-off is seamless. */
export const BRAND_SPLASH_COLOR = '#5B3DF5';

/** Credentials and codes accepted by the mock backend (shown as hints only in mock mode). */
export const MOCK_HINTS = {
  email: 'demo@buybucket.com',
  phone: '9876543210',
  password: 'Demo@123',
  otp: '123456',
  failingUpi: 'anything@fail',
  failingCard: '4000 0000 0000 0002',
} as const;
