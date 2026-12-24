/** Shape of the mock backend's persisted database. */
import type {
  Address,
  AppNotification,
  CartItem,
  NotificationPreferences,
  OtpPurpose,
  PaymentIntent,
  Review,
  SavedPaymentMethod,
  SupportTicket,
  User,
  WishlistItem,
} from '@/types';

import type { StoredOrder } from './orders';

/** Bump when the shape changes; older databases are discarded and reseeded. */
export const DB_VERSION = 1;

export interface UserRecord extends User {
  /** null for accounts created with Google/Apple sign-in. */
  passwordHash: string | null;
  provider: 'password' | 'google' | 'apple';
}

export interface SessionRecord {
  userId: string;
  accessToken: string;
  refreshToken: string;
  accessExpiresAt: number;
  refreshExpiresAt: number;
}

/** Account details waiting for mobile number verification. */
export interface PendingSignup {
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  createdAt: number;
}

export interface OtpRecord {
  identifier: string;
  purpose: OtpPurpose;
  code: string;
  sentAt: number;
  expiresAt: number;
  attempts: number;
}

export interface ResetTokenRecord {
  token: string;
  userId: string;
  expiresAt: number;
}

export interface PaymentIntentRecord extends PaymentIntent {
  userId: string;
  status: 'created' | 'succeeded' | 'failed';
}

export interface UserData {
  cart: CartItem[];
  wishlist: WishlistItem[];
  addresses: Address[];
  paymentMethods: SavedPaymentMethod[];
  orders: StoredOrder[];
  notifications: AppNotification[];
  notificationPreferences: NotificationPreferences;
  helpfulReviewIds: string[];
  tickets: SupportTicket[];
}

export interface MockDatabase {
  version: number;
  createdAt: number;
  users: UserRecord[];
  sessions: SessionRecord[];
  pendingSignups: PendingSignup[];
  otps: OtpRecord[];
  resetTokens: ResetTokenRecord[];
  intents: PaymentIntentRecord[];
  data: Record<string, UserData>;
  /** Reviews written by shoppers in the app (generated catalog reviews are not stored). */
  reviews: (Review & { userId: string })[];
  /** Extra "helpful" votes per review id. */
  helpfulVotes: Record<string, number>;
  orderSequence: number;
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  push: true,
  email: true,
  sms: false,
  orderUpdates: true,
  offers: true,
  priceDrops: true,
};

export function emptyUserData(): UserData {
  return {
    cart: [],
    wishlist: [],
    addresses: [],
    paymentMethods: [],
    orders: [],
    notifications: [],
    notificationPreferences: { ...DEFAULT_NOTIFICATION_PREFERENCES },
    helpfulReviewIds: [],
    tickets: [],
  };
}
