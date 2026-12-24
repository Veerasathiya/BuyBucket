import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar, Card, Icon, ListItem, Screen, SegmentedControl, Text } from '@/components/ui';
import { ENV } from '@/constants/config';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { useUnreadNotificationCount } from '@/hooks/queries/account';
import { useLogout } from '@/hooks/queries/auth';
import { openTab } from '@/navigation/tabs';
import { useAuthStore } from '@/store/authStore';
import { useCartStore } from '@/store/cartStore';
import { usePreferencesStore } from '@/store/preferencesStore';
import { useWishlistStore } from '@/store/wishlistStore';
import { brandColors, type ThemePreference } from '@/theme';
import type { IconName } from '@/types';
import { formatPhone } from '@/utils/format';

function QuickAction({ icon, label, onPress, badge }: { icon: IconName; label: string; onPress: () => void; badge?: number }) {
  const { colors, radius } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={badge ? `${label}, ${badge}` : label}
      style={({ pressed }) => [
        styles.quick,
        { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.lg, opacity: pressed ? 0.75 : 1 },
      ]}>
      <View>
        <Icon name={icon} size={24} color="primary" />
        {badge ? (
          <View style={[styles.quickBadge, { backgroundColor: colors.accent, borderColor: colors.surface }]}>
            <Text variant="tiny" color="onAccent" style={styles.quickBadgeText}>
              {badge > 99 ? '99+' : badge}
            </Text>
          </View>
        ) : null}
      </View>
      <Text variant="small">{label}</Text>
    </Pressable>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text variant="overline" color="textMuted" style={styles.sectionTitle}>
        {title}
      </Text>
      <Card padding={0} style={styles.sectionCard}>
        {children}
      </Card>
    </View>
  );
}

export default function ProfileScreen() {
  const { spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const user = useAuthStore((state) => state.user);
  const unread = useUnreadNotificationCount();
  const wishlistCount = useWishlistStore((state) => state.items.length);
  const cartCount = useCartStore((state) => state.items.length);
  const themePreference = usePreferencesStore((state) => state.themePreference);
  const setThemePreference = usePreferencesStore((state) => state.setThemePreference);
  const logout = useLogout();

  const confirmLogout = () => {
    const warning = cartCount > 0 ? ' Items in your cart are saved to your account.' : '';
    Alert.alert('Log out?', `You'll need to log in again to place orders.${warning}`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: () =>
          logout.mutate(undefined, {
            onSuccess: () => toast.show({ message: 'You have been logged out', type: 'info' }),
          }),
      },
    ]);
  };

  return (
    <Screen background="backgroundAlt">
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.md, paddingHorizontal: spacing.lg }]}
        showsVerticalScrollIndicator={false}>
        <Text variant="h1" accessibilityRole="header">
          My account
        </Text>

        <Pressable
          onPress={() => router.push('/edit-profile')}
          accessibilityRole="button"
          accessibilityLabel="Edit profile"
          style={({ pressed }) => [
            styles.profile,
            {
              backgroundColor: brandColors.violet,
              opacity: pressed ? 0.92 : 1,
              backgroundImage: `linear-gradient(135deg, ${brandColors.violet}, ${brandColors.violetLight})`,
            },
          ]}>
          <Avatar name={user?.name ?? 'Guest'} uri={user?.avatarUrl} size={60} />
          <View style={styles.profileText}>
            <Text variant="h3" style={styles.white} numberOfLines={1}>
              {user?.name}
            </Text>
            <Text variant="caption" style={styles.whiteMuted} numberOfLines={1}>
              {user?.email}
            </Text>
            {user?.phone ? (
              <Text variant="caption" style={styles.whiteMuted}>
                {formatPhone(user.phone)}
              </Text>
            ) : null}
          </View>
          <View style={styles.editPill}>
            <Icon name="create-outline" size={16} color="#FFFFFF" />
          </View>
        </Pressable>

        <View style={styles.quickRow}>
          <QuickAction icon="cube-outline" label="Orders" onPress={() => router.push('/orders')} />
          <QuickAction icon="heart-outline" label="Wishlist" onPress={() => openTab('/wishlist')} badge={wishlistCount} />
          <QuickAction icon="location-outline" label="Addresses" onPress={() => router.push('/addresses')} />
          <QuickAction icon="notifications-outline" label="Alerts" onPress={() => router.push('/notifications')} badge={unread} />
        </View>

        <Section title="My account">
          <ListItem icon="person-outline" title="Profile details" subtitle="Name, email, mobile" onPress={() => router.push('/edit-profile')} />
          <ListItem icon="receipt-outline" title="My orders" subtitle="Track, cancel or return" onPress={() => router.push('/orders')} />
          <ListItem icon="home-outline" title="Manage addresses" onPress={() => router.push('/addresses')} />
          <ListItem icon="card-outline" title="Saved payment methods" subtitle="Cards and UPI IDs" onPress={() => router.push('/payment-methods')} />
          <ListItem icon="notifications-outline" title="Notifications" badge={unread} onPress={() => router.push('/notifications')} />
        </Section>

        <Section title="Appearance">
          <View style={styles.appearance}>
            <View style={styles.appearanceText}>
              <Text variant="bodyMedium">Theme</Text>
              <Text variant="small" color="textSecondary">
                “System” follows your device setting
              </Text>
            </View>
            <SegmentedControl<ThemePreference>
              options={[
                { label: 'System', value: 'system', icon: 'phone-portrait-outline' },
                { label: 'Light', value: 'light', icon: 'sunny-outline' },
                { label: 'Dark', value: 'dark', icon: 'moon-outline' },
              ]}
              value={themePreference}
              onChange={setThemePreference}
            />
          </View>
        </Section>

        <Section title="Help & legal">
          <ListItem icon="help-buoy-outline" title="Help & support" subtitle="FAQs, contact us" onPress={() => router.push('/help')} />
          <ListItem icon="shield-outline" title="Privacy policy" onPress={() => router.push('/privacy-policy')} />
          <ListItem icon="document-text-outline" title="Terms of use" onPress={() => router.push('/terms')} />
        </Section>

        <Card padding={0} style={styles.sectionCard}>
          <ListItem icon="log-out-outline" title={logout.isPending ? 'Logging out…' : 'Log out'} destructive showChevron={false} onPress={confirmLogout} />
        </Card>

        <Text variant="small" color="textMuted" align="center">
          BuyBucket v{Constants.expoConfig?.version ?? '1.0.0'}
          {ENV.useMockApi ? ' · Demo data' : ''}
        </Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 18,
    paddingBottom: 32,
  },
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 20,
  },
  profileText: {
    flex: 1,
    gap: 2,
  },
  white: {
    color: '#FFFFFF',
  },
  whiteMuted: {
    color: 'rgba(255, 255, 255, 0.85)',
  },
  editPill: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  quickRow: {
    flexDirection: 'row',
    gap: 10,
  },
  quick: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  quickBadge: {
    position: 'absolute',
    top: -6,
    right: -12,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickBadgeText: {
    fontSize: 9,
    letterSpacing: 0,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    paddingHorizontal: 4,
  },
  sectionCard: {
    overflow: 'hidden',
  },
  appearance: {
    padding: 16,
    gap: 12,
  },
  appearanceText: {
    gap: 2,
  },
});
