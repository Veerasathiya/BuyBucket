import { INDIAN_STATES } from '@/constants/commerce';
import { ENDPOINTS } from '@/services/api/endpoints';
import type { Address, CartItem, Coupon, WishlistItem } from '@/types';
import { evaluateCoupon } from '@/utils/pricing';
import { maxPurchasableQuantity } from '@/utils/product';
import { createId } from '@/utils/random';
import { PATTERNS, addressSchema } from '@/utils/validation';

import { findProduct, getCoupons } from '../catalog';
import { userData } from '../db';
import { badRequest, notFound, requireString, route } from '../router';
import { lookupPincode } from '../utils';
import { unprocessable, validateBody } from './helpers';

const MAX_ADDRESSES = 10;

/* ---------------------------------------------------------------------------------------------
 * Cart & wishlist (device state is the source of truth; the server keeps a copy per account)
 * -------------------------------------------------------------------------------------------*/

function sanitizeCart(items: unknown): CartItem[] {
  if (!Array.isArray(items)) badRequest('items must be an array');
  const seen = new Set<string>();
  const result: CartItem[] = [];
  for (const raw of items as CartItem[]) {
    const product = raw && typeof raw.productId === 'string' ? findProduct(raw.productId) : undefined;
    if (!product || typeof raw.key !== 'string' || seen.has(raw.key)) continue;
    const maxQuantity = maxPurchasableQuantity(product.stock);
    const quantity = Math.floor(Number(raw.quantity));
    if (maxQuantity === 0 || !Number.isFinite(quantity) || quantity < 1) continue;
    seen.add(raw.key);
    result.push({
      key: raw.key,
      productId: product.id,
      title: product.title,
      brand: product.brand,
      image: typeof raw.image === 'string' ? raw.image : product.thumbnail,
      price: Number(raw.price) || product.price,
      mrp: Number(raw.mrp) || product.mrp,
      quantity: Math.min(quantity, maxQuantity),
      gstRate: product.gstRate,
      variants: Array.isArray(raw.variants) ? raw.variants : [],
      maxQuantity,
      addedAt: Number(raw.addedAt) || Date.now(),
    });
  }
  return result.slice(0, 50);
}

function sanitizeWishlist(items: unknown): WishlistItem[] {
  if (!Array.isArray(items)) badRequest('items must be an array');
  const seen = new Set<string>();
  const result: WishlistItem[] = [];
  for (const raw of items as WishlistItem[]) {
    const product = raw && typeof raw.productId === 'string' ? findProduct(raw.productId) : undefined;
    if (!product || seen.has(product.id)) continue;
    seen.add(product.id);
    result.push({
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
      addedAt: Number(raw.addedAt) || Date.now(),
    });
  }
  return result.slice(0, 200);
}

route('GET', ENDPOINTS.cart, ({ userId }) => ({ items: userData(userId).cart }), { auth: true });

route(
  'PUT',
  ENDPOINTS.cart,
  ({ body, userId }) => {
    const data = userData(userId);
    data.cart = sanitizeCart(body?.items);
    return { items: data.cart };
  },
  { auth: true }
);

route('GET', ENDPOINTS.wishlist, ({ userId }) => ({ items: userData(userId).wishlist }), { auth: true });

route(
  'PUT',
  ENDPOINTS.wishlist,
  ({ body, userId }) => {
    const data = userData(userId);
    data.wishlist = sanitizeWishlist(body?.items);
    return { items: data.wishlist };
  },
  { auth: true }
);

/* ---------------------------------------------------------------------------------------------
 * Coupons
 * -------------------------------------------------------------------------------------------*/

route('GET', ENDPOINTS.coupons.list, ({ now }) => getCoupons(now));

