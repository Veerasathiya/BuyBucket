import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { CartItem, Coupon, DeliveryMethodId } from '@/types';
import { appStorage, STORAGE_KEYS } from '@/utils/storage';

export type CheckoutSource = 'cart' | 'buy_now';

interface CheckoutState {
  /** Address chosen for delivery. Persisted so the next checkout starts with it. */
  selectedAddressId: string | null;
  deliveryMethod: DeliveryMethodId;
  /** Item bought directly from a product page; it bypasses (and keeps) the cart. */
  buyNowItem: CartItem | null;
  /** Coupon applied to the buy-now item (the cart keeps its own coupon). */
  buyNowCoupon: Coupon | null;
  source: CheckoutSource;
  /**
   * Order created by the current checkout whose payment has not succeeded yet. A retry pays this
   * order instead of creating a duplicate, and the cart is cleared only once it is paid.
   */
  activeOrderId: string | null;
  selectAddress: (addressId: string | null) => void;
  setDeliveryMethod: (method: DeliveryMethodId) => void;
  startCartCheckout: () => void;
  /** Starts a checkout for a single item straight from the product page. */
  startBuyNow: (item: Omit<CartItem, 'addedAt'>) => void;
  setBuyNowQuantity: (quantity: number) => void;
  setBuyNowCoupon: (coupon: Coupon | null) => void;
  setActiveOrderId: (orderId: string | null) => void;
  /** Called after a successful payment. */
  completeCheckout: () => void;
  reset: () => void;
}

export const useCheckoutStore = create<CheckoutState>()(
  persist(
    (set, get) => ({
      selectedAddressId: null,
      deliveryMethod: 'standard',
      buyNowItem: null,
      buyNowCoupon: null,
      source: 'cart',
      activeOrderId: null,
      selectAddress: (selectedAddressId) => set({ selectedAddressId }),
      setDeliveryMethod: (deliveryMethod) => set({ deliveryMethod }),
      startCartCheckout: () => set({ source: 'cart', buyNowItem: null, buyNowCoupon: null, activeOrderId: null }),
      startBuyNow: (item) =>
        set({ source: 'buy_now', buyNowItem: { ...item, addedAt: Date.now() }, buyNowCoupon: null, activeOrderId: null }),
      setBuyNowQuantity: (quantity) => {
        const item = get().buyNowItem;
        if (!item) return;
        set({ buyNowItem: { ...item, quantity: Math.max(1, Math.min(quantity, item.maxQuantity)) } });
      },
      setBuyNowCoupon: (buyNowCoupon) => set({ buyNowCoupon }),
      setActiveOrderId: (activeOrderId) => set({ activeOrderId }),
      completeCheckout: () => set({ source: 'cart', buyNowItem: null, buyNowCoupon: null, activeOrderId: null }),
      reset: () =>
        set({
          selectedAddressId: null,
          deliveryMethod: 'standard',
          buyNowItem: null,
          buyNowCoupon: null,
          source: 'cart',
          activeOrderId: null,
        }),
    }),
    {
      name: STORAGE_KEYS.checkout,
      storage: appStorage,
      version: 1,
      partialize: ({ selectedAddressId, deliveryMethod }) => ({ selectedAddressId, deliveryMethod }),
    }
  )
);
