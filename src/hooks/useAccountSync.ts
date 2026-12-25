import { useEffect } from 'react';

import { cartService, wishlistService } from '@/services/cart.service';
import { replaceCartItems, replaceWishlist, startAppListening, store, useAppSelector } from '@/store';
import type { CartItem, WishlistItem } from '@/types';

const PUSH_DELAY_MS = 800;

function mergeCart(local: CartItem[], remote: CartItem[]): CartItem[] {
  const keys = new Set(local.map((item) => item.key));
  return [...local, ...remote.filter((item) => !keys.has(item.key))].sort((a, b) => b.addedAt - a.addedAt);
}

function mergeWishlist(local: WishlistItem[], remote: WishlistItem[]): WishlistItem[] {
  const ids = new Set(local.map((item) => item.productId));
  return [...local, ...remote.filter((item) => !ids.has(item.productId))].sort((a, b) => b.addedAt - a.addedAt);
}

/**
 * Keeps the device cart and wishlist in sync with the signed-in account:
 * pulls and merges the server copy when a session starts, then pushes local changes
 * (debounced). The device copy works offline and is the source of truth.
 */
export function useAccountSync() {
  const userId = useAppSelector((state) => state.auth.user?.id);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    let ready = false;
    let cartTimer: ReturnType<typeof setTimeout> | undefined;
    let wishlistTimer: ReturnType<typeof setTimeout> | undefined;

    const pushCart = () => {
      const state = store.getState();
      if (!state.auth.user) return;
      cartService.syncCart(state.cart.items).catch(() => {});
    };
    const pushWishlist = () => {
      const state = store.getState();
      if (!state.auth.user) return;
      wishlistService.syncWishlist(state.wishlist.items).catch(() => {});
    };

    (async () => {
      try {
        const [remoteCart, remoteWishlist] = await Promise.all([cartService.getCart(), wishlistService.getWishlist()]);
        if (cancelled) return;
        const { cart, wishlist } = store.getState();
        store.dispatch(replaceCartItems(mergeCart(cart.items, remoteCart.items)));
        store.dispatch(replaceWishlist(mergeWishlist(wishlist.items, remoteWishlist.items)));
      } catch {
        // Offline: keep the device copy and push it on the next change.
      }
      if (cancelled) return;
      ready = true;
      pushCart();
      pushWishlist();
    })();

    const unsubscribeCart = startAppListening({
      predicate: (_action, state, previous) => ready && state.cart.items !== previous.cart.items,
      effect: () => {
        clearTimeout(cartTimer);
        cartTimer = setTimeout(pushCart, PUSH_DELAY_MS);
      },
    });
    const unsubscribeWishlist = startAppListening({
      predicate: (_action, state, previous) => ready && state.wishlist.items !== previous.wishlist.items,
      effect: () => {
        clearTimeout(wishlistTimer);
        wishlistTimer = setTimeout(pushWishlist, PUSH_DELAY_MS);
      },
    });

    return () => {
      cancelled = true;
      clearTimeout(cartTimer);
      clearTimeout(wishlistTimer);
      unsubscribeCart();
      unsubscribeWishlist();
    };
  }, [userId]);
}
