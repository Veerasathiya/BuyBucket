import { COMMERCE, DELIVERY_METHODS } from '@/constants/commerce';
import { ENDPOINTS } from '@/services/api/endpoints';
import type {
  CardBrand,
  DeliveryMethodId,
  Order,
  OrderFilter,
  PaymentIntent,
  PaymentMethodType,
  PaymentProviderId,
  PaymentResult,
  PlaceOrderItemInput,
  SavedCard,
  SavedPaymentMethod,
  SavedUpi,
  UpiValidationResult,
} from '@/types';
import { formatDate, formatPrice } from '@/utils/format';
import { maxPurchasableQuantity, resolveVariants } from '@/utils/product';
import { createId } from '@/utils/random';
import { PATTERNS, cancelOrderSchema, returnRequestSchema } from '@/utils/validation';

import { findProduct, getCoupons } from '../catalog';
import { addNotification, getDb, requireUser, userData } from '../db';
import {
  buildOrderLine,
  confirmOrder,
  createOrderNumber,
  createStoredOrder,
  isItemReturnable,
  matchesFilter,
  orderStatus,
  presentOrder,
  refundAmountFor,
  type StoredOrder,
} from '../orders';
import { badRequest, notFound, requireString, route } from '../router';
import { lookupPincode, randomToken } from '../utils';
import { conflict, iso, optionalString, unprocessable, validateBody } from './helpers';

const ORDER_FILTERS: OrderFilter[] = ['all', 'active', 'delivered', 'cancelled', 'returns'];
const ONLINE_METHODS: PaymentMethodType[] = ['upi', 'card'];
const PROVIDERS: PaymentProviderId[] = ['mock', 'razorpay', 'stripe'];
const CARD_BRANDS: CardBrand[] = ['visa', 'mastercard', 'rupay', 'amex', 'unknown'];
const MAX_SAVED_METHODS = 8;

function findOrder(userId: string, orderId: string): StoredOrder {
  return userData(userId).orders.find((order) => order.id === orderId) ?? notFound('Order');
}

function itemsSummary(order: StoredOrder): string {
  const [first, ...rest] = order.items;
  return rest.length ? `${first.title} and ${rest.length} more` : first.title;
}

function notifyOrderConfirmed(order: StoredOrder, now: number) {
  addNotification(
    order.userId,
    {
      type: 'order',
      title: 'Order confirmed',
      body: `${itemsSummary(order)} (order #${order.orderNumber}) will arrive by ${formatDate(order.expectedDelivery, 'short')}.`,
      link: `/orders/${order.id}`,
      image: order.items[0]?.image,
    },
    now
  );
}

function assertCodAllowed(order: Pick<StoredOrder, 'items' | 'pricing' | 'address'>) {
  if (order.pricing.total > COMMERCE.codLimit) {
    unprocessable('COD_LIMIT', `Cash on delivery is available for orders up to ${formatPrice(COMMERCE.codLimit)}.`);
  }
  if (!lookupPincode(order.address.pincode).codAvailable) {
    unprocessable('COD_UNAVAILABLE', `Cash on delivery is not available for pincode ${order.address.pincode}.`);
  }
  const blocked = order.items.find((item) => !findProduct(item.productId)?.codAvailable);
  if (blocked) unprocessable('COD_UNAVAILABLE', `Cash on delivery is not available for ${blocked.title}.`);
}

/* ---------------------------------------------------------------------------------------------
 * Orders
 * -------------------------------------------------------------------------------------------*/

route(
  'GET',
  ENDPOINTS.orders.list,
  ({ query, userId, now }): Order[] => {
    const filter = ORDER_FILTERS.find((candidate) => candidate === query.filter) ?? 'all';
    return userData(userId)
      .orders.map((order) => presentOrder(order, now))
      .filter((order) => matchesFilter(order.status, filter))
      .sort((a, b) => b.placedAt.localeCompare(a.placedAt));
  },
  { auth: true }
);

