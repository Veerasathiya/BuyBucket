/**
 * Order lifecycle for the mock backend.
 *
 * Orders are stored with the facts that happened (placement, payment, cancellation, return
 * request). Everything that depends on time — status, tracking timeline, payment/refund state,
 * cancel/return eligibility — is derived when the order is read, so orders progress
 * realistically while the app is in use: packed after ~3 h, shipped after ~18 h, out for
 * delivery on the morning of the delivery day and delivered that afternoon.
 */
import type {
  Address,
  Coupon,
  DeliveryMethodId,
  Order,
  OrderCancellation,
  OrderFilter,
  OrderItem,
  OrderPayment,
  OrderReturn,
  OrderStatus,
  PaymentMethodType,
  PaymentStatus,
  PriceBreakdown,
  Product,
  SelectedVariantInfo,
  TrackingEvent,
} from '@/types';
import { estimateDelivery } from '@/utils/delivery';
import { formatPrice } from '@/utils/format';
import { calculatePriceBreakdown } from '@/utils/pricing';
import { priceWithVariants } from '@/utils/product';

import { DAY, HOUR, lookupPincode } from './utils';

/** Unpaid orders are cancelled automatically after this long. */
export const UNPAID_ORDER_TTL = 24 * HOUR;
/** Time between a return request and the pickup (when the refund starts). */
const RETURN_PICKUP_DELAY = 2 * DAY;
/** Time for an initiated refund to settle. */
const REFUND_SETTLE_DELAY = DAY;

export type StoredPaymentState = 'awaiting' | 'failed' | 'paid' | 'cod';

export interface StoredPayment {
  method: PaymentMethodType;
  state: StoredPaymentState;
  label: string;
  transactionId?: string;
  paidAt?: string;
  failedAt?: string;
  failureReason?: string;
}

export interface StoredOrder {
  id: string;
  userId: string;
  orderNumber: string;
  items: OrderItem[];
  address: Address;
  deliveryMethod: DeliveryMethodId;
  pricing: PriceBreakdown;
  payment: StoredPayment;
  placedAt: string;
  /** Set when a COD order is placed or an online payment succeeds; fulfilment starts here. */
  confirmedAt?: string;
  /** Target delivery moment (ISO). */
  expectedDelivery: string;
  shipment: { courier: string; trackingNumber: string };
  /** Warehouse city used in tracking events. */
  originCity: string;
  cancellation?: OrderCancellation;
  returnRequest?: OrderReturn;
}

export const COURIERS = ['SwiftShip Couriers', 'BlueLine Logistics', 'Parcelwala Express', 'RapidRoute Logistics'];
export const WAREHOUSES = ['Bhiwandi', 'Gurugram', 'Hosakote', 'Hyderabad', 'Kolkata'];

/**
 * Delivery moment for a method: 3 PM on the expected day (same-day: within ~5 hours).
 * With a pincode, standard and express use that area's delivery speed (as shown at checkout).
 */
export function deliveryTarget(method: DeliveryMethodId, from: Date, pincode?: string): Date {
  const date = estimateDelivery(method, from, pincode ? lookupPincode(pincode).estimatedDays : undefined);
  if (method === 'same_day' && date.toDateString() === from.toDateString()) {
    return new Date(from.getTime() + 5 * HOUR);
  }
  date.setHours(method === 'same_day' ? 12 : 15, 0, 0, 0);
  return date;
}

function pad(value: number, length = 2) {
  return String(value).padStart(length, '0');
}

/** "BB26122210421" — prefix, date and a running sequence. */
export function createOrderNumber(sequence: number, at: Date): string {
  return `BB${pad(at.getFullYear() % 100)}${pad(at.getMonth() + 1)}${pad(at.getDate())}${pad(sequence, 5)}`;
}

export interface OrderDraftLine {
  item: OrderItem;
  gstRate: number;
}

/** Snapshot of a product line at purchase time (later catalog changes do not affect orders). */
export function buildOrderLine(
  product: Product,
  quantity: number,
  variants: SelectedVariantInfo[],
  priceDelta: number,
  id: string
): OrderDraftLine {
  const { price, mrp } = priceWithVariants(product, priceDelta);
  return {
    item: {
      id,
      productId: product.id,
      title: product.title,
      brand: product.brand,
      image: product.thumbnail,
      price,
      mrp,
      quantity,
      variants,
      returnDays: product.returnDays,
    },
    gstRate: product.gstRate,
  };
}

