import {
  clearCart,
  clearRecentlyViewed,
  clearSearchHistory,
  clearSession,
  clearWishlist,
  resetCheckout,
  setSession,
  startAppListening,
  store,
} from '@/store';
import type { AuthSession } from '@/types';

import { authService } from './auth.service';
import { queryKeys } from './query/keys';
import { queryClient } from './query/queryClient';

/** Stores a new session. Navigation follows automatically through the root route guards. */
export function startSession(session: AuthSession) {
  queryClient.removeQueries({ queryKey: queryKeys.account() });
  store.dispatch(setSession(session));
}

/** Removes everything that belongs to the signed-out account from the device. */
function clearAccountData() {
  store.dispatch(clearCart());
  store.dispatch(clearWishlist());
  store.dispatch(resetCheckout());
  store.dispatch(clearRecentlyViewed());
  store.dispatch(clearSearchHistory());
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
  startAppListening({
    predicate: (_action, state, previous) => Boolean(previous.auth.user) && !state.auth.user,
    effect: () => clearAccountData(),
  });
}

export async function logout() {
  try {
    await authService.logout();
  } catch {
    // Signing out locally must work offline; the server session simply expires.
  }
  store.dispatch(clearSession());
}
