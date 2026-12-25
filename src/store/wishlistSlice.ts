import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import type { ProductSummary, WishlistItem } from '@/types';

import type { AppThunk, RootState } from './types';

export function toWishlistItem(product: ProductSummary): WishlistItem {
  return {
    productId: product.id,
    title: product.title,
    brand: product.brand,
    image: product.thumbnail,
    price: product.price,
    mrp: product.mrp,
    discountPercent: product.discountPercent,
    rating: product.rating,
    ratingCount: product.ratingCount,
    stock: product.stock,
    hasVariants: product.hasVariants,
    gstRate: product.gstRate,
    addedAt: Date.now(),
  };
}

export interface WishlistState {
  items: WishlistItem[];
}

const initialState: WishlistState = { items: [] };

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState,
  reducers: {
    /** Adds an item (keeps newest first). Also used to undo a removal. */
    addToWishlist: (state, { payload }: PayloadAction<WishlistItem>) => {
      if (state.items.some((item) => item.productId === payload.productId)) return;
      state.items = [payload, ...state.items].sort((a, b) => b.addedAt - a.addedAt);
    },
    removeWishlistItem: (state, { payload: productId }: PayloadAction<string>) => {
      state.items = state.items.filter((item) => item.productId !== productId);
    },
    replaceWishlist: (state, { payload }: PayloadAction<WishlistItem[]>) => {
      state.items = payload;
    },
    clearWishlist: () => initialState,
    hydrateWishlist: (state, { payload }: PayloadAction<Partial<WishlistState>>) => ({ ...state, ...payload }),
  },
});

export const { addToWishlist, removeWishlistItem, replaceWishlist, clearWishlist, hydrateWishlist } =
  wishlistSlice.actions;
export const wishlistReducer = wishlistSlice.reducer;

/** Removes a product and returns its item, so the caller can offer undo. */
export const removeFromWishlist =
  (productId: string): AppThunk<WishlistItem | undefined> =>
  (dispatch, getState) => {
    const removed = getState().wishlist.items.find((item) => item.productId === productId);
    if (removed) dispatch(removeWishlistItem(productId));
    return removed;
  };

export const selectWishlistItems = (state: RootState) => state.wishlist.items;
export const selectWishlistCount = (state: RootState) => state.wishlist.items.length;
/** Selector factory: `useAppSelector(selectIsWishlisted(id))`. */
export const selectIsWishlisted = (productId: string) => (state: RootState) =>
  state.wishlist.items.some((item) => item.productId === productId);