export interface OrderDraft {
  id: string;
  userId: string;
  orderNumber: string;
  lines: OrderDraftLine[];
  address: Address;
  deliveryMethod: DeliveryMethodId;
  coupon?: Coupon | null;
  payment: StoredPayment;
  placedAt: number;
  confirmedAt?: number;
  seed: number;
}

export function createStoredOrder(draft: OrderDraft): StoredOrder {
  const pricing = calculatePriceBreakdown({
    lines: draft.lines.map(({ item, gstRate }) => ({ price: item.price, mrp: item.mrp, quantity: item.quantity, gstRate })),
    coupon: draft.coupon,
    deliveryMethod: draft.deliveryMethod,
    now: draft.placedAt,
  });
  const start = new Date(draft.confirmedAt ?? draft.placedAt);
  return {
    id: draft.id,
    userId: draft.userId,
    orderNumber: draft.orderNumber,
    items: draft.lines.map((line) => line.item),
    address: { ...draft.address },
    deliveryMethod: draft.deliveryMethod,
    pricing,
    payment: draft.payment,
    placedAt: new Date(draft.placedAt).toISOString(),
    confirmedAt: draft.confirmedAt !== undefined ? new Date(draft.confirmedAt).toISOString() : undefined,
    expectedDelivery: deliveryTarget(draft.deliveryMethod, start, draft.address.pincode).toISOString(),
    shipment: {
      courier: COURIERS[draft.seed % COURIERS.length],
      trackingNumber: `SS${pad(Math.floor((draft.seed * 7919) % 1e10), 10)}`,
    },
    originCity: WAREHOUSES[draft.seed % WAREHOUSES.length],
  };
}

/** Marks an order as confirmed now and re-plans its delivery. */
export function confirmOrder(order: StoredOrder, at: number) {
  order.confirmedAt = new Date(at).toISOString();
  order.expectedDelivery = deliveryTarget(order.deliveryMethod, new Date(at), order.address.pincode).toISOString();
}

interface Schedule {
  confirmed: number;
  packed: number;
  shipped: number;
  out: number;
  delivered: number;
}

function scheduleFor(order: StoredOrder): Schedule | null {
  if (!order.confirmedAt) return null;
  const start = Date.parse(order.confirmedAt);
  const end = Math.max(Date.parse(order.expectedDelivery), start + 4 * HOUR);
  const span = end - start;
  const packed = start + Math.min(3 * HOUR, span * 0.1);
  const shipped = start + Math.min(18 * HOUR, span * 0.35);
  const out = Math.max(shipped + HOUR, end - 6.5 * HOUR);
  return { confirmed: start, packed, shipped, out, delivered: end };
}

/** Cancellation in effect, including the automatic one for orders left unpaid. */
function effectiveCancellation(order: StoredOrder, now: number): OrderCancellation | undefined {
  if (order.cancellation) return order.cancellation;
  const unpaid = order.payment.state === 'awaiting' || order.payment.state === 'failed';
  const expiresAt = Date.parse(order.placedAt) + UNPAID_ORDER_TTL;
  if (unpaid && now >= expiresAt) {
    return { reason: 'Payment was not completed', cancelledAt: new Date(expiresAt).toISOString() };
  }
  return undefined;
}

export function orderStatus(order: StoredOrder, now: number): OrderStatus {
  if (effectiveCancellation(order, now)) return 'cancelled';
  if (order.payment.state === 'awaiting') return 'pending_payment';
  if (order.payment.state === 'failed') return 'payment_failed';
  if (order.returnRequest) {
    return now >= Date.parse(order.returnRequest.requestedAt) + RETURN_PICKUP_DELAY ? 'returned' : 'return_requested';
  }
  const schedule = scheduleFor(order);
  if (!schedule) return 'pending_payment';
  if (now >= schedule.delivered) return 'delivered';
  if (now >= schedule.out) return 'out_for_delivery';
  if (now >= schedule.shipped) return 'shipped';
  if (now >= schedule.packed) return 'packed';
  return 'confirmed';
}

