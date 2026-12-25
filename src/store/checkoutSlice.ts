import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import type { CartItem, Coupon, DeliveryMethodId } from '@/types';

export type CheckoutSource = 'cart' | 'buy_now';

export interface CheckoutState {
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
}

const initialState: CheckoutState = {
  selectedAddressId: null,
  deliveryMethod: 'standard',
  buyNowItem: null,
  buyNowCoupon: null,
  source: 'cart',
  activeOrderId: null,
};

/** Ends the current checkout but keeps the shopper's address and delivery choice. */
function endCheckout(state: CheckoutState) {
  state.source = 'cart';
  state.buyNowItem = null;
  state.buyNowCoupon = null;
  state.activeOrderId = null;
}

const checkoutSlice = createSlice({
  name: 'checkout',
  initialState,
  reducers: {
    selectAddress: (state, { payload }: PayloadAction<string | null>) => {
      state.selectedAddressId = payload;
    },
    setDeliveryMethod: (state, { payload }: PayloadAction<DeliveryMethodId>) => {
      state.deliveryMethod = payload;
    },
    startCartCheckout: endCheckout,
    /** Starts a checkout for a single item straight from the product page. */
    startBuyNow: {
      reducer: (state, { payload }: PayloadAction<CartItem>) => {
        state.source = 'buy_now';
        state.buyNowItem = payload;
        state.buyNowCoupon = null;
        state.activeOrderId = null;
      },
      prepare: (item: Omit<CartItem, 'addedAt'>) => ({ payload: { ...item, addedAt: Date.now() } }),
    },
    setBuyNowQuantity: (state, { payload: quantity }: PayloadAction<number>) => {
      const item = state.buyNowItem;
      if (item) item.quantity = Math.max(1, Math.min(quantity, item.maxQuantity));
    },
    setBuyNowCoupon: (state, { payload }: PayloadAction<Coupon | null>) => {
      state.buyNowCoupon = payload;
    },
    setActiveOrderId: (state, { payload }: PayloadAction<string | null>) => {
      state.activeOrderId = payload;
    },
    /** Called after a successful payment. */
    completeCheckout: endCheckout,
    resetCheckout: () => initialState,
    hydrateCheckout: (state, { payload }: PayloadAction<Partial<CheckoutState>>) => ({ ...state, ...payload }),
  },
});

export const {
  selectAddress,
  setDeliveryMethod,
  startCartCheckout,
  startBuyNow,
  setBuyNowQuantity,
  setBuyNowCoupon,
  setActiveOrderId,
  completeCheckout,
  resetCheckout,
  hydrateCheckout,
} = checkoutSlice.actions;
export const checkoutReducer = checkoutSlice.reducer;
