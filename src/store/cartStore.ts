import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { COMMERCE } from '@/constants/commerce';
import type { CartItem, CheckoutLine, Coupon, SelectedVariantInfo } from '@/types';
import { appStorage, STORAGE_KEYS } from '@/utils/storage';

export function buildCartKey(productId: string, variants: SelectedVariantInfo[]): string {
  const suffix = variants
    .map((variant) => `${variant.groupId}:${variant.optionId}`)
    .sort()
    .join('|');
  return suffix ? `${productId}::${suffix}` : productId;
}

export type AddToCartResult = 'added' | 'updated' | 'limit_reached';

interface CartState {
  items: CartItem[];
  coupon: Coupon | null;
  addItem: (line: CheckoutLine, stock: number) => AddToCartResult;
  setQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => CartItem | undefined;
  restoreItem: (item: CartItem) => void;
  replaceItems: (items: CartItem[]) => void;
  applyCoupon: (coupon: Coupon) => void;
  removeCoupon: () => void;
  clear: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      coupon: null,

      addItem: (line, stock) => {
        const key = buildCartKey(line.productId, line.variants);
        const maxQuantity = Math.max(1, Math.min(stock, COMMERCE.maxQuantityPerItem));
        const existing = get().items.find((item) => item.key === key);

        if (existing) {
          if (existing.quantity >= maxQuantity) return 'limit_reached';
          const quantity = Math.min(existing.quantity + line.quantity, maxQuantity);
          set({
            items: get().items.map((item) =>
              item.key === key ? { ...item, ...line, quantity, maxQuantity } : item
            ),
          });
          return 'updated';
        }

        const item: CartItem = {
          ...line,
          key,
          maxQuantity,
          quantity: Math.min(line.quantity, maxQuantity),
          addedAt: Date.now(),
        };
        set({ items: [item, ...get().items] });
        return 'added';
      },

      setQuantity: (key, quantity) =>
        set({
          items: get().items.map((item) =>
            item.key === key ? { ...item, quantity: Math.max(1, Math.min(quantity, item.maxQuantity)) } : item
          ),
        }),

      removeItem: (key) => {
        const removed = get().items.find((item) => item.key === key);
        const items = get().items.filter((item) => item.key !== key);
        set({ items, coupon: items.length === 0 ? null : get().coupon });
        return removed;
      },

      restoreItem: (item) => {
        if (get().items.some((existing) => existing.key === item.key)) return;
        set({ items: [...get().items, item].sort((a, b) => b.addedAt - a.addedAt) });
      },

      replaceItems: (items) => set({ items }),
      applyCoupon: (coupon) => set({ coupon }),
      removeCoupon: () => set({ coupon: null }),
      clear: () => set({ items: [], coupon: null }),
    }),
    {
      name: STORAGE_KEYS.cart,
      storage: appStorage,
      version: 1,
      partialize: ({ items, coupon }) => ({ items, coupon }),
    }
  )
);

export const selectCartCount = (state: CartState) =>
  state.items.reduce((count, item) => count + item.quantity, 0);
