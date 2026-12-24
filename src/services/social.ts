import { ENV } from '@/constants/config';
import type { AuthSession, SocialProvider } from '@/types';

import { authService } from './auth.service';

/**
 * Obtains an identity token from Google or Apple and exchanges it for a BuyBucket session.
 *
 * In mock mode a placeholder token is used so the flow can be demoed end to end. To enable
 * real sign-in (see README > Social login):
 * - Google: a native library such as `@react-native-google-signin/google-signin`, which needs a
 *   development build (https://docs.expo.dev/guides/google-authentication/).
 * - Apple (iOS only): `expo-apple-authentication` and `AppleAuthentication.signInAsync()`.
 * Pass the returned ID token (Google) or `identityToken` (Apple) to `authService.socialLogin`;
 * the backend must verify it with the provider before creating a session.
 */
export async function signInWithProvider(provider: SocialProvider): Promise<AuthSession> {
  if (!ENV.useMockApi) {
    throw new Error(
      `${provider === 'google' ? 'Google' : 'Apple'} sign-in is not configured yet. Follow README > Social login to enable it.`
    );
  }
  // Simulates the provider's consent sheet.
  await new Promise((resolve) => setTimeout(resolve, 900));
  return authService.socialLogin(provider, `mock-${provider}-id-token`);
}
