import type { AppNotification, NotificationPreferences } from '@/types';

import { http } from './api/client';
import { ENDPOINTS } from './api/endpoints';

export const notificationService = {
  getNotifications: () => http.get<AppNotification[]>(ENDPOINTS.notifications.list),
  markRead: (id: string) => http.post<AppNotification>(ENDPOINTS.notifications.read(id)),
  markAllRead: () => http.post<{ success: true }>(ENDPOINTS.notifications.readAll),
  getPreferences: () => http.get<NotificationPreferences>(ENDPOINTS.notifications.preferences),
  updatePreferences: (preferences: NotificationPreferences) =>
    http.put<NotificationPreferences>(ENDPOINTS.notifications.preferences, preferences),
};
