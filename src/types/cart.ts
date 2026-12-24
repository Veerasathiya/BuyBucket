export interface SelectedVariantInfo {
  groupId: string;
  groupName: string;
  optionId: string;
  label: string;
}

/** A purchasable line (cart item or buy-now item). Prices are per unit, in INR. */
export interface CheckoutLine {
  productId: string;
  title: string;
  brand: string;
  image: string;
  price: number;
  mrp: number;
  quantity: number;
  gstRate: number;
  variants: SelectedVariantInfo[];
}

export interface CartItem extends CheckoutLine {
  /** Unique per product + variant combination. */
  key: string;
  /** Highest quantity allowed (stock and per-order limits). */
  maxQuantity: number;
  addedAt: number;
}

export interface WishlistItem {
  productId: string;
  title: string;
  brand: string;
  image: string;
  price: number;
  mrp: number;
  discountPercent: number;
  rating: number;
  ratingCount: number;
  stock: number;
  hasVariants: boolean;
  gstRate: number;
  addedAt: number;
}

export type CouponType = 'percent' | 'flat' | 'free_delivery';

export interface Coupon {
  code: string;
  title: string;
  description: string;
  type: CouponType;
  /** Percentage (for `percent`) or amount in INR (for `flat`). */
  value: number;
  maxDiscount?: number;
  minOrderValue: number;
  expiresAt: string;
}

export type DeliveryMethodId = 'standard' | 'express' | 'same_day';

export interface DeliveryMethod {
  id: DeliveryMethodId;
  title: string;
  description: string;
  fee: number;
  /** Fee is waived when the payable item total reaches this amount. */
  freeAbove?: number;
  minDays: number;
  maxDays: number;
}

export interface PriceBreakdown {
  itemCount: number;
  /** Sum of MRP x quantity. */
  mrpTotal: number;
  /** Sum of selling price x quantity. */
  subtotal: number;
  /** MRP total minus subtotal. */
  productDiscount: number;
  couponCode?: string;
  couponDiscount: number;
  /** Explains why an applied coupon gives no discount (e.g. minimum not met). */
  couponMessage?: string;
  deliveryFee: number;
  deliveryFeeWaived: boolean;
  /** Extra item value needed for free standard delivery (0 when already free). */
  amountForFreeDelivery: number;
  tax: number;
  total: number;
  savings: number;
}