route('POST', ENDPOINTS.coupons.validate, ({ body, now }): Coupon => {
  const code = requireString(body?.code, 'code').toUpperCase();
  const subtotal = Number(body?.subtotal) || 0;
  const coupon = getCoupons(now).find((candidate) => candidate.code === code);
  if (!coupon) unprocessable('INVALID_COUPON', `"${code}" is not a valid coupon code.`, { code: 'Invalid code' });
  const result = evaluateCoupon(coupon, subtotal, now);
  if (!result.applicable) {
    unprocessable('COUPON_NOT_APPLICABLE', result.message ?? 'This coupon cannot be applied.', { code: 'Not applicable' });
  }
  return coupon;
});

/* ---------------------------------------------------------------------------------------------
 * Addresses
 * -------------------------------------------------------------------------------------------*/

function readAddressInput(body: unknown): Omit<Address, 'id'> {
  const raw = (body ?? {}) as Record<string, unknown>;
  const input = validateBody(addressSchema, {
    ...raw,
    landmark: typeof raw.landmark === 'string' ? raw.landmark : '',
    isDefault: Boolean(raw.isDefault),
  });
  if (!(INDIAN_STATES as readonly string[]).includes(input.state)) {
    badRequest('Select a valid state', { state: 'Invalid state' });
  }
  return { ...input, landmark: input.landmark || undefined };
}

function sortAddresses(addresses: Address[]): Address[] {
  return [...addresses].sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
}

function setDefault(addresses: Address[], id: string) {
  addresses.forEach((address) => {
    address.isDefault = address.id === id;
  });
}

function ensureDefault(addresses: Address[]) {
  if (addresses.length > 0 && !addresses.some((address) => address.isDefault)) addresses[0].isDefault = true;
}

route('GET', ENDPOINTS.addresses.list, ({ userId }) => sortAddresses(userData(userId).addresses), { auth: true });

route(
  'POST',
  ENDPOINTS.addresses.list,
  ({ body, userId }): Address => {
    const data = userData(userId);
    if (data.addresses.length >= MAX_ADDRESSES) {
      unprocessable('ADDRESS_LIMIT', `You can save up to ${MAX_ADDRESSES} addresses. Remove one to add another.`);
    }
    const address: Address = { ...readAddressInput(body), id: createId('addr') };
    data.addresses.push(address);
    if (address.isDefault) setDefault(data.addresses, address.id);
    ensureDefault(data.addresses);
    return address;
  },
  { auth: true }
);

route(
  'PUT',
  '/addresses/:id',
  ({ params, body, userId }): Address => {
    const data = userData(userId);
    const address = data.addresses.find((candidate) => candidate.id === params.id) ?? notFound('Address');
    const wasDefault = address.isDefault;
    Object.assign(address, readAddressInput(body));
    if (address.isDefault) {
      setDefault(data.addresses, address.id);
    } else if (wasDefault) {
      // Unsetting the default promotes another address (or keeps this one if it is the only one).
      const next = data.addresses.find((candidate) => candidate.id !== address.id);
      if (next) setDefault(data.addresses, next.id);
      else address.isDefault = true;
    }
    return address;
  },
  { auth: true }
);

route(
  'DELETE',
  '/addresses/:id',
  ({ params, userId }) => {
    const data = userData(userId);
    if (!data.addresses.some((address) => address.id === params.id)) notFound('Address');
    data.addresses = data.addresses.filter((address) => address.id !== params.id);
    ensureDefault(data.addresses);
    return { success: true };
  },
  { auth: true }
);

route(
  'POST',
  '/addresses/:id/default',
  ({ params, userId }) => {
    const data = userData(userId);
    if (!data.addresses.some((address) => address.id === params.id)) notFound('Address');
    setDefault(data.addresses, params.id);
    return sortAddresses(data.addresses);
  },
  { auth: true }
);

route('GET', ENDPOINTS.delivery.estimate, ({ query }) => {
  const pincode = (query.pincode ?? '').trim();
  if (!PATTERNS.pincode.test(pincode)) badRequest('Enter a valid 6-digit pincode', { pincode: 'Invalid pincode' });
  return lookupPincode(pincode);
});
