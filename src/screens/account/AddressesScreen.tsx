import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { AddressCard } from '@/components/checkout/AddressCard';
import { EmptyState, ErrorState, Icon, Screen, Skeleton, Text } from '@/components/ui';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { useAddresses, useDeleteAddress, useMakeDefaultAddress } from '@/hooks/queries/account';
import { useRefresh } from '@/hooks/useRefresh';
import { getErrorMessage } from '@/services/api/errors';
import { selectAddress, useAppDispatch, useAppSelector } from '@/store';
import type { Address } from '@/types';

/** Saved addresses. With `?select=1` it picks the delivery address for checkout. */
export default function AddressesScreen() {
  const params = useLocalSearchParams<{ select?: string }>();
  const selecting = params.select === '1';
  const { colors, radius, spacing } = useTheme();
  const toast = useToast();
  const addresses = useAddresses();
  const deleteAddress = useDeleteAddress();
  const makeDefault = useMakeDefaultAddress();
  const selectedAddressId = useAppSelector((state) => state.checkout.selectedAddressId);
  const dispatch = useAppDispatch();
  const { refreshing, onRefresh } = useRefresh(() => addresses.refetch());

  const list = addresses.data ?? [];
  const effectiveSelectedId =
    list.find((address) => address.id === selectedAddressId)?.id ?? list.find((address) => address.isDefault)?.id;

  const addNew = () => router.push(selecting ? '/addresses/form?select=1&dismiss=2' : '/addresses/form');

  const confirmDelete = (address: Address) => {
    Alert.alert('Remove address?', `${address.fullName}, ${address.line1} will be removed from your saved addresses.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () =>
          deleteAddress.mutate(address.id, {
            onSuccess: () => {
              if (selectedAddressId === address.id) dispatch(selectAddress(null));
              toast.show({ message: 'Address removed', type: 'success' });
            },
            onError: (error) => toast.show({ message: getErrorMessage(error), type: 'error' }),
          }),
      },
    ]);
  };

  const setAsDefault = (address: Address) =>
    makeDefault.mutate(address.id, {
      onSuccess: () => toast.show({ message: `${address.fullName}'s address is now your default`, type: 'success' }),
      onError: (error) => toast.show({ message: getErrorMessage(error), type: 'error' }),
    });

  const header = (
    <Pressable
      onPress={addNew}
      accessibilityRole="button"
      accessibilityLabel="Add a new address"
      style={[styles.addCard, { borderColor: colors.primary, borderRadius: radius.lg, backgroundColor: colors.primarySoft }]}>
      <Icon name="add-circle" size={22} color="primary" />
      <Text variant="bodySemibold" color="primary">
        Add a new address
      </Text>
    </Pressable>
  );

  return (
    <Screen background="backgroundAlt">
      <Stack.Screen options={{ title: selecting ? 'Select delivery address' : 'My addresses' }} />
      {addresses.isPending ? (
        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          {header}
          {[0, 1].map((key) => (
            <Skeleton key={key} height={140} radius={16} />
          ))}
        </View>
      ) : addresses.isError ? (
        <ErrorState error={addresses.error} onRetry={() => addresses.refetch()} />
      ) : (
        <FlatList
          data={list}
          keyExtractor={(address) => address.id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, flexGrow: 1 }}
          ListHeaderComponent={list.length ? header : undefined}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          ListEmptyComponent={
            <EmptyState
              icon="location-outline"
              title="No saved addresses"
              message="Add an address to get your orders delivered faster."
              actionLabel="Add address"
              onAction={addNew}
            />
          }
          renderItem={({ item }) => (
            <AddressCard
              address={item}
              selectable={selecting}
              selected={item.id === effectiveSelectedId}
              onPress={
                selecting
                  ? () => {
                      dispatch(selectAddress(item.id));
                      router.back();
                    }
                  : undefined
              }
              onEdit={() => router.push(`/addresses/form?id=${item.id}`)}
              onDelete={() => confirmDelete(item)}
              onMakeDefault={() => setAsDefault(item)}
            />
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  addCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
});
