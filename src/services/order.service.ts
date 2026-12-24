import type { CancelOrderInput, Order, OrderFilter, PlaceOrderInput, ReturnRequestInput } from '@/types';

import { http } from './api/client';
import { ENDPOINTS } from './api/endpoints';

export const orderService = {
  getOrders: (filter: OrderFilter = 'all') => http.get<Order[]>(ENDPOINTS.orders.list, { params: { filter } }),
  getOrder: (id: string) => http.get<Order>(ENDPOINTS.orders.detail(id)),
  /** Server re-prices the items; the client never sends prices. */
  placeOrder: (input: PlaceOrderInput) => http.post<Order>(ENDPOINTS.orders.list, input),
  cancelOrder: (id: string, input: CancelOrderInput) => http.post<Order>(ENDPOINTS.orders.cancel(id), input),
  requestReturn: (id: string, input: ReturnRequestInput) => http.post<Order>(ENDPOINTS.orders.return(id), input),
};
