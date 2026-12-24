export type NotificationType = 'order' | 'offer' | 'account' | 'wishlist';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  /** In-app route to open when the notification is tapped. */
  link?: string;
  image?: string;
}

export interface NotificationPreferences {
  push: boolean;
  email: boolean;
  sms: boolean;
  orderUpdates: boolean;
  offers: boolean;
  priceDrops: boolean;
}

export type SupportTopic = 'order' | 'payment' | 'return' | 'account' | 'other';

export interface SupportTicketInput {
  topic: SupportTopic;
  orderNumber?: string;
  message: string;
}

export interface SupportTicket extends SupportTicketInput {
  id: string;
  status: 'open';
  createdAt: string;
}
