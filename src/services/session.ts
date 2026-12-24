import { useAuthStore } from '@/store/authStore';
import { useCartStore } from '@/store/cartStore';
import { useCheckoutStore } from '@/store/checkoutStore';
import { useRecentlyViewedStore, useSearchHistoryStore } from '@/store/historyStore';
import { useWishlistStore } from '@/store/wishlistStore';
import type { AuthSession } from '@/types';

import { authService } from './auth.service';
import { queryKeys } from './query/keys';
import { queryClient } from './query/queryClient';

/** Stores a new session. Navigation follows automatically through the root route guards. */
export function startSession(session: AuthSession) {
  queryClient.removeQueries({ queryKey: queryKeys.account() });
  useAuthStore.getState().setSession(session);
}

/** Removes everything that belongs to the signed-out account from the device. */
function clearAccountData() {
  useCartStore.getState().clear();
  useWishlistStore.getState().clear();
  useCheckoutStore.getState().reset();
  useRecentlyViewedStore.getState().clear();
  useSearchHistoryStore.getState().clear();
  queryClient.clear();
}

let listening = false;

/**
 * Clears account data whenever the session ends, whichever way it ends: an explicit logout or
 * a refresh token that is no longer valid (see `api/client.ts`).
 */
export function listenForSessionEnd() {
  if (listening) return;
  listening = true;
  useAuthStore.subscribe((state, previous) => {
    if (previous.user && !state.user) clearAccountData();
  });
}

export async function logout() {
  try {
    await authService.logout();
  } catch {
    // Signing out locally must work offline; the server session simply expires.
  }
  useAuthStore.getState().clearSession();
}
