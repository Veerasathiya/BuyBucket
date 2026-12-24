/** REST endpoints, relative to `EXPO_PUBLIC_API_BASE_URL`. */
export const ENDPOINTS = {
  auth: {
    login: '/auth/login',
    register: '/auth/register',
    sendOtp: '/auth/otp/send',
    verifyOtp: '/auth/otp/verify',
    resetPassword: '/auth/password/reset',
    social: '/auth/social',
    refresh: '/auth/refresh',
    logout: '/auth/logout',
    me: '/auth/me',
  },
  users: {
    me: '/users/me',
  },
  home: '/home',
  categories: '/categories',
  products: {
    list: '/products',
    facets: '/products/facets',
    detail: (id: string) => `/products/${encodeURIComponent(id)}`,
    related: (id: string) => `/products/${encodeURIComponent(id)}/related`,
    reviews: (id: string) => `/products/${encodeURIComponent(id)}/reviews`,
  },
  search: {
    suggestions: '/search/suggestions',
    trending: '/search/trending',
  },
  reviews: {
    helpful: (id: string) => `/reviews/${encodeURIComponent(id)}/helpful`,
  },
  cart: '/cart',
  coupons: {
    list: '/coupons',
    validate: '/coupons/validate',
  },
  wishlist: '/wishlist',
  addresses: {
    list: '/addresses',
    detail: (id: string) => `/addresses/${encodeURIComponent(id)}`,
    makeDefault: (id: string) => `/addresses/${encodeURIComponent(id)}/default`,
  },
  delivery: {
    estimate: '/delivery/estimate',
  },
  orders: {
    list: '/orders',
    detail: (id: string) => `/orders/${encodeURIComponent(id)}`,
    cancel: (id: string) => `/orders/${encodeURIComponent(id)}/cancel`,
    return: (id: string) => `/orders/${encodeURIComponent(id)}/return`,
    /** Switch an unpaid order to cash on delivery. */
    cod: (id: string) => `/orders/${encodeURIComponent(id)}/cod`,
  },
  payments: {
    intents: '/payments/intents',
    verify: '/payments/verify',
    methods: '/payments/methods',
    cards: '/payments/methods/cards',
    upi: '/payments/methods/upi',
    method: (id: string) => `/payments/methods/${encodeURIComponent(id)}`,
    makeDefault: (id: string) => `/payments/methods/${encodeURIComponent(id)}/default`,
    validateUpi: '/payments/upi/validate',
  },
  notifications: {
    list: '/notifications',
    read: (id: string) => `/notifications/${encodeURIComponent(id)}/read`,
    readAll: '/notifications/read-all',
    preferences: '/notifications/preferences',
  },
  support: {
    tickets: '/support/tickets',
  },
} as const;
