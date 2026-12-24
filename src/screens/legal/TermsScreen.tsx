import { APP_NAME } from '@/constants/config';
import { COMMERCE } from '@/constants/commerce';
import { formatPrice } from '@/utils/format';

import { LegalDocument, type LegalSection } from './LegalDocument';

const SECTIONS: LegalSection[] = [
  {
    heading: 'Your account',
    paragraphs: [
      'You are responsible for keeping your login details safe and for activity on your account. Tell us right away if you suspect unauthorised use.',
    ],
  },
  {
    heading: 'Orders and pricing',
    paragraphs: [
      'Prices are shown in Indian Rupees and exclude GST, which is added at checkout at the rate applicable to each product. The amount charged is confirmed when you place the order.',
      'An order is confirmed once payment succeeds, or immediately for Cash on Delivery. Unpaid orders are cancelled automatically after 24 hours.',
      `You can buy up to ${COMMERCE.maxQuantityPerItem} units of an item per order. Cash on Delivery is available on orders up to ${formatPrice(COMMERCE.codLimit)} in serviceable pincodes.`,
    ],
  },
  {
    heading: 'Delivery',
    paragraphs: [
      `Standard delivery is free on orders of ${formatPrice(COMMERCE.freeDeliveryThreshold)} or more after coupons. Delivery dates shown are estimates and may change because of weather, holidays or courier delays.`,
    ],
  },
  {
    heading: 'Cancellations, returns and refunds',
    paragraphs: [
      'Orders can be cancelled until they ship. Eligible items can be returned within the return window shown on the product page, in their original condition and packaging.',
      'Refunds go to the original payment method within 5-7 business days after a cancellation or return pickup, or instantly to your BuyBucket Wallet if you choose it.',
    ],
  },
  {
    heading: 'Coupons and offers',
    paragraphs: [
      'Coupons have their own minimum order values, caps and expiry dates. One coupon can be used per order, and coupons cannot be exchanged for cash.',
    ],
  },
];

export default function TermsScreen() {
  return (
    <LegalDocument
      title="Terms of Use"
      updated="1 December 2026"
      intro={`These terms apply when you browse or shop on ${APP_NAME}. By using the app you agree to them.`}
      sections={SECTIONS}
    />
  );
}
