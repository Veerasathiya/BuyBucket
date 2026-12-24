import { useAuthStore } from './authStore';
import { useCartStore } from './cartStore';
import { useCheckoutStore } from './checkoutStore';
import { useRecentlyViewedStore, useSearchHistoryStore } from './historyStore';
import { usePreferencesStore } from './preferencesStore';
import { useWishlistStore } from './wishlistStore';

export { selectIsAuthenticated, useAuthStore } from './authStore';
export { buildCartKey, selectCartCount, useCartStore } from './cartStore';
export type { AddToCartResult } from './cartStore';
export { useCheckoutStore } from './checkoutStore';
export type { CheckoutSource } from './checkoutStore';
export { useRecentlyViewedStore, useSearchHistoryStore } from './historyStore';
export { usePreferencesStore } from './preferencesStore';
export { selectIsWishlisted, toWishlistItem, useWishlistStore } from './wishlistStore';

/** Every store persisted to device storage. Used to wait for hydration on launch. */
export const PERSISTED_STORES = [
  useAuthStore,
  useCartStore,
  useCheckoutStore,
  usePreferencesStore,
  useRecentlyViewedStore,
  useSearchHistoryStore,
  useWishlistStore,
] as const;
