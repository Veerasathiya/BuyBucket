/**
 * Initial data for the mock backend: a demo shopper with addresses, saved payment methods,
 * a wishlist, notifications and orders in every interesting state. Times are relative to the
 * moment the database is first created, so the demo always looks current.
 */
import { MOCK_HINTS } from '@/constants/config';
import { getDeliveryMethod } from '@/constants/commerce';
import type {
  Address,
  AppNotification,
  DeliveryMethodId,
  Product,
  SavedPaymentMethod,
  SelectedVariants,
  WishlistItem,
} from '@/types';
import { formatPrice } from '@/utils/format';
import { resolveVariants } from '@/utils/product';

import { findProduct, getCoupons } from './catalog';
import {
  buildOrderLine,
  createOrderNumber,
  createStoredOrder,
  deliveryTarget,
  refundAmountFor,
  type OrderDraftLine,
  type StoredOrder,
  type StoredPayment,
} from './orders';
import { DB_VERSION, emptyUserData, type MockDatabase, type UserRecord } from './schema';
import { DAY, HOUR, hashPassword } from './utils';

export const DEMO_USER_ID = 'usr_demo';

function requireProduct(id: string): Product {
  const product = findProduct(id);
  if (!product) throw new Error(`Seed product ${id} is missing from the catalog`);
  return product;
}

/** Picks variant options by label (falling back to the first in-stock option). */
function seedLine(orderId: string, index: number, productId: string, quantity: number, labels: Record<string, string> = {}) {
  const product = requireProduct(productId);
  const selected: SelectedVariants = {};
  for (const group of product.variants) {
    const option =
      group.options.find((candidate) => candidate.label === labels[group.id] && candidate.inStock) ??
      group.options.find((candidate) => candidate.inStock) ??
      group.options[0];
    if (option) selected[group.id] = option.id;
  }
  const { variants, priceDelta } = resolveVariants(product.variants, selected);
  return buildOrderLine(product, quantity, variants, priceDelta, `${orderId}_item_${index}`);
}

/** A placement time (at a plausible hour) whose delivery lands on or before `deliveredBy`. */
function placedForDelivery(method: DeliveryMethodId, deliveredBy: number, hour: number): number {
  const config = getDeliveryMethod(method);
  for (let days = Math.max(1, config.maxDays); days < 14; days += 1) {
    const placed = new Date(deliveredBy - days * DAY);
    placed.setHours(hour, 14, 0, 0);
    if (deliveryTarget(method, placed).getTime() <= deliveredBy) return placed.getTime();
  }
  return deliveredBy - 14 * DAY;
}

function wishlistItem(productId: string, addedAt: number): WishlistItem {
  const product = requireProduct(productId);
  return {
    productId: product.id,
    title: product.title,
    brand: product.brand,
    image: product.thumbnail,
    price: product.price,
    mrp: product.mrp,
    discountPercent: product.discountPercent,
    rating: product.rating,
    ratingCount: product.ratingCount,
    stock: product.stock,
    hasVariants: product.hasVariants,
    gstRate: product.gstRate,
    addedAt,
  };
}