route('GET', '/orders/:id', ({ params, userId, now }) => presentOrder(findOrder(userId, params.id), now), { auth: true });

route(
  'POST',
  ENDPOINTS.orders.list,
  ({ body, userId, now }): Order => {
    const data = userData(userId);
    const db = getDb();

    const items = body?.items as PlaceOrderItemInput[] | undefined;
    if (!Array.isArray(items) || items.length === 0) badRequest('Your order has no items');
    if (items.length > 30) badRequest('Too many items in one order');

    const address = data.addresses.find((candidate) => candidate.id === body?.addressId);
    if (!address) unprocessable('ADDRESS_REQUIRED', 'Select a delivery address to continue.');
    const deliveryMethod = body?.deliveryMethod as DeliveryMethodId;
    if (!DELIVERY_METHODS.some((method) => method.id === deliveryMethod)) badRequest('Choose a delivery method');
    const paymentMethod = body?.paymentMethod as PaymentMethodType;
    if (paymentMethod !== 'cod' && !ONLINE_METHODS.includes(paymentMethod)) badRequest('Choose a payment method');

    const estimate = lookupPincode(address.pincode);
    if (!estimate.serviceable) {
      unprocessable('NOT_SERVICEABLE', `Sorry, we do not deliver to pincode ${address.pincode} yet.`);
    }
    if (deliveryMethod === 'same_day' && estimate.estimatedDays > 2) {
      unprocessable('METHOD_UNAVAILABLE', `Same-day delivery is not available for pincode ${address.pincode}.`);
    }

    const orderId = createId('ord');
    const lines = items.map((input, index) => {
      const product = findProduct(String(input?.productId));
      if (!product) unprocessable('PRODUCT_UNAVAILABLE', 'An item in your order is no longer available.');
      const quantity = Number(input.quantity);
      if (!Number.isInteger(quantity) || quantity < 1) badRequest(`Invalid quantity for ${product.title}`);
      if (product.stock <= 0) conflict('OUT_OF_STOCK', `${product.title} is out of stock.`);
      const max = maxPurchasableQuantity(product.stock);
      if (quantity > max) {
        conflict('INSUFFICIENT_STOCK', `Only ${max} ${max === 1 ? 'unit' : 'units'} of ${product.title} can be ordered.`);
      }
      const resolution = resolveVariants(product.variants, input.variants ?? {});
      if (resolution.missingGroups.length) {
        unprocessable('VARIANT_REQUIRED', `Select ${resolution.missingGroups[0].name.toLowerCase()} for ${product.title}.`);
      }
      if (resolution.unavailable.length) {
        conflict('VARIANT_OUT_OF_STOCK', `${product.title} (${resolution.unavailable[0].label}) is out of stock.`);
      }
      return buildOrderLine(product, quantity, resolution.variants, resolution.priceDelta, `${orderId}_item_${index}`);
    });

    const couponCode = optionalString(body?.couponCode, 20)?.toUpperCase();
    const coupon = couponCode ? getCoupons(now).find((candidate) => candidate.code === couponCode) : null;
    if (couponCode && !coupon) unprocessable('INVALID_COUPON', `"${couponCode}" is not a valid coupon code.`);

    const isCod = paymentMethod === 'cod';
    const order = createStoredOrder({
      id: orderId,
      userId,
      orderNumber: createOrderNumber(db.orderSequence, new Date(now)),
      lines,
      address,
      deliveryMethod,
      coupon,
      payment: {
        method: paymentMethod,
        state: isCod ? 'cod' : 'awaiting',
        label: isCod ? 'Cash on Delivery' : paymentMethod === 'upi' ? 'UPI' : 'Card',
      },
      placedAt: now,
      confirmedAt: isCod ? now : undefined,
      seed: db.orderSequence,
    });
    if (isCod) assertCodAllowed(order);

    db.orderSequence += 1;
    data.orders.unshift(order);
    if (isCod) notifyOrderConfirmed(order, now);
    return presentOrder(order, now);
  },
  { auth: true }
);

