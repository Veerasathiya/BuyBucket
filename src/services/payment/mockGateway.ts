import type { PaymentResult } from '@/types';
import { digitsOnly } from '@/utils/card';
import { createId } from '@/utils/random';

import type { GatewayCheckoutRequest, PaymentGateway } from './types';

const DECLINED_CARDS: Record<string, { code: string; message: string }> = {
  '4000000000000002': { code: 'CARD_DECLINED', message: 'Your card was declined by the bank. Try another card.' },
  '4000000000009995': { code: 'INSUFFICIENT_FUNDS', message: 'Insufficient balance on this card.' },
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Simulated gateway used in development and demos.
 *
 * Failure triggers:
 * - UPI ids containing "fail" (e.g. `test@fail`)
 * - Cards 4000 0000 0000 0002 (declined) and 4000 0000 0000 9995 (insufficient funds)
 * - Saved cards ending in 0002
 */
export const mockGateway: PaymentGateway = {
  id: 'mock',
  displayName: 'BuyBucket Test Gateway',

  async pay({ selection }: GatewayCheckoutRequest): Promise<PaymentResult> {
    await wait(1600 + Math.random() * 600);

    if (selection.type === 'upi' && selection.vpa.toLowerCase().includes('fail')) {
      return {
        status: 'failed',
        errorCode: 'UPI_DECLINED',
        errorMessage: 'The UPI payment was declined by your bank.',
      };
    }
    if (selection.type === 'card') {
      const declined = DECLINED_CARDS[digitsOnly(selection.card.number)];
      if (declined) return { status: 'failed', errorCode: declined.code, errorMessage: declined.message };
    }
    if (selection.type === 'saved_card' && selection.card.last4 === '0002') {
      return {
        status: 'failed',
        errorCode: 'CARD_DECLINED',
        errorMessage: 'Your card was declined by the bank. Try another card.',
      };
    }

    return { status: 'success', transactionId: createId('pay'), signature: createId('sig') };
  },
};
