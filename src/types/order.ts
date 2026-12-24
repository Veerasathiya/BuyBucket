import type { Address } from './address';
import type { DeliveryMethodId, PriceBreakdown, SelectedVariantInfo } from './cart';
import type { PaymentMethodType } from './payment';
import type { SelectedVariants } from './product';

export type OrderStatus =
  | 'pending_payment'
  | 'payment_failed'
  | 'confirmed'
  | 'packed'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'return_requested'
  | 'returned';

export type PaymentStatus =
  | 'pending'
  | 'paid'
  | 'failed'
  | 'cod_pending'
  | 'refund_initiated'
  | 'refunded'
  /** Cash on delivery order cancelled before delivery: nothing was charged. */
  | 'void';

export interface OrderItem {
  id: string;
  productId: string;
  title: string;
  brand: string;
  image: string;
  price: number;
  mrp: number;
  quantity: number;
  variants: SelectedVariantInfo[];
  returnDays: number;
}

export interface TrackingEvent {
  status: OrderStatus;
  title: string;
  description: string;
  location?: string;
  /** ISO time the step happened; null when it has not happened yet. */
  timestamp: string | null;
  /** ISO time the step is expected, for upcoming steps. */
  expectedAt?: string;
}

export interface OrderPayment {
  method: PaymentMethodType;
  status: PaymentStatus;
  label: string;
  transactionId?: string;
  paidAt?: string;
}

export interface OrderCancellation {
  reason: string;
  comment?: string;
  cancelledAt: string;
}

export type RefundMethod = 'original' | 'wallet';

export interface OrderReturn {
  itemIds: string[];
  reason: string;
  comment?: string;
  refundMethod: RefundMethod;
  refundAmount: number;
  requestedAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  items: OrderItem[];
  address: Address;
  deliveryMethod: DeliveryMethodId;
  pricing: PriceBreakdown;
  payment: OrderPayment;
  placedAt: string;
  expectedDelivery: string;
  deliveredAt?: string;
  timeline: TrackingEvent[];
  shipment?: { courier: string; trackingNumber: string };
  cancellation?: OrderCancellation;
  returnRequest?: OrderReturn;
  canCancel: boolean;
  canReturn: boolean;
  returnWindowEndsAt?: string;
}

export type OrderFilter = 'all' | 'active' | 'delivered' | 'cancelled' | 'returns';

export interface PlaceOrderItemInput {
  productId: string;
  quantity: number;
  variants: SelectedVariants;
}

export interface PlaceOrderInput {
  items: PlaceOrderItemInput[];
  addressId: string;
  deliveryMethod: DeliveryMethodId;
  couponCode?: string;
  paymentMethod: PaymentMethodType;
}

export interface CancelOrderInput {
  reason: string;
  comment?: string;
}

export interface ReturnRequestInput {
  itemIds: string[];
  reason: string;
  comment?: string;
  refundMethod: RefundMethod;
}