const ACTIVE_STATUSES: OrderStatus[] = [
  'pending_payment',
  'payment_failed',
  'confirmed',
  'packed',
  'shipped',
  'out_for_delivery',
];
const CANCELLABLE_STATUSES: OrderStatus[] = ['pending_payment', 'payment_failed', 'confirmed', 'packed'];

export function matchesFilter(status: OrderStatus, filter: OrderFilter): boolean {
  switch (filter) {
    case 'active':
      return ACTIVE_STATUSES.includes(status);
    case 'delivered':
      return status === 'delivered';
    case 'cancelled':
      return status === 'cancelled';
    case 'returns':
      return status === 'return_requested' || status === 'returned';
    default:
      return true;
  }
}

export function isItemReturnable(item: OrderItem, deliveredAt: number, now: number): boolean {
  return item.returnDays > 0 && now <= deliveredAt + item.returnDays * DAY;
}

/** Refund for returned items: their share of the amount paid, excluding the delivery fee. */
export function refundAmountFor(order: StoredOrder, itemIds: string[]): number {
  const value = order.items
    .filter((item) => itemIds.includes(item.id))
    .reduce((sum, item) => sum + item.price * item.quantity, 0);
  if (order.pricing.subtotal <= 0) return 0;
  const paidForItems = order.pricing.total - order.pricing.deliveryFee;
  return Math.round((value / order.pricing.subtotal) * paidForItems);
}

function refundState(startedAt: number, now: number): PaymentStatus {
  return now >= startedAt + REFUND_SETTLE_DELAY ? 'refunded' : 'refund_initiated';
}

function refundDestination(order: StoredOrder, method: 'original' | 'wallet'): string {
  if (method === 'wallet') return 'your BuyBucket Wallet';
  return order.payment.state === 'cod' ? 'your bank account' : order.payment.label;
}

