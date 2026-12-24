import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { FormError } from '@/components/auth/AuthParts';
import { Avatar, Button, Chip, EmptyState, FormScrollView, FormTextField, Screen, Text } from '@/components/ui';
import { useToast } from '@/context/ToastContext';
import { useUpdateProfile } from '@/hooks/queries/account';
import { useHeaderHeight } from '@/navigation/useHeaderHeight';
import { useAuthStore } from '@/store/authStore';
import type { Gender, User } from '@/types';
import { digitsOnly } from '@/utils/card';
import { formatDate } from '@/utils/format';
import { applyServerErrors } from '@/utils/forms';
import { dobToIso, isoToDob, profileSchema, type ProfileFormValues } from '@/utils/validation';

const GENDERS: { value: Gender | undefined; label: string }[] = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'other', label: 'Other' },
  { value: undefined, label: 'Prefer not to say' },
];

/** "01021995" -> "01/02/1995" while typing. */
function formatDob(text: string): string {
  const digits = digitsOnly(text).slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function ProfileForm({ user }: { user: User }) {
  const toast = useToast();
  const headerHeight = useHeaderHeight();
  const updateProfile = useUpdateProfile();
  const [formError, setFormError] = useState<string>();
  const { control, handleSubmit, setError, formState } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user.name,
      email: user.email,
      phone: user.phone,
      gender: user.gender,
      dateOfBirth: isoToDob(user.dateOfBirth),
    },
    mode: 'onTouched',
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(undefined);
    try {
      await updateProfile.mutateAsync({ ...values, dateOfBirth: dobToIso(values.dateOfBirth) });
      toast.show({ message: 'Profile updated', type: 'success' });
      router.back();
    } catch (error) {
      setFormError(applyServerErrors(error, setError, ['name', 'email', 'phone', 'dateOfBirth']));
    }
  });

  return (
    <Screen>
      <FormScrollView
        headerOffset={headerHeight}
        contentContainerStyle={styles.content}
        footer={
          <Button
            title="Save changes"
            onPress={() => onSubmit()}
            loading={formState.isSubmitting}
            disabled={!formState.isDirty}
            fullWidth
            size="lg"
          />
        }>
        <View style={styles.header}>
          <Avatar name={user.name} uri={user.avatarUrl} size={84} />
          <Text variant="small" color="textMuted">
            Member since {formatDate(user.createdAt, 'long')}
          </Text>
        </View>

        {formError ? <FormError message={formError} /> : null}

        <FormTextField control={control} name="name" label="Full name" autoCapitalize="words" autoComplete="name" />
        <FormTextField
          control={control}
          name="email"
          label="Email"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />
        <FormTextField
          control={control}
          name="phone"
          label="Mobile number"
          prefix="+91"
          keyboardType="phone-pad"
          maxLength={10}
          transform={digitsOnly}
          autoComplete="tel"
        />
        <FormTextField
          control={control}
          name="dateOfBirth"
          label="Date of birth (optional)"
          placeholder="DD/MM/YYYY"
          keyboardType="number-pad"
          maxLength={10}
          transform={formatDob}
          hint="We'll send you a birthday treat"
        />
        <View style={styles.gender}>
          <Text variant="captionMedium" color="textSecondary">
            Gender (optional)
          </Text>
          <Controller
            control={control}
            name="gender"
            render={({ field }) => (
              <View style={styles.chips}>
                {GENDERS.map((option) => (
                  <Chip
                    key={option.label}
                    label={option.label}
                    selected={field.value === option.value}
                    onPress={() => field.onChange(option.value)}
                  />
                ))}
              </View>
            )}
          />
        </View>
      </FormScrollView>
    </Screen>
  );
}

export default function EditProfileScreen() {
  const user = useAuthStore((state) => state.user);
  if (!user) {
    return (
      <Screen>
        <EmptyState icon="person-outline" title="You're signed out" message="Log in again to edit your profile." />
      </Screen>
    );
  }
  return <ProfileForm user={user} />;
}

const styles = StyleSheet.create({
  content: {
    gap: 14,
  },
  header: {
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  gender: {
    gap: 8,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