route(
  'POST',
  '/orders/:id/cancel',
  ({ params, body, userId, now }): Order => {
    const order = findOrder(userId, params.id);
    const current = presentOrder(order, now);
    if (!current.canCancel) {
      conflict(
        'CANNOT_CANCEL',
        current.status === 'cancelled'
          ? 'This order is already cancelled.'
          : 'This order has already been shipped and can no longer be cancelled. You can return it after delivery.'
      );
    }
    const input = validateBody(cancelOrderSchema, { reason: body?.reason, comment: body?.comment ?? '' });
    order.cancellation = { reason: input.reason, comment: input.comment || undefined, cancelledAt: iso(now) };

    const updated = presentOrder(order, now);
    addNotification(
      userId,
      {
        type: 'order',
        title: 'Order cancelled',
        body:
          updated.payment.status === 'refund_initiated'
            ? `Order #${order.orderNumber} was cancelled. A refund of ${formatPrice(order.pricing.total)} has been initiated to ${order.payment.label}.`
            : `Order #${order.orderNumber} was cancelled. You were not charged.`,
        link: `/orders/${order.id}`,
        image: order.items[0]?.image,
      },
      now
    );
    return updated;
  },
  { auth: true }
);

route(
  'POST',
  '/orders/:id/return',
  ({ params, body, userId, now }): Order => {
    const order = findOrder(userId, params.id);
    const current = presentOrder(order, now);
    if (!current.canReturn || !current.deliveredAt) conflict('CANNOT_RETURN', 'This order is not eligible for a return.');

    const input = validateBody(returnRequestSchema, {
      itemIds: body?.itemIds,
      reason: body?.reason,
      comment: body?.comment ?? '',
      refundMethod: body?.refundMethod,
    });
    const deliveredAt = Date.parse(current.deliveredAt);
    const itemIds = [...new Set(input.itemIds)];
    for (const itemId of itemIds) {
      const item = order.items.find((candidate) => candidate.id === itemId);
      if (!item) badRequest('Unknown item in return request', { itemIds: 'Unknown item' });
      if (!isItemReturnable(item, deliveredAt, now)) {
        conflict('ITEM_NOT_RETURNABLE', `${item.title} is not eligible for return.`);
      }
    }

    const refundAmount = refundAmountFor(order, itemIds);
    order.returnRequest = {
      itemIds,
      reason: input.reason,
      comment: input.comment || undefined,
      refundMethod: input.refundMethod,
      refundAmount,
      requestedAt: iso(now),
    };
    addNotification(
      userId,
      {
        type: 'order',
        title: 'Return request received',
        body: `Pickup for order #${order.orderNumber} is scheduled within 2 days. ${formatPrice(refundAmount)} will be refunded after pickup.`,
        link: `/orders/${order.id}`,
        image: order.items[0]?.image,
      },
      now
    );
    return presentOrder(order, now);
  },
  { auth: true }
);

route(
  'POST',
  '/orders/:id/cod',
  ({ params, userId, now }): Order => {
    const order = findOrder(userId, params.id);
    const status = orderStatus(order, now);
    if (status !== 'pending_payment' && status !== 'payment_failed') {
      conflict('ORDER_NOT_PENDING', 'This order is not awaiting payment.');
    }
    assertCodAllowed(order);
    order.payment = { method: 'cod', state: 'cod', label: 'Cash on Delivery' };
    confirmOrder(order, now);
    notifyOrderConfirmed(order, now);
    return presentOrder(order, now);
  },
  { auth: true }
);

/* ---------------------------------------------------------------------------------------------
 * Payments
 * -------------------------------------------------------------------------------------------*/

