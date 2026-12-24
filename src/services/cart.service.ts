import type { CartItem, Coupon, WishlistItem } from '@/types';

import { http } from './api/client';
import { ENDPOINTS } from './api/endpoints';

export const cartService = {
  getCart: () => http.get<{ items: CartItem[] }>(ENDPOINTS.cart),

  /** Replaces the server-side cart with the device cart (last write wins). */
  syncCart: (items: CartItem[]) => http.put<{ items: CartItem[] }>(ENDPOINTS.cart, { items }),

  getCoupons: () => http.get<Coupon[]>(ENDPOINTS.coupons.list),

  /** Checks a coupon code server-side; throws ApiError (422) when it is invalid. */
  validateCoupon: (code: string, subtotal: number) =>
    http.post<Coupon>(ENDPOINTS.coupons.validate, { code: code.trim().toUpperCase(), subtotal }),
};

export const wishlistService = {
  getWishlist: () => http.get<{ items: WishlistItem[] }>(ENDPOINTS.wishlist),
  syncWishlist: (items: WishlistItem[]) => http.put<{ items: WishlistItem[] }>(ENDPOINTS.wishlist, { items }),
};
