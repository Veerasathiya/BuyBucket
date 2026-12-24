import type { CheckoutLine, DeliveryMethodId, Order, PaymentResult, PaymentSelection } from '@/types';

import { http } from './api/client';
import { ENDPOINTS } from './api/endpoints';
import { getErrorMessage } from './api/errors';
import { orderService } from './order.service';
import { describeSelection, getPaymentGateway, paymentService, selectionMethodType } from './payment';

export interface CheckoutRequest {
  lines: CheckoutLine[];
  addressId: string;
  deliveryMethod: DeliveryMethodId;
  couponCode?: string;
  selection: PaymentSelection;
  customer: { name: string; email: string; phone: string };
  /** Retry payment for an order whose previous payment failed. */
  existingOrderId?: string;
}

export type CheckoutOutcome =
  | { status: 'success'; order: Order }
  | { status: 'failed'; order: Order; message: string }
  | { status: 'cancelled'; order: Order };

/**
 * Runs the purchase flow:
 * 1. Create the order on the backend (prices are recalculated server-side).
 * 2. For online payments, create a payment intent and open the configured gateway.
 * 3. Ask the backend to verify the gateway result (signature check in production).
 */
export const checkoutService = {
  async placeOrderAndPay(request: CheckoutRequest): Promise<CheckoutOutcome> {
    const { selection } = request;

    let order: Order;
    if (request.existingOrderId) {
      order =
        selection.type === 'cod'
          ? await http.post<Order>(ENDPOINTS.orders.cod(request.existingOrderId))
          : await orderService.getOrder(request.existingOrderId);
      if (selection.type === 'cod') return { status: 'success', order };
    } else {
      order = await orderService.placeOrder({
        items: request.lines.map((line) => ({
          productId: line.productId,
          quantity: line.quantity,
          variants: Object.fromEntries(line.variants.map((variant) => [variant.groupId, variant.optionId])),
        })),
        addressId: request.addressId,
        deliveryMethod: request.deliveryMethod,
        couponCode: request.couponCode,
        paymentMethod: selectionMethodType(selection),
      });
      if (selection.type === 'cod') return { status: 'success', order };
    }

    const intent = await paymentService.createIntent(order.id);

    let result: PaymentResult;
    try {
      result = await getPaymentGateway().pay({
        intent,
        selection,
        customer: request.customer,
        description: `BuyBucket order ${order.orderNumber}`,
      });
    } catch (error) {
      result = { status: 'failed', errorCode: 'GATEWAY_ERROR', errorMessage: getErrorMessage(error) };
    }

    const verified = await paymentService.verifyPayment({
      intentId: intent.id,
      orderId: order.id,
      method: selectionMethodType(selection),
      result,
      methodLabel: describeSelection(selection),
    });

    if (result.status === 'success' && verified.payment.status === 'paid') {
      return { status: 'success', order: verified };
    }
    if (result.status === 'cancelled') return { status: 'cancelled', order: verified };
    return {
      status: 'failed',
      order: verified,
      message: result.errorMessage ?? 'Your payment could not be completed.',
    };
  },
};