/** Converts a stored order into the API representation at time `now`. */
export function presentOrder(order: StoredOrder, now: number): Order {
  const status = orderStatus(order, now);
  const cancellation = effectiveCancellation(order, now);
  const schedule = scheduleFor(order);
  const deliveredAt =
    schedule && (status === 'delivered' || status === 'return_requested' || status === 'returned')
      ? schedule.delivered
      : undefined;
  const pickupAt = order.returnRequest ? Date.parse(order.returnRequest.requestedAt) + RETURN_PICKUP_DELAY : undefined;

  /* ----------------------------- payment ----------------------------- */
  const { payment } = order;
  const collected = payment.state === 'paid' || (payment.state === 'cod' && deliveredAt !== undefined);
  let paymentStatus: PaymentStatus;
  if (!collected) {
    if (payment.state === 'failed') paymentStatus = 'failed';
    else if (cancellation) paymentStatus = 'void';
    else paymentStatus = payment.state === 'cod' ? 'cod_pending' : 'pending';
  } else if (cancellation) {
    paymentStatus = refundState(Date.parse(cancellation.cancelledAt), now);
  } else if (status === 'returned' && pickupAt !== undefined) {
    paymentStatus = refundState(pickupAt, now);
  } else {
    paymentStatus = 'paid';
  }
  const presentedPayment: OrderPayment = {
    method: payment.method,
    status: paymentStatus,
    label: payment.label,
    transactionId: payment.transactionId,
    paidAt: payment.state === 'cod' && deliveredAt ? new Date(deliveredAt).toISOString() : payment.paidAt,
  };

  /* ----------------------------- timeline ---------------------------- */
  const timeline: TrackingEvent[] = [];
  const iso = (time: number) => new Date(time).toISOString();

  if (!schedule) {
    timeline.push({
      status: 'pending_payment',
      title: 'Order placed',
      description: 'Waiting for your payment to be confirmed.',
      timestamp: order.placedAt,
    });
    if (payment.state === 'failed') {
      timeline.push({
        status: 'payment_failed',
        title: 'Payment failed',
        description: `${payment.failureReason ?? 'Your payment could not be completed.'} Retry within 24 hours to keep this order.`,
        timestamp: payment.failedAt ?? order.placedAt,
      });
    }
  } else {
    const steps: { status: OrderStatus; title: string; description: string; location?: string; at: number }[] = [
      {
        status: 'confirmed',
        title: 'Order confirmed',
        description:
          payment.state === 'cod'
            ? 'Your order has been placed. Pay when it is delivered.'
            : 'Payment received. Your order has been placed.',
        at: schedule.confirmed,
      },
      {
        status: 'packed',
        title: 'Packed',
        description: 'Your items have been quality checked and packed.',
        location: `${order.originCity} warehouse`,
        at: schedule.packed,
      },
      {
        status: 'shipped',
        title: 'Shipped',
        description: `Handed over to ${order.shipment.courier} · AWB ${order.shipment.trackingNumber}`,
        location: `${order.originCity} sorting hub`,
        at: schedule.shipped,
      },
      {
        status: 'out_for_delivery',
        title: 'Out for delivery',
        description: 'Our delivery partner is on the way to your address.',
        location: order.address.city,
        at: schedule.out,
      },
      {
        status: 'delivered',
        title: 'Delivered',
        description: `Delivered to ${order.address.fullName}.`,
        location: order.address.city,
        at: schedule.delivered,
      },
    ];
    const cutoff = cancellation ? Date.parse(cancellation.cancelledAt) : Infinity;
    for (const step of steps) {
      if (step.at > cutoff) break;
      const happened = step.at <= now;
      timeline.push({
        status: step.status,
        title: step.title,
        description: step.description,
        location: happened ? step.location : undefined,
        timestamp: happened ? iso(step.at) : null,
        expectedAt: happened ? undefined : iso(step.at),
      });
    }
  }

  if (cancellation) {
    const amount = formatPrice(order.pricing.total);
    let description = `Reason: ${cancellation.reason}.`;
    if (paymentStatus === 'refund_initiated') {
      description += ` Refund of ${amount} initiated to ${payment.label}. It usually reflects in 5-7 business days.`;
    } else if (paymentStatus === 'refunded') {
      description += ` Refund of ${amount} credited to ${payment.label}.`;
    } else {
      description += ' You were not charged for this order.';
    }
    timeline.push({ status: 'cancelled', title: 'Order cancelled', description, timestamp: cancellation.cancelledAt });
  }

  if (order.returnRequest && pickupAt !== undefined) {
    const request = order.returnRequest;
    const amount = formatPrice(request.refundAmount);
    const destination = refundDestination(order, request.refundMethod);
    timeline.push({
      status: 'return_requested',
      title: 'Return requested',
      description: `Reason: ${request.reason}. Pickup scheduled within 2 days.`,
      timestamp: request.requestedAt,
    });
    const pickedUp = now >= pickupAt;
    timeline.push({
      status: 'returned',
      title: pickedUp ? 'Returned · refund processed' : 'Pickup & refund',
      description: pickedUp
        ? `Item picked up. Refund of ${amount} ${paymentStatus === 'refunded' ? 'credited' : 'initiated'} to ${destination}.`
        : `Refund of ${amount} will be issued to ${destination} after pickup.`,
      timestamp: pickedUp ? iso(pickupAt) : null,
      expectedAt: pickedUp ? undefined : iso(pickupAt),
    });
  }

  /* --------------------------- eligibility --------------------------- */
  const returnableDays = Math.max(0, ...order.items.map((item) => item.returnDays));
  const returnWindowEndsAt = deliveredAt !== undefined && returnableDays > 0 ? deliveredAt + returnableDays * DAY : undefined;
  const canReturn =
    status === 'delivered' &&
    deliveredAt !== undefined &&
    order.items.some((item) => isItemReturnable(item, deliveredAt, now));
  const shipped = timeline.some((event) => event.status === 'shipped' && event.timestamp);

  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status,
    items: order.items,
    address: order.address,
    deliveryMethod: order.deliveryMethod,
    pricing: order.pricing,
    payment: presentedPayment,
    placedAt: order.placedAt,
    expectedDelivery: order.expectedDelivery,
    deliveredAt: deliveredAt !== undefined ? iso(deliveredAt) : undefined,
    timeline,
    shipment: shipped ? order.shipment : undefined,
    cancellation,
    returnRequest: order.returnRequest,
    canCancel: CANCELLABLE_STATUSES.includes(status),
    canReturn,
    returnWindowEndsAt: returnWindowEndsAt !== undefined ? iso(returnWindowEndsAt) : undefined,
  };
}
