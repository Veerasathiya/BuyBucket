import { Stack } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Switch, View } from 'react-native';

import { BottomSheet, Divider, EmptyState, ErrorState, Icon, IconButton, Screen, Skeleton, Text } from '@/components/ui';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationPreferences,
  useNotifications,
  useUpdateNotificationPreferences,
} from '@/hooks/queries/account';
import { useCoarseNow } from '@/hooks/useNow';
import { useRefresh } from '@/hooks/useRefresh';
import { openInAppLink } from '@/navigation/tabs';
import { getErrorMessage } from '@/services/api/errors';
import type { AppNotification, IconName, NotificationPreferences, NotificationType } from '@/types';
import { formatRelativeTime } from '@/utils/format';

const TYPE_ICON: Record<NotificationType, IconName> = {
  order: 'cube-outline',
  offer: 'pricetag-outline',
  account: 'person-circle-outline',
  wishlist: 'heart-outline',
};

const PREFERENCE_ROWS: { key: keyof NotificationPreferences; title: string; subtitle: string }[] = [
  { key: 'push', title: 'Push notifications', subtitle: 'Alerts on this device' },
  { key: 'email', title: 'Email', subtitle: 'Order receipts and updates' },
  { key: 'sms', title: 'SMS', subtitle: 'Delivery updates by text' },
  { key: 'orderUpdates', title: 'Order updates', subtitle: 'Shipping, delivery and refunds' },
  { key: 'offers', title: 'Offers & deals', subtitle: 'Sales, coupons and new arrivals' },
  { key: 'priceDrops', title: 'Price drops', subtitle: 'When wishlist items get cheaper' },
];

function NotificationRow({ notification, now, onPress }: { notification: AppNotification; now: number; onPress: () => void }) {
  const { colors, radius } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${notification.read ? '' : 'Unread. '}${notification.title}. ${notification.body}`}
      style={({ pressed }) => [
        styles.row,
        {
          borderRadius: radius.lg,
          backgroundColor: notification.read ? colors.surface : colors.primarySoft,
          borderColor: colors.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}>
      <View style={[styles.iconCircle, { backgroundColor: notification.read ? colors.surfaceMuted : colors.surface }]}>
        <Icon name={TYPE_ICON[notification.type]} size={20} color="primary" />
      </View>
      <View style={styles.flex}>
        <View style={styles.titleRow}>
          <Text variant={notification.read ? 'bodyMedium' : 'bodySemibold'} style={styles.flex} numberOfLines={2}>
            {notification.title}
          </Text>
          {!notification.read ? <View style={[styles.dot, { backgroundColor: colors.accent }]} /> : null}
        </View>
        <Text variant="caption" color="textSecondary" numberOfLines={3}>
          {notification.body}
        </Text>
        <Text variant="small" color="textMuted" style={styles.time}>
          {formatRelativeTime(notification.createdAt, now)}
        </Text>
      </View>
    </Pressable>
  );
}

function PreferencesSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const toast = useToast();
  const preferences = useNotificationPreferences();
  const update = useUpdateNotificationPreferences();

  const toggle = (key: keyof NotificationPreferences, value: boolean) => {
    if (!preferences.data) return;
    update.mutate(
      { ...preferences.data, [key]: value },
      { onError: (error) => toast.show({ message: getErrorMessage(error), type: 'error' }) }
    );
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Notification settings">
      {preferences.isPending ? (
        <Skeleton height={240} />
      ) : preferences.isError ? (
        <ErrorState error={preferences.error} onRetry={() => preferences.refetch()} compact />
      ) : (
        PREFERENCE_ROWS.map((row, index) => (
          <View key={row.key}>
            {index === 3 ? (
              <Text variant="overline" color="textSecondary" style={styles.groupLabel}>
                WHAT TO NOTIFY ME ABOUT
              </Text>
            ) : index > 0 ? (
              <Divider />
            ) : (
              <Text variant="overline" color="textSecondary" style={styles.groupLabel}>
                CHANNELS
              </Text>
            )}
            <View style={styles.prefRow}>
              <View style={styles.flex}>
                <Text variant="bodyMedium">{row.title}</Text>
                <Text variant="small" color="textSecondary">
                  {row.subtitle}
                </Text>
              </View>
              <Switch
                value={preferences.data[row.key]}
                onValueChange={(value) => toggle(row.key, value)}
                trackColor={{ true: colors.primary, false: colors.borderStrong }}
                accessibilityLabel={row.title}
              />
            </View>
          </View>
        ))
      )}
    </BottomSheet>
  );
}

export default function NotificationsScreen() {
  const { spacing, colors } = useTheme();
  const now = useCoarseNow();
  const notifications = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { refreshing, onRefresh } = useRefresh(() => notifications.refetch());
  const unread = (notifications.data ?? []).filter((notification) => !notification.read).length;

  const open = (notification: AppNotification) => {
    if (!notification.read) markRead.mutate(notification.id);
    openInAppLink(notification.link);
  };

  return (
    <Screen background="backgroundAlt">
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={styles.headerActions}>
              {unread > 0 ? (
                <Pressable onPress={() => markAll.mutate()} hitSlop={8} accessibilityRole="button">
                  <Text variant="captionMedium" color="primary">
                    Mark all read
                  </Text>
                </Pressable>
              ) : null}
              <IconButton name="settings-outline" accessibilityLabel="Notification settings" onPress={() => setSettingsOpen(true)} />
            </View>
          ),
        }}
      />
      {notifications.isPending ? (
        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          {[0, 1, 2, 3].map((key) => (
            <Skeleton key={key} height={96} radius={16} />
          ))}
        </View>
      ) : notifications.isError ? (
        <ErrorState error={notifications.error} onRetry={() => notifications.refetch()} />
      ) : (
        <FlatList
          data={notifications.data}
          keyExtractor={(notification) => notification.id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm, flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          renderItem={({ item }) => <NotificationRow notification={item} now={now} onPress={() => open(item)} />}
          ListEmptyComponent={
            <EmptyState
              icon="notifications-outline"
              title="You're all caught up"
              message="Order updates, offers and price drops will show up here."
            />
          }
        />
      )}
      <PreferencesSheet visible={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 6,
  },
  time: {
    marginTop: 4,
  },
  groupLabel: {
    marginTop: 8,
    marginBottom: 4,
  },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
});
