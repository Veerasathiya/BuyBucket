import type { DeliveryMethod, DeliveryMethodId, UpiAppId } from '@/types';

export const CURRENCY = 'INR';

export const COMMERCE = {
  /** Standard delivery becomes free at this payable item value. */
  freeDeliveryThreshold: 499,
  /** Per-line quantity cap, regardless of stock. */
  maxQuantityPerItem: 10,
  /** Cash on delivery is not offered above this order total. */
  codLimit: 50000,
  /** Stock level at which "Only N left" is shown. */
  lowStockThreshold: 10,
  /** Max entries kept for recently viewed products and recent searches. */
  recentlyViewedLimit: 20,
  searchHistoryLimit: 8,
} as const;

/** Steps shown by the checkout progress indicator. */
export const CHECKOUT_STEPS = ['Bag', 'Address', 'Payment'];

export const DELIVERY_METHODS: DeliveryMethod[] = [
  {
    id: 'standard',
    title: 'Standard Delivery',
    description: 'Delivered in 2-6 days',
    fee: 40,
    freeAbove: COMMERCE.freeDeliveryThreshold,
    minDays: 2,
    maxDays: 6,
  },
  {
    id: 'express',
    title: 'Express Delivery',
    description: 'Delivered in 1-2 days',
    fee: 99,
    minDays: 1,
    maxDays: 2,
  },
  {
    id: 'same_day',
    title: 'Same-day Delivery',
    description: 'Order before 2 PM to get it today',
    fee: 149,
    minDays: 0,
    maxDays: 0,
  },
];

export function getDeliveryMethod(id: DeliveryMethodId): DeliveryMethod {
  return DELIVERY_METHODS.find((method) => method.id === id) ?? DELIVERY_METHODS[0];
}

export const UPI_APPS: { id: UpiAppId; name: string; color: string; handle: string }[] = [
  { id: 'gpay', name: 'Google Pay', color: '#1A73E8', handle: 'okaxis' },
  { id: 'phonepe', name: 'PhonePe', color: '#5F259F', handle: 'ybl' },
  { id: 'paytm', name: 'Paytm', color: '#00BAF2', handle: 'paytm' },
  { id: 'bhim', name: 'BHIM', color: '#F47920', handle: 'upi' },
];

export const CANCELLATION_REASONS = [
  'Ordered by mistake',
  'Found a better price elsewhere',
  'Delivery is taking too long',
  'Want to change the delivery address',
  'Want to change the payment method',
  'Other',
] as const;

export const RETURN_REASONS = [
  'Product is damaged or defective',
  'Received a different item',
  'Size or fit is not right',
  'Quality is not as expected',
  'Item is missing parts or accessories',
  'Other',
] as const;

export const INDIAN_STATES = [
  'Andaman and Nicobar Islands',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
] as const;
