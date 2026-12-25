import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import { COMMERCE } from '@/constants/commerce';
import type { CartItem, CheckoutLine, Coupon, SelectedVariantInfo } from '@/types';

import type { AppThunk, RootState } from './types';

export function buildCartKey(productId: string, variants: SelectedVariantInfo[]): string {
  const suffix = variants
    .map((variant) => `${variant.groupId}:${variant.optionId}`)
    .sort()
    .join('|');
  return suffix ? `${productId}::${suffix}` : productId;
}

export type AddToCartResult = 'added' | 'updated' | 'limit_reached';

export interface CartState {
  items: CartItem[];
  coupon: Coupon | null;
}

const initialState: CartState = { items: [], coupon: null };

const byNewest = (a: CartItem, b: CartItem) => b.addedAt - a.addedAt;

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    /** Inserts a new line or replaces the line with the same key. Use the `addToCart` thunk. */
    upsertItem: (state, { payload }: PayloadAction<CartItem>) => {
      const index = state.items.findIndex((item) => item.key === payload.key);
      if (index === -1) state.items.unshift(payload);
      else state.items[index] = payload;
    },
    setCartQuantity: (state, { payload }: PayloadAction<{ key: string; quantity: number }>) => {
      const item = state.items.find((candidate) => candidate.key === payload.key);
      if (item) item.quantity = Math.max(1, Math.min(payload.quantity, item.maxQuantity));
    },
    /** Removes a line; the coupon goes too once the cart is empty. Use `removeFromCart` for undo. */
    removeCartItem: (state, { payload: key }: PayloadAction<string>) => {
      state.items = state.items.filter((item) => item.key !== key);
      if (state.items.length === 0) state.coupon = null;
    },
    /** Puts back a removed line in its original position (undo). */
    restoreCartItem: (state, { payload }: PayloadAction<CartItem>) => {
      if (state.items.some((item) => item.key === payload.key)) return;
      state.items = [...state.items, payload].sort(byNewest);
    },
    replaceCartItems: (state, { payload }: PayloadAction<CartItem[]>) => {
      state.items = payload;
    },
    applyCartCoupon: (state, { payload }: PayloadAction<Coupon>) => {
      state.coupon = payload;
    },
    removeCartCoupon: (state) => {
      state.coupon = null;
    },
    clearCart: () => initialState,
    hydrateCart: (state, { payload }: PayloadAction<Partial<CartState>>) => ({ ...state, ...payload }),
  },
});

export const {
  setCartQuantity,
  removeCartItem,
  restoreCartItem,
  replaceCartItems,
  applyCartCoupon,
  removeCartCoupon,
  clearCart,
  hydrateCart,
} = cartSlice.actions;
export const cartReducer = cartSlice.reducer;

/**
 * Adds a line to the cart, merging it with an identical line (same product and variants).
 * Quantities are capped by stock and the per-item limit.
 */
export const addToCart =
  (line: CheckoutLine, stock: number): AppThunk<AddToCartResult> =>
  (dispatch, getState) => {
    const key = buildCartKey(line.productId, line.variants);
    const maxQuantity = Math.max(1, Math.min(stock, COMMERCE.maxQuantityPerItem));
    const existing = getState().cart.items.find((item) => item.key === key);

    if (existing) {
      if (existing.quantity >= maxQuantity) return 'limit_reached';
      const quantity = Math.min(existing.quantity + line.quantity, maxQuantity);
      dispatch(cartSlice.actions.upsertItem({ ...existing, ...line, key, quantity, maxQuantity }));
      return 'updated';
    }

    dispatch(
      cartSlice.actions.upsertItem({
        ...line,
        key,
        maxQuantity,
        quantity: Math.min(line.quantity, maxQuantity),
        addedAt: Date.now(),
      })
    );
    return 'added';
  };

/** Removes a line and returns it, so the caller can offer undo. */
export const removeFromCart =
  (key: string): AppThunk<CartItem | undefined> =>
  (dispatch, getState) => {
    const removed = getState().cart.items.find((item) => item.key === key);
    if (removed) dispatch(removeCartItem(key));
    return removed;
  };

export const selectCartItems = (state: RootState) => state.cart.items;
export const selectCartCoupon = (state: RootState) => state.cart.coupon;
export const selectCartCount = (state: RootState) =>
  state.cart.items.reduce((count, item) => count + item.quantity, 0);
