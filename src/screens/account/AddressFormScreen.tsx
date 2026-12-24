import { zodResolver } from '@hookform/resolvers/zod';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { FormError } from '@/components/auth/AuthParts';
import { StatePicker } from '@/components/checkout/StatePicker';
import { Button, Checkbox, Chip, EmptyState, FormScrollView, FormTextField, Icon, LoadingState, Screen, Text } from '@/components/ui';
import { useToast } from '@/context/ToastContext';
import { useAddresses, useSaveAddress } from '@/hooks/queries/account';
import { useDeliveryEstimate } from '@/hooks/queries/catalog';
import { useHeaderHeight } from '@/navigation/useHeaderHeight';
import { useAuthStore } from '@/store/authStore';
import { useCheckoutStore } from '@/store/checkoutStore';
import type { Address, AddressType } from '@/types';
import { ADDRESS_TYPE_META } from '@/utils/address';
import { digitsOnly } from '@/utils/card';
import { applyServerErrors } from '@/utils/forms';
import { addressSchema, PATTERNS, type AddressFormValues } from '@/utils/validation';

const FIELDS = ['fullName', 'phone', 'pincode', 'line1', 'line2', 'landmark', 'city', 'state', 'type'] as const;
const TYPES: AddressType[] = ['home', 'work', 'other'];

function PincodeStatus({ pincode }: { pincode: string }) {
  const valid = PATTERNS.pincode.test(pincode);
  const estimate = useDeliveryEstimate(valid ? pincode : undefined);
  if (!valid) return null;
  if (estimate.isPending) {
    return (
      <Text variant="small" color="textMuted">
        Checking delivery for {pincode}…
      </Text>
    );
  }
  if (!estimate.data) return null;
  const { serviceable, city, state, codAvailable } = estimate.data;
  return (
    <View style={styles.status}>
      <Icon name={serviceable ? 'checkmark-circle' : 'alert-circle'} size={14} color={serviceable ? 'success' : 'warning'} />
      <Text variant="small" color={serviceable ? 'success' : 'warning'} style={styles.flex}>
        {serviceable
          ? `We deliver to ${city ? `${city}, ` : ''}${state ?? 'this area'}${codAvailable ? ' · COD available' : ''}`
          : 'We don’t deliver to this pincode yet. You can still save the address.'}
      </Text>
    </View>
  );
}

interface AddressFormProps {
  existing?: Address;
  /** Select the saved address for checkout and return. */
  selectAfterSave: boolean;
  /** Screens to close after saving (2 when opened from the address picker). */
  dismissCount: number;
  isFirstAddress: boolean;
}

