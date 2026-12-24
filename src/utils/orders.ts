import type { BadgeTone } from '@/components/ui/Badge';
import type { IconName, Order, OrderFilter, OrderStatus, PaymentStatus } from '@/types';

import { formatDate, formatPrice } from './format';

export const ORDER_STATUS_META: Record<OrderStatus, { label: string; tone: BadgeTone; icon: IconName }> = {
  pending_payment: { label: 'Payment pending', tone: 'warning', icon: 'time-outline' },
  payment_failed: { label: 'Payment failed', tone: 'danger', icon: 'alert-circle-outline' },
  confirmed: { label: 'Confirmed', tone: 'primary', icon: 'checkmark-circle-outline' },
  packed: { label: 'Packed', tone: 'primary', icon: 'cube-outline' },
  shipped: { label: 'Shipped', tone: 'info', icon: 'airplane-outline' },
  out_for_delivery: { label: 'Out for delivery', tone: 'info', icon: 'bicycle-outline' },
  delivered: { label: 'Delivered', tone: 'success', icon: 'checkmark-done-circle-outline' },
  cancelled: { label: 'Cancelled', tone: 'neutral', icon: 'close-circle-outline' },
  return_requested: { label: 'Return requested', tone: 'warning', icon: 'return-up-back-outline' },
  returned: { label: 'Returned', tone: 'neutral', icon: 'return-down-back-outline' },
};

export const PAYMENT_STATUS_META: Record<PaymentStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: 'Awaiting payment', tone: 'warning' },
  paid: { label: 'Paid', tone: 'success' },
  failed: { label: 'Failed', tone: 'danger' },
  cod_pending: { label: 'Pay on delivery', tone: 'info' },
  refund_initiated: { label: 'Refund initiated', tone: 'warning' },
  refunded: { label: 'Refunded', tone: 'success' },
  void: { label: 'Not charged', tone: 'neutral' },
};

export const ORDER_FILTERS: { value: OrderFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'returns', label: 'Returns' },
];

export function isAwaitingPayment(order: Pick<Order, 'status'>): boolean {
  return order.status === 'pending_payment' || order.status === 'payment_failed';
}

export function isInTransit(order: Pick<Order, 'status'>): boolean {
  return ['confirmed', 'packed', 'shipped', 'out_for_delivery'].includes(order.status);
}

/** One-line summary shown under the status badge. */
export function orderHeadline(order: Order): string {
  switch (order.status) {
    case 'pending_payment':
      return 'Complete the payment to confirm this order';
    case 'payment_failed':
      return 'Payment failed · retry within 24 hours';
    case 'out_for_delivery':
      return 'Arriving today';
    case 'confirmed':
    case 'packed':
    case 'shipped':
      return `Arriving by ${formatDate(order.expectedDelivery, 'short')}`;
    case 'delivered':
      return `Delivered on ${formatDate(order.deliveredAt ?? order.expectedDelivery, 'short')}`;
    case 'cancelled':
      return `Cancelled on ${formatDate(order.cancellation?.cancelledAt ?? order.placedAt, 'short')}`;
    case 'return_requested':
      return 'Return requested · pickup within 2 days';
    case 'returned':
      return order.payment.status === 'refunded' ? 'Returned · refund credited' : 'Returned · refund initiated';
  }
}

/** Invoices exist once an order is confirmed and something was (or will be) charged. */
export function canDownloadInvoice(order: Order): boolean {
  return !isAwaitingPayment(order) && order.payment.status !== 'void';
}

/** Mirrors the backend rule: the items' share of the amount paid, excluding delivery. */
export function estimateRefund(order: Order, itemIds: string[]): number {
  const value = order.items
    .filter((item) => itemIds.includes(item.id))
    .reduce((sum, item) => sum + item.price * item.quantity, 0);
  if (order.pricing.subtotal <= 0) return 0;
  const paidForItems = order.pricing.total - order.pricing.deliveryFee;
  return Math.round((value / order.pricing.subtotal) * paidForItems);
}

/** Text for the refund line of a cancelled or returned order. */
export function refundSummary(order: Order): string | null {
  const amount = order.returnRequest ? order.returnRequest.refundAmount : order.pricing.total;
  if (order.payment.status === 'refund_initiated') return `Refund of ${formatPrice(amount)} initiated`;
  if (order.payment.status === 'refunded') return `Refund of ${formatPrice(amount)} credited`;
  return null;
}
