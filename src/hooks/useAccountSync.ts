import { useEffect } from 'react';

import { cartService, wishlistService } from '@/services/cart.service';
import { useAuthStore } from '@/store/authStore';
import { useCartStore } from '@/store/cartStore';
import { useWishlistStore } from '@/store/wishlistStore';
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
  const userId = useAuthStore((state) => state.user?.id);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    let ready = false;
    let cartTimer: ReturnType<typeof setTimeout> | undefined;
    let wishlistTimer: ReturnType<typeof setTimeout> | undefined;

    const pushCart = () => {
      if (!useAuthStore.getState().user) return;
      cartService.syncCart(useCartStore.getState().items).catch(() => {});
    };
    const pushWishlist = () => {
      if (!useAuthStore.getState().user) return;
      wishlistService.syncWishlist(useWishlistStore.getState().items).catch(() => {});
    };

    (async () => {
      try {
        const [remoteCart, remoteWishlist] = await Promise.all([cartService.getCart(), wishlistService.getWishlist()]);
        if (cancelled) return;
        const cart = useCartStore.getState();
        cart.replaceItems(mergeCart(cart.items, remoteCart.items));
        const wishlist = useWishlistStore.getState();
        wishlist.replaceItems(mergeWishlist(wishlist.items, remoteWishlist.items));
      } catch {
        // Offline: keep the device copy and push it on the next change.
      }
      if (cancelled) return;
      ready = true;
      pushCart();
      pushWishlist();
    })();

    const unsubscribeCart = useCartStore.subscribe((state, previous) => {
      if (!ready || state.items === previous.items) return;
      clearTimeout(cartTimer);
      cartTimer = setTimeout(pushCart, PUSH_DELAY_MS);
    });
    const unsubscribeWishlist = useWishlistStore.subscribe((state, previous) => {
      if (!ready || state.items === previous.items) return;
      clearTimeout(wishlistTimer);
      wishlistTimer = setTimeout(pushWishlist, PUSH_DELAY_MS);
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