function AddressForm({ existing, selectAfterSave, dismissCount, isFirstAddress }: AddressFormProps) {
  const user = useAuthStore((state) => state.user);
  const selectAddress = useCheckoutStore((state) => state.selectAddress);
  const saveAddress = useSaveAddress();
  const toast = useToast();
  const headerHeight = useHeaderHeight();
  const [formError, setFormError] = useState<string>();

  const { control, handleSubmit, setError, setValue, getValues, formState } = useForm<AddressFormValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: existing
      ? { ...existing, landmark: existing.landmark ?? '' }
      : {
          fullName: user?.name ?? '',
          phone: user?.phone ?? '',
          pincode: '',
          line1: '',
          line2: '',
          landmark: '',
          city: '',
          state: '',
          type: 'home',
          isDefault: isFirstAddress,
        },
    mode: 'onTouched',
  });

  // Fill city and state from the pincode, unless the shopper typed their own.
  const pincode = useWatch({ control, name: 'pincode' });
  const estimate = useDeliveryEstimate(PATTERNS.pincode.test(pincode) ? pincode : undefined);
  const autofilled = useRef({ city: '', state: '' });
  useEffect(() => {
    const data = estimate.data;
    if (!data || data.pincode !== pincode) return;
    const current = getValues();
    if (data.city && (!current.city || current.city === autofilled.current.city)) {
      setValue('city', data.city, { shouldValidate: true });
      autofilled.current.city = data.city;
    }
    if (data.state && (!current.state || current.state === autofilled.current.state)) {
      setValue('state', data.state, { shouldValidate: true });
      autofilled.current.state = data.state;
    }
  }, [estimate.data, pincode, getValues, setValue]);

  const onSubmit = handleSubmit(async (values) => {
    setFormError(undefined);
    try {
      const saved = await saveAddress.mutateAsync({
        id: existing?.id,
        input: { ...values, landmark: values.landmark || undefined },
      });
      if (selectAfterSave) selectAddress(saved.id);
      toast.show({ message: existing ? 'Address updated' : 'Address saved', type: 'success' });
      router.dismiss(dismissCount);
    } catch (error) {
      setFormError(applyServerErrors(error, setError, FIELDS));
    }
  });

  return (
    <Screen>
      <Stack.Screen options={{ title: existing ? 'Edit address' : 'Add address' }} />
      <FormScrollView
        headerOffset={headerHeight}
        contentContainerStyle={styles.content}
        footer={
          <Button
            title={existing ? 'Save changes' : 'Save address'}
            onPress={() => onSubmit()}
            loading={formState.isSubmitting}
            fullWidth
            size="lg"
          />
        }>
        {formError ? <FormError message={formError} /> : null}

        <Text variant="overline" color="textSecondary">
          CONTACT DETAILS
        </Text>
        <FormTextField control={control} name="fullName" label="Full name" autoCapitalize="words" autoComplete="name" />
        <FormTextField
          control={control}
          name="phone"
          label="Mobile number"
          prefix="+91"
          keyboardType="phone-pad"
          maxLength={10}
          transform={digitsOnly}
          autoComplete="tel"
          hint="We may call this number about the delivery"
        />

        <Text variant="overline" color="textSecondary" style={styles.sectionLabel}>
          ADDRESS
        </Text>
        <View style={styles.gap}>
          <FormTextField
            control={control}
            name="pincode"
            label="Pincode"
            keyboardType="number-pad"
            maxLength={6}
            transform={digitsOnly}
            autoComplete="postal-code"
            leftIcon="navigate-outline"
          />
          <PincodeStatus pincode={pincode} />
        </View>
        <FormTextField
          control={control}
          name="line1"
          label="Flat, house no., building"
          placeholder="e.g. 4B, Lakeview Residency"
          autoComplete="street-address"
        />
        <FormTextField control={control} name="line2" label="Area, street, sector" placeholder="e.g. 80 Feet Road, Koramangala" />
        <FormTextField control={control} name="landmark" label="Landmark (optional)" placeholder="e.g. Near City Mall" />
        <View style={styles.row}>
          <FormTextField control={control} name="city" label="City" autoCapitalize="words" containerStyle={styles.flex} />
        </View>
        <Controller
          control={control}
          name="state"
          render={({ field, fieldState }) => (
            <StatePicker value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
          )}
        />

        <Text variant="overline" color="textSecondary" style={styles.sectionLabel}>
          SAVE AS
        </Text>
        <Controller
          control={control}
          name="type"
          render={({ field }) => (
            <View style={styles.chips}>
              {TYPES.map((type) => (
                <Chip
                  key={type}
                  label={ADDRESS_TYPE_META[type].label}
                  icon={ADDRESS_TYPE_META[type].icon}
                  selected={field.value === type}
                  onPress={() => field.onChange(type)}
                />
              ))}
            </View>
          )}
        />
        <Controller
          control={control}
          name="isDefault"
          render={({ field }) => (
            <Checkbox
              checked={field.value}
              onChange={field.onChange}
              disabled={existing?.isDefault}
              label={existing?.isDefault ? 'This is your default address' : 'Make this my default address'}
            />
          )}
        />
      </FormScrollView>
    </Screen>
  );
}

/** Add (`/addresses/form`) or edit (`?id=`) an address. `?select=1` selects it for checkout. */
export default function AddressFormScreen() {
  const params = useLocalSearchParams<{ id?: string; select?: string; dismiss?: string }>();
  const addresses = useAddresses();
  const existing = params.id ? addresses.data?.find((address) => address.id === params.id) : undefined;

  if (params.id && addresses.isPending) return <LoadingState />;
  if (params.id && !existing) {
    return (
      <Screen>
        <EmptyState
          icon="location-outline"
          title="Address not found"
          message="It may have been removed on another device."
          actionLabel="Go back"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  return (
    <AddressForm
      key={existing?.id ?? 'new'}
      existing={existing}
      selectAfterSave={params.select === '1'}
      dismissCount={params.dismiss === '2' ? 2 : 1}
      isFirstAddress={(addresses.data?.length ?? 0) === 0}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 14,
  },
  sectionLabel: {
    marginTop: 8,
  },
  gap: {
    gap: 6,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 2,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  chips: {
    flexDirection: 'row',
    gap: 8,
  },
  flex: {
    flex: 1,
  },
});