route(
  'POST',
  ENDPOINTS.payments.intents,
  ({ body, userId, now }): PaymentIntent => {
    const order = findOrder(userId, requireString(body?.orderId, 'orderId'));
    const status = orderStatus(order, now);
    if (status !== 'pending_payment' && status !== 'payment_failed') {
      conflict(
        'ORDER_NOT_PENDING',
        status === 'cancelled'
          ? 'This order was cancelled because the payment was not completed in time.'
          : 'This order has already been paid.'
      );
    }
    const provider = PROVIDERS.find((candidate) => candidate === body?.provider) ?? 'mock';
    const intent: PaymentIntent = {
      id: createId('pi'),
      orderId: order.id,
      amount: order.pricing.total,
      currency: 'INR',
      provider,
      providerReference: createId(provider === 'stripe' ? 'pi' : 'order'),
      clientSecret: provider === 'stripe' ? randomToken('pi_secret', 24) : undefined,
      createdAt: iso(now),
    };
    const db = getDb();
    db.intents = [...db.intents.slice(-99), { ...intent, userId, status: 'created' }];
    return intent;
  },
  { auth: true }
);

route(
  'POST',
  ENDPOINTS.payments.verify,
  ({ body, userId, now }): Order => {
    const db = getDb();
    const intent = db.intents.find((candidate) => candidate.id === body?.intentId && candidate.userId === userId);
    if (!intent) notFound('Payment');
    if (intent.orderId !== body?.orderId) badRequest('This payment does not belong to the order');
    const order = findOrder(userId, intent.orderId);

    // Verification is idempotent: a repeated call returns the current order.
    if (intent.status !== 'created') return presentOrder(order, now);

    const status = orderStatus(order, now);
    if (status !== 'pending_payment' && status !== 'payment_failed') {
      conflict('ORDER_NOT_PENDING', 'This order is no longer awaiting payment.');
    }

    const result = (body?.result ?? {}) as Partial<PaymentResult>;
    const method = ONLINE_METHODS.find((candidate) => candidate === body?.method) ?? order.payment.method;
    const label = optionalString(body?.methodLabel, 60) ?? order.payment.label;

    // A real backend verifies the gateway signature here (e.g. HMAC-SHA256 of
    // `order_id|payment_id` with the Razorpay key secret) before trusting the result.
    if (result.status === 'success' && typeof result.transactionId === 'string' && result.signature) {
      intent.status = 'succeeded';
      order.payment = { method, state: 'paid', label, transactionId: result.transactionId, paidAt: iso(now) };
      confirmOrder(order, now);
      notifyOrderConfirmed(order, now);
    } else if (result.status === 'cancelled') {
      intent.status = 'failed';
      order.payment = { ...order.payment, method, label };
    } else {
      intent.status = 'failed';
      order.payment = {
        method,
        state: 'failed',
        label,
        failedAt: iso(now),
        failureReason: optionalString(result.errorMessage, 160) ?? 'Your payment could not be completed.',
      };
    }
    return presentOrder(order, now);
  },
  { auth: true }
);

function sortMethods(methods: SavedPaymentMethod[]) {
  return [...methods].sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
}

function ensureDefaultMethod(methods: SavedPaymentMethod[]) {
  if (methods.length > 0 && !methods.some((method) => method.isDefault)) methods[0].isDefault = true;
}

route('GET', ENDPOINTS.payments.methods, ({ userId }) => sortMethods(userData(userId).paymentMethods), { auth: true });

