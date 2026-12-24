import { COMMERCE, getDeliveryMethod } from '@/constants/commerce';
import type { CheckoutLine, Coupon, DeliveryMethodId, PriceBreakdown } from '@/types';

import { formatPrice } from './format';

export interface CouponEvaluation {
  applicable: boolean;
  discount: number;
  freeDelivery: boolean;
  message?: string;
}

/** Applies a coupon's rules to an item subtotal. Shared by the cart UI and the backend mock. */
export function evaluateCoupon(coupon: Coupon, subtotal: number, now: number = Date.now()): CouponEvaluation {
  if (new Date(coupon.expiresAt).getTime() < now) {
    return { applicable: false, discount: 0, freeDelivery: false, message: 'This coupon has expired' };
  }
  if (subtotal < coupon.minOrderValue) {
    const shortBy = coupon.minOrderValue - subtotal;
    return {
      applicable: false,
      discount: 0,
      freeDelivery: false,
      message: `Add items worth ${formatPrice(shortBy)} more to use ${coupon.code}`,
    };
  }
  if (coupon.type === 'free_delivery') {
    return { applicable: true, discount: 0, freeDelivery: true };
  }
  const raw = coupon.type === 'percent' ? (subtotal * coupon.value) / 100 : coupon.value;
  const capped = coupon.maxDiscount ? Math.min(raw, coupon.maxDiscount) : raw;
  return { applicable: true, discount: Math.round(Math.min(capped, subtotal)), freeDelivery: false };
}

interface PriceInput {
  lines: Pick<CheckoutLine, 'price' | 'mrp' | 'quantity' | 'gstRate'>[];
  coupon?: Coupon | null;
  deliveryMethod?: DeliveryMethodId;
  now?: number;
}

/**
 * Calculates the full order price breakdown.
 *
 * Rules:
 * - Item prices exclude GST; GST is charged per item at its product's slab rate, on the
 *   price after the coupon discount (coupon discount is spread proportionally).
 * - Standard delivery is free at or above the free-delivery threshold; a free-delivery coupon
 *   waives any delivery fee.
 */
export function calculatePriceBreakdown({ lines, coupon, deliveryMethod = 'standard', now }: PriceInput): PriceBreakdown {
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const mrpTotal = lines.reduce((sum, line) => sum + Math.max(line.mrp, line.price) * line.quantity, 0);
  const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const productDiscount = Math.max(0, mrpTotal - subtotal);

  const couponResult = coupon && itemCount > 0 ? evaluateCoupon(coupon, subtotal, now) : null;
  const couponDiscount = couponResult?.discount ?? 0;
  const payableItems = Math.max(0, subtotal - couponDiscount);

  const method = getDeliveryMethod(deliveryMethod);
  const qualifiesForFree = method.freeAbove !== undefined && payableItems >= method.freeAbove;
  const deliveryFeeWaived = itemCount > 0 && (qualifiesForFree || Boolean(couponResult?.freeDelivery));
  const deliveryFee = itemCount === 0 || deliveryFeeWaived ? 0 : method.fee;

  const discountRatio = subtotal > 0 ? payableItems / subtotal : 0;
  const tax = Math.round(
    lines.reduce((sum, line) => sum + line.price * line.quantity * line.gstRate, 0) * discountRatio
  );

  const total = Math.round(payableItems + tax + deliveryFee);
  const amountForFreeDelivery =
    method.id === 'standard' && !deliveryFeeWaived && itemCount > 0
      ? Math.max(0, COMMERCE.freeDeliveryThreshold - payableItems)
      : 0;
  const waivedFee = deliveryFeeWaived ? method.fee : 0;

  return {
    itemCount,
    mrpTotal: Math.round(mrpTotal),
    subtotal: Math.round(subtotal),
    productDiscount: Math.round(productDiscount),
    couponCode: couponResult?.applicable ? coupon?.code : undefined,
    couponDiscount,
    couponMessage: couponResult && !couponResult.applicable ? couponResult.message : undefined,
    deliveryFee,
    deliveryFeeWaived,
    amountForFreeDelivery,
    tax,
    total,
    savings: Math.round(productDiscount + couponDiscount + waivedFee),
  };
}

export function discountPercent(price: number, mrp: number): number {
  return mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
}
