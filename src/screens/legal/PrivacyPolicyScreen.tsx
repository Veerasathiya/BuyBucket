import { APP_NAME } from '@/constants/config';

import { LegalDocument, type LegalSection } from './LegalDocument';

const SECTIONS: LegalSection[] = [
  {
    heading: 'Information we collect',
    paragraphs: [
      'Account details you give us: your name, email address, mobile number and, if you choose, gender and date of birth.',
      'Order information: delivery addresses, the items you buy, and payment status. Card numbers are handled by our payment partner; we keep only the card brand and last four digits, and never your CVV.',
      'App usage such as products viewed and searches, so we can show relevant recommendations. Recently viewed items and search history are stored on your device.',
    ],
  },
  {
    heading: 'How we use your information',
    paragraphs: [
      'To process and deliver your orders, handle returns and refunds, and send order updates.',
      'To personalise recommendations and offers. You can turn off promotional notifications at any time in Notification settings.',
      'To prevent fraud and keep your account secure.',
    ],
  },
  {
    heading: 'Sharing',
    paragraphs: [
      'We share only what is needed with delivery partners (name, phone and address) and payment partners (amount and payment details you enter). We do not sell your personal data.',
    ],
  },
  {
    heading: 'Data security',
    paragraphs: [
      'Sign-in tokens are kept in the device keychain / keystore. Data is encrypted in transit, and payment data is processed by a PCI-DSS compliant gateway.',
    ],
  },
  {
    heading: 'Your choices',
    paragraphs: [
      'You can view and edit your profile and addresses in the app, remove saved payment methods, and ask us to delete your account by contacting support.',
    ],
  },
];

export default function PrivacyPolicyScreen() {
  return (
    <LegalDocument
      title="Privacy Policy"
      updated="1 December 2026"
      intro={`This policy explains what information ${APP_NAME} collects when you use the app, how we use it, and the choices you have.`}
      sections={SECTIONS}
    />
  );
}
