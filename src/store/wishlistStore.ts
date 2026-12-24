import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { ProductSummary, WishlistItem } from '@/types';
import { appStorage, STORAGE_KEYS } from '@/utils/storage';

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

interface WishlistState {
  items: WishlistItem[];
  /** Adds or removes the product. Returns true when the product is now wishlisted. */
  toggle: (product: ProductSummary) => boolean;
  add: (item: WishlistItem) => void;
  remove: (productId: string) => WishlistItem | undefined;
  replaceItems: (items: WishlistItem[]) => void;
  clear: () => void;
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      toggle: (product) => {
        const exists = get().items.some((item) => item.productId === product.id);
        if (exists) {
          set({ items: get().items.filter((item) => item.productId !== product.id) });
          return false;
        }
        set({ items: [toWishlistItem(product), ...get().items] });
        return true;
      },
      add: (item) => {
        if (get().items.some((existing) => existing.productId === item.productId)) return;
        set({ items: [item, ...get().items].sort((a, b) => b.addedAt - a.addedAt) });
      },
      remove: (productId) => {
        const removed = get().items.find((item) => item.productId === productId);
        set({ items: get().items.filter((item) => item.productId !== productId) });
        return removed;
      },
      replaceItems: (items) => set({ items }),
      clear: () => set({ items: [] }),
    }),
    {
      name: STORAGE_KEYS.wishlist,
      storage: appStorage,
      version: 1,
      partialize: ({ items }) => ({ items }),
    }
  )
);

/** Selector factory: `useWishlistStore(selectIsWishlisted(id))`. */
export const selectIsWishlisted = (productId: string) => (state: WishlistState) =>
  state.items.some((item) => item.productId === productId);
