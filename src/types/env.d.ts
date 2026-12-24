/// <reference types="expo/types" />

/**
 * Typed `EXPO_PUBLIC_*` variables. (The reference above lets `tsc` run before `expo start`
 * has generated `expo-env.d.ts`.) Expo inlines these into the JS bundle at build time,
 * so they must never contain secrets. See `.env` for documentation of each value.
 */
declare namespace NodeJS {
  interface ProcessEnv {
    EXPO_PUBLIC_API_BASE_URL?: string;
    EXPO_PUBLIC_USE_MOCK_API?: string;
    EXPO_PUBLIC_MOCK_LATENCY_MS?: string;
    EXPO_PUBLIC_MOCK_FAILURE_RATE?: string;
    EXPO_PUBLIC_PAYMENT_PROVIDER?: string;
    EXPO_PUBLIC_RAZORPAY_KEY_ID?: string;
    EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY?: string;
    EXPO_PUBLIC_SUPPORT_EMAIL?: string;
    EXPO_PUBLIC_SUPPORT_PHONE?: string;
  }
}
