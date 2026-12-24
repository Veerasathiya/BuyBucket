import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { checkoutService, type CheckoutRequest } from '@/services/checkout.service';
import { orderService } from '@/services/order.service';
import { queryKeys } from '@/services/query/keys';
import type { CancelOrderInput, Order, OrderFilter, OrderStatus, ReturnRequestInput } from '@/types';

const LIVE_STATUSES: OrderStatus[] = ['confirmed', 'packed', 'shipped', 'out_for_delivery', 'return_requested'];

export function useOrders(filter: OrderFilter = 'all') {
  return useQuery({ queryKey: queryKeys.orders(filter), queryFn: () => orderService.getOrders(filter) });
}

export function useOrder(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.order(id ?? ''),
    queryFn: () => orderService.getOrder(id ?? ''),
    enabled: Boolean(id),
    // Orders in transit refresh periodically so tracking stays current.
    refetchInterval: (query) => (query.state.data && LIVE_STATUSES.includes(query.state.data.status) ? 60_000 : false),
  });
}

function useOrderUpdated() {
  const queryClient = useQueryClient();
  return (order: Order) => {
    queryClient.setQueryData(queryKeys.order(order.id), order);
    queryClient.invalidateQueries({ queryKey: queryKeys.orders() });
    queryClient.invalidateQueries({ queryKey: queryKeys.notifications() });
  };
}

export function useCancelOrder(orderId: string) {
  const onUpdated = useOrderUpdated();
  return useMutation({
    mutationFn: (input: CancelOrderInput) => orderService.cancelOrder(orderId, input),
    onSuccess: onUpdated,
  });
}

export function useReturnOrder(orderId: string) {
  const onUpdated = useOrderUpdated();
  return useMutation({
    mutationFn: (input: ReturnRequestInput) => orderService.requestReturn(orderId, input),
    onSuccess: onUpdated,
  });
}

/** Places the order and runs the payment flow (see checkout.service). */
export function usePlaceOrder() {
  const onUpdated = useOrderUpdated();
  return useMutation({
    mutationFn: (request: CheckoutRequest) => checkoutService.placeOrderAndPay(request),
    onSuccess: (outcome) => onUpdated(outcome.order),
  });
}