route(
  'POST',
  ENDPOINTS.payments.cards,
  ({ body, userId, now }): SavedCard => {
    const data = userData(userId);
    if (data.paymentMethods.length >= MAX_SAVED_METHODS) {
      unprocessable('METHOD_LIMIT', 'You have saved the maximum number of payment methods.');
    }
    const brand = CARD_BRANDS.find((candidate) => candidate === body?.brand) ?? 'unknown';
    const last4 = String(body?.last4 ?? '');
    if (!/^\d{4}$/.test(last4)) badRequest('Invalid card number', { number: 'Invalid card number' });
    const match = /^(\d{2})\/(\d{2})$/.exec(String(body?.expiry ?? ''));
    const expiryMonth = match ? Number(match[1]) : 0;
    const expiryYear = match ? 2000 + Number(match[2]) : 0;
    if (!match || expiryMonth < 1 || expiryMonth > 12) badRequest('Use MM/YY format', { expiry: 'Use MM/YY format' });
    if (new Date(expiryYear, expiryMonth, 1).getTime() <= now) badRequest('This card has expired', { expiry: 'Card expired' });
    const holderName = requireString(body?.holderName, 'holderName').toUpperCase().slice(0, 26);

    const duplicate = data.paymentMethods.some(
      (method) =>
        method.type === 'card' &&
        method.brand === brand &&
        method.last4 === last4 &&
        method.expiryMonth === expiryMonth &&
        method.expiryYear === expiryYear
    );
    if (duplicate) conflict('CARD_EXISTS', 'This card is already saved.');

    const card: SavedCard = {
      id: createId('pm'),
      type: 'card',
      brand,
      last4,
      expiryMonth,
      expiryYear,
      holderName,
      isDefault: data.paymentMethods.length === 0,
    };
    data.paymentMethods.push(card);
    return card;
  },
  { auth: true }
);

route(
  'POST',
  ENDPOINTS.payments.upi,
  ({ body, userId }): SavedUpi => {
    const data = userData(userId);
    if (data.paymentMethods.length >= MAX_SAVED_METHODS) {
      unprocessable('METHOD_LIMIT', 'You have saved the maximum number of payment methods.');
    }
    const vpa = requireString(body?.vpa, 'vpa').toLowerCase();
    if (!PATTERNS.upi.test(vpa)) badRequest('Enter a valid UPI ID', { vpa: 'Invalid UPI ID' });
    if (data.paymentMethods.some((method) => method.type === 'upi' && method.vpa === vpa)) {
      conflict('UPI_EXISTS', 'This UPI ID is already saved.');
    }
    const upi: SavedUpi = { id: createId('pm'), type: 'upi', vpa, isDefault: data.paymentMethods.length === 0 };
    data.paymentMethods.push(upi);
    return upi;
  },
  { auth: true }
);

route(
  'DELETE',
  '/payments/methods/:id',
  ({ params, userId }) => {
    const data = userData(userId);
    if (!data.paymentMethods.some((method) => method.id === params.id)) notFound('Payment method');
    data.paymentMethods = data.paymentMethods.filter((method) => method.id !== params.id);
    ensureDefaultMethod(data.paymentMethods);
    return { success: true };
  },
  { auth: true }
);

route(
  'POST',
  '/payments/methods/:id/default',
  ({ params, userId }) => {
    const data = userData(userId);
    if (!data.paymentMethods.some((method) => method.id === params.id)) notFound('Payment method');
    data.paymentMethods.forEach((method) => {
      method.isDefault = method.id === params.id;
    });
    return sortMethods(data.paymentMethods);
  },
  { auth: true }
);

function nameFromVpa(localPart: string): string {
  const words = localPart
    .split(/[._\-\d]+/)
    .filter((word) => word.length > 1)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1));
  return words.length ? words.join(' ') : 'UPI Customer';
}

route(
  'POST',
  ENDPOINTS.payments.validateUpi,
  ({ body, userId }): UpiValidationResult => {
    const vpa = requireString(body?.vpa, 'vpa').toLowerCase();
    if (!PATTERNS.upi.test(vpa)) return { vpa, valid: false };
    const user = requireUser(userId);
    const [localPart] = vpa.split('@');
    const firstName = user.name.split(' ')[0]?.toLowerCase() ?? '';
    const ownsVpa =
      userData(userId).paymentMethods.some((method) => method.type === 'upi' && method.vpa === vpa) ||
      (firstName.length > 1 && localPart.startsWith(firstName)) ||
      localPart === user.phone;
    return { vpa, valid: true, accountName: ownsVpa ? user.name : nameFromVpa(localPart) };
  },
  { auth: true }
);