export function createSeedDatabase(now: number): MockDatabase {
  const user: UserRecord = {
    id: DEMO_USER_ID,
    name: 'Aarav Sharma',
    email: MOCK_HINTS.email,
    phone: MOCK_HINTS.phone,
    gender: 'male',
    dateOfBirth: '1994-08-15',
    createdAt: new Date(now - 420 * DAY).toISOString(),
    passwordHash: hashPassword(MOCK_HINTS.password),
    provider: 'password',
  };

  const home: Address = {
    id: 'addr_home',
    fullName: 'Aarav Sharma',
    phone: MOCK_HINTS.phone,
    pincode: '560034',
    line1: 'Flat 302, Sunrise Residency',
    line2: '5th Cross, 1st Block, Koramangala',
    landmark: 'Near the water tank',
    city: 'Bengaluru',
    state: 'Karnataka',
    type: 'home',
    isDefault: true,
  };
  const work: Address = {
    id: 'addr_work',
    fullName: 'Aarav Sharma',
    phone: MOCK_HINTS.phone,
    pincode: '560103',
    line1: 'Tower B, 4th Floor, Lakeside Tech Park',
    line2: 'Outer Ring Road, Bellandur',
    landmark: '',
    city: 'Bengaluru',
    state: 'Karnataka',
    type: 'work',
    isDefault: false,
  };

  const paymentMethods: SavedPaymentMethod[] = [
    {
      id: 'pm_visa',
      type: 'card',
      brand: 'visa',
      last4: '4242',
      expiryMonth: 12,
      expiryYear: 2029,
      holderName: 'AARAV SHARMA',
      isDefault: true,
    },
    {
      id: 'pm_mastercard',
      type: 'card',
      brand: 'mastercard',
      last4: '5454',
      expiryMonth: 8,
      expiryYear: 2028,
      holderName: 'AARAV SHARMA',
      isDefault: false,
    },
    { id: 'pm_upi', type: 'upi', vpa: 'aarav@okaxis', isDefault: false },
  ];

  const coupons = getCoupons(now);
  const flat250 = coupons.find((coupon) => coupon.code === 'FLAT250');
  let sequence = 10_421;
  const orders: StoredOrder[] = [];

  const visa: StoredPayment = { method: 'card', state: 'paid', label: 'Visa •••• 4242' };
  const mastercard: StoredPayment = { method: 'card', state: 'paid', label: 'Mastercard •••• 5454' };
  const upi: StoredPayment = { method: 'upi', state: 'paid', label: 'UPI · aarav@okaxis' };
  const cod: StoredPayment = { method: 'cod', state: 'cod', label: 'Cash on Delivery' };

  const addOrder = (
    id: string,
    placedAt: number,
    method: DeliveryMethodId,
    lines: (orderId: string) => OrderDraftLine[],
    payment: StoredPayment,
    address: Address,
    couponCode?: string
  ) => {
    const order = createStoredOrder({
      id,
      userId: DEMO_USER_ID,
      orderNumber: createOrderNumber(sequence, new Date(placedAt)),
      lines: lines(id),
      address,
      deliveryMethod: method,
      coupon: couponCode ? coupons.find((coupon) => coupon.code === couponCode) : null,
      payment: {
        ...payment,
        transactionId: payment.state === 'paid' ? `pay_seed${sequence}` : undefined,
        paidAt: payment.state === 'paid' ? new Date(placedAt + 40_000).toISOString() : undefined,
      },
      placedAt,
      confirmedAt: placedAt + 40_000,
      seed: sequence,
    });
    sequence += 1;
    orders.push(order);
    return order;
  };

  // 1. Delivered long ago with a coupon: return window closed.
  addOrder(
    'ord_seed_1',
    placedForDelivery('standard', now - 44 * DAY, 11),
    'standard',
    (id) => [seedLine(id, 0, '90', 1, { size: 'UK 9' }), seedLine(id, 1, '83', 2, { size: 'M' })],
    visa,
    home,
    flat250 ? 'FLAT250' : undefined
  );

  // 6. Returned and refunded.
  const returned = addOrder(
    'ord_seed_6',
    placedForDelivery('standard', now - 19 * DAY, 9),
    'standard',
    (id) => [seedLine(id, 0, '164', 1, { size: 'S' })],
    visa,
    home
  );
  const returnedItemIds = [returned.items[0].id];
  returned.returnRequest = {
    itemIds: returnedItemIds,
    reason: 'Size or fit is not right',
    comment: 'Runs a size small.',
    refundMethod: 'original',
    refundAmount: refundAmountFor(returned, returnedItemIds),
    requestedAt: new Date(Date.parse(returned.expectedDelivery) + 2 * DAY).toISOString(),
  };

  // 5. Cancelled by the shopper, refund settled.
  const cancelled = addOrder(
    'ord_seed_5',
    now - 12 * DAY - 5 * HOUR,
    'standard',
    (id) => [seedLine(id, 0, '47', 1)],
    mastercard,
    home
  );
  cancelled.cancellation = {
    reason: 'Found a better price elsewhere',
    cancelledAt: new Date(Date.parse(cancelled.placedAt) + 2 * HOUR).toISOString(),
  };

  // 2. Delivered two days ago: still returnable.
  addOrder(
    'ord_seed_2',
    placedForDelivery('express', now - 2 * DAY, 20),
    'express',
    (id) => [seedLine(id, 0, '100', 1)],
    upi,
    home
  );

  // 3. Placed yesterday, cash on delivery: currently shipped.
  addOrder(
    'ord_seed_3',
    now - 30 * HOUR,
    'standard',
    (id) => [seedLine(id, 0, '130', 1, { storage: '128 GB' }), seedLine(id, 1, '108', 1)],
    cod,
    work
  );

  // 4. Placed two hours ago: confirmed, can still be cancelled.
  addOrder(
    'ord_seed_4',
    now - 2 * HOUR,
    'standard',
    (id) => [seedLine(id, 0, '6', 1, { volume: '100 ml' })],
    upi,
    home
  );

  const byId = (id: string) => orders.find((order) => order.id === id) ?? orders[0];
  const shippedOrder = byId('ord_seed_3');
  const deliveredOrder = byId('ord_seed_2');
  const airpodsMax = requireProduct('101');
  const notifications: AppNotification[] = [
    {
      id: 'ntf_seed_1',
      type: 'order',
      title: 'Your order is on its way',
      body: `${shippedOrder.items[0].title} and 1 more item from order #${shippedOrder.orderNumber} has been shipped.`,
      createdAt: new Date(now - 12 * HOUR).toISOString(),
      read: false,
      link: `/orders/${shippedOrder.id}`,
      image: shippedOrder.items[0].image,
    },
    {
      id: 'ntf_seed_2',
      type: 'offer',
      title: 'Fashion Fest is live',
      body: 'Minimum 40% off on top fashion brands. Use FLAT250 for an extra ₹250 off.',
      createdAt: new Date(now - 26 * HOUR).toISOString(),
      read: false,
      link: '/products?categoryId=women',
    },
    {
      id: 'ntf_seed_3',
      type: 'wishlist',
      title: 'Price drop on your wishlist',
      body: `${airpodsMax.title} is now ${formatPrice(airpodsMax.price)}. Grab it before the price goes up.`,
      createdAt: new Date(now - 2 * DAY - 3 * HOUR).toISOString(),
      read: false,
      link: `/product/${airpodsMax.id}`,
      image: airpodsMax.thumbnail,
    },
    {
      id: 'ntf_seed_4',
      type: 'order',
      title: `Delivered: ${deliveredOrder.items[0].title}`,
      body: 'How was it? Rate your purchase and help other shoppers decide.',
      createdAt: new Date(now - 2 * DAY).toISOString(),
      read: true,
      link: `/write-review?productId=${deliveredOrder.items[0].productId}`,
      image: deliveredOrder.items[0].image,
    },
    {
      id: 'ntf_seed_5',
      type: 'order',
      title: 'Refund credited',
      body: `Refund of ${formatPrice(cancelled.pricing.total)} for order #${cancelled.orderNumber} has been credited to Mastercard •••• 5454.`,
      createdAt: new Date(Date.parse(cancelled.cancellation.cancelledAt) + DAY).toISOString(),
      read: true,
      link: `/orders/${cancelled.id}`,
    },
    {
      id: 'ntf_seed_6',
      type: 'account',
      title: 'Welcome to BuyBucket',
      body: 'Thanks for joining! Use code WELCOME10 to get 10% off on orders above ₹499.',
      createdAt: user.createdAt,
      read: true,
    },
  ];

  const data = emptyUserData();
  data.addresses = [home, work];
  data.paymentMethods = paymentMethods;
  data.orders = orders;
  data.notifications = notifications;
  data.wishlist = [
    wishlistItem('101', now - 3 * DAY),
    wishlistItem('177', now - 6 * DAY),
    wishlistItem('12', now - 9 * DAY),
    wishlistItem('4', now - 15 * DAY),
  ];

  return {
    version: DB_VERSION,
    createdAt: now,
    users: [user],
    sessions: [],
    pendingSignups: [],
    otps: [],
    resetTokens: [],
    intents: [],
    data: { [DEMO_USER_ID]: data },
    reviews: [],
    helpfulVotes: {},
    orderSequence: sequence,
  };
}
