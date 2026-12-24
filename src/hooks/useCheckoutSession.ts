import { useAddresses } from '@/hooks/queries/account';
import { useDeliveryEstimate } from '@/hooks/queries/catalog';
import { useCoarseNow } from '@/hooks/useNow';
import { useCartStore } from '@/store/cartStore';
import { useCheckoutStore, type CheckoutSource } from '@/store/checkoutStore';
import type { Address, CartItem, DeliveryMethodId } from '@/types';
import { isSameDayAvailable } from '@/utils/delivery';
import { calculatePriceBreakdown } from '@/utils/pricing';

const EMPTY: CartItem[] = [];

/** The chosen address if it still exists, else the default one, else the first. */
function resolveAddress(addresses: Address[] | undefined, selectedId: string | null): Address | null {
  if (!addresses || addresses.length === 0) return null;
  return (
    addresses.find((address) => address.id === selectedId) ??
    addresses.find((address) => address.isDefault) ??
    addresses[0]
  );
}

/**
 * Everything checkout and payment need: the lines being bought (cart or buy-now item), the coupon,
 * the delivery address and method, and the resulting price breakdown.
 */
export function useCheckoutSession() {
  const now = useCoarseNow();
  const storedSource = useCheckoutStore((state) => state.source);
  const buyNowItem = useCheckoutStore((state) => state.buyNowItem);
  const buyNowCoupon = useCheckoutStore((state) => state.buyNowCoupon);
  const chosenMethod = useCheckoutStore((state) => state.deliveryMethod);
  const selectedAddressId = useCheckoutStore((state) => state.selectedAddressId);
  const cartItems = useCartStore((state) => state.items);
  const cartCoupon = useCartStore((state) => state.coupon);

  const source: CheckoutSource = storedSource === 'buy_now' && buyNowItem ? 'buy_now' : 'cart';
  const lines = source === 'buy_now' && buyNowItem ? [buyNowItem] : cartItems.length ? cartItems : EMPTY;
  const coupon = source === 'buy_now' ? buyNowCoupon : cartCoupon;

  const addresses = useAddresses();
  const address = resolveAddress(addresses.data, selectedAddressId);
  const estimate = useDeliveryEstimate(address?.pincode);
  const sameDayAvailable = isSameDayAvailable(estimate.data);
  // A remembered same-day choice falls back to standard where same-day is not offered.
  const deliveryMethod: DeliveryMethodId =
    chosenMethod === 'same_day' && estimate.data && !sameDayAvailable ? 'standard' : chosenMethod;

  const breakdown = calculatePriceBreakdown({ lines, coupon, deliveryMethod, now });

  return {
    now,
    source,
    lines,
    coupon,
    addresses,
    address,
    estimate,
    sameDayAvailable,
    deliveryMethod,
    breakdown,
  };
}
