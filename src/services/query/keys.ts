import type { OrderFilter, ProductQuery, ReviewQuery } from '@/types';

/**
 * Query keys in one place so invalidation stays consistent.
 * Account-scoped data lives under the `account` prefix and is cleared on logout.
 */
export const queryKeys = {
  home: (recent: string[]) => ['catalog', 'home', recent] as const,
  categories: () => ['catalog', 'categories'] as const,
  products: (query: ProductQuery) => ['catalog', 'products', query] as const,
  facets: (query: ProductQuery) => ['catalog', 'facets', query] as const,
  product: (id: string) => ['catalog', 'product', id] as const,
  related: (id: string) => ['catalog', 'product', id, 'related'] as const,
  reviews: (productId: string, query?: ReviewQuery) =>
    (query ? ['catalog', 'reviews', productId, query] : ['catalog', 'reviews', productId]) as readonly unknown[],
  suggestions: (q: string) => ['catalog', 'suggestions', q] as const,
  trendingSearches: () => ['catalog', 'trending-searches'] as const,
  coupons: () => ['catalog', 'coupons'] as const,
  deliveryEstimate: (pincode: string) => ['catalog', 'delivery-estimate', pincode] as const,

  account: () => ['account'] as const,
  orders: (filter?: OrderFilter) => (filter ? ['account', 'orders', filter] : ['account', 'orders']) as readonly unknown[],
  order: (id: string) => ['account', 'order', id] as const,
  addresses: () => ['account', 'addresses'] as const,
  paymentMethods: () => ['account', 'payment-methods'] as const,
  notifications: () => ['account', 'notifications'] as const,
  notificationPreferences: () => ['account', 'notification-preferences'] as const,
};
