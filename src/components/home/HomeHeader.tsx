import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from '@/components/brand/Logo';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/context/ThemeContext';
import { useAddresses, useUnreadNotificationCount } from '@/hooks/queries/account';
import { useAuthStore } from '@/store/authStore';
import { useCheckoutStore } from '@/store/checkoutStore';

/** Brand bar, delivery location and search entry at the top of Home. */
export function HomeHeader() {
  const { colors, radius, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((state) => state.user);
  const unread = useUnreadNotificationCount();
  const { data: addresses, isPending } = useAddresses();
  const selectedAddressId = useCheckoutStore((state) => state.selectedAddressId);
  const address =
    addresses?.find((candidate) => candidate.id === selectedAddressId) ??
    addresses?.find((candidate) => candidate.isDefault) ??
    addresses?.[0];

  const firstName = user?.name.split(' ')[0];
  const location = address
    ? `${address.city} ${address.pincode}`
    : isPending
      ? 'Loading your location…'
      : 'Add a delivery address';

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing.sm, backgroundColor: colors.background }]}>
      <View style={[styles.row, { paddingHorizontal: spacing.lg }]}>
        <Logo size={30} />
        <View style={styles.actions}>
          <IconButton
            name="notifications-outline"
            onPress={() => router.push('/notifications')}
            accessibilityLabel={unread ? `Notifications, ${unread} unread` : 'Notifications'}
            badge={unread}
          />
        </View>
      </View>

      <Pressable
        onPress={() => router.push('/addresses?select=1')}
        accessibilityRole="button"
        accessibilityLabel={`Deliver to ${address ? `${address.fullName}, ${location}` : location}. Change address`}
        style={[styles.location, { paddingHorizontal: spacing.lg }]}>
        <Icon name="location" size={16} color="primary" />
        <Text variant="caption" color="textSecondary" numberOfLines={1} style={styles.locationText}>
          {address ? (
            <>
              Deliver to{' '}
              <Text variant="captionMedium">
                {firstName ?? address.fullName.split(' ')[0]} · {location}
              </Text>
            </>
          ) : (
            <Text variant="captionMedium">{location}</Text>
          )}
        </Text>
        <Icon name="chevron-down" size={14} color="textSecondary" />
      </Pressable>

      <Pressable
        onPress={() => router.push('/search')}
        accessibilityRole="search"
        accessibilityLabel="Search products"
        style={[
          styles.search,
          {
            marginHorizontal: spacing.lg,
            backgroundColor: colors.inputBackground,
            borderColor: colors.border,
            borderRadius: radius.md,
          },
        ]}>
        <Icon name="search" size={19} color="textMuted" />
        <Text variant="body" color="textMuted" style={styles.searchText} numberOfLines={1}>
          Search for products, brands and more
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 10,
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  location: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  locationText: {
    flexShrink: 1,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 46,
    paddingHorizontal: 14,
    gap: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  searchText: {
    flex: 1,
  },
});
