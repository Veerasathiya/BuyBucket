import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { AuthHeader, FormError, PasswordStrength } from '@/components/auth/AuthParts';
import { Button, EmptyState, FormScrollView, FormTextField, Screen } from '@/components/ui';
import { useToast } from '@/context/ToastContext';
import { useResetPassword } from '@/hooks/queries/auth';
import { useHeaderHeight } from '@/navigation/useHeaderHeight';
import { toApiError } from '@/services/api/errors';
import { haptics } from '@/utils/haptics';
import { resetPasswordSchema, type ResetPasswordFormValues } from '@/utils/validation';

export default function ResetPasswordScreen() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const headerHeight = useHeaderHeight();
  const toast = useToast();
  const resetPassword = useResetPassword();
  const [formError, setFormError] = useState<{ message: string; expired?: boolean }>();
  const { control, handleSubmit, setError } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
    mode: 'onTouched',
  });
  const password = useWatch({ control, name: 'password' });

  if (!token) {
    return (
      <Screen>
        <EmptyState
          icon="time-outline"
          title="Reset link expired"
          message="Request a new verification code to reset your password."
          actionLabel="Request new code"
          onAction={() => router.replace('/forgot-password')}
        />
      </Screen>
    );
  }

  const onSubmit = handleSubmit((values) => {
    setFormError(undefined);
    resetPassword.mutate(
      { resetToken: token, password: values.password },
      {
        onSuccess: () => {
          haptics.success();
          toast.show({ message: 'Password updated. Log in with your new password.', type: 'success' });
          router.dismissTo('/login');
        },
        onError: (error) => {
          haptics.error();
          const apiError = toApiError(error);
          if (apiError.details?.password) {
            setError('password', { type: 'server', message: apiError.details.password });
            return;
          }
          setFormError({ message: apiError.message, expired: apiError.code === 'RESET_EXPIRED' });
        },
      }
    );
  });

  return (
    <Screen>
      <FormScrollView
        headerOffset={headerHeight}
        contentContainerStyle={styles.content}
        footer={<Button title="Update password" size="lg" fullWidth onPress={onSubmit} loading={resetPassword.isPending} />}>
        <AuthHeader
          icon="shield-checkmark-outline"
          title="Set a new password"
          subtitle="Your new password must be different from your previous one. You’ll be signed out on other devices."
        />
        <View style={styles.fields}>
          <FormTextField
            control={control}
            name="password"
            label="New password"
            placeholder="Create a strong password"
            leftIcon="lock-closed-outline"
            password
            autoComplete="new-password"
            textContentType="newPassword"
            autoFocus
          />
          <PasswordStrength password={password} />
          <FormTextField
            control={control}
            name="confirmPassword"
            label="Confirm new password"
            placeholder="Re-enter your new password"
            leftIcon="lock-closed-outline"
            password
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="done"
            onSubmitEditing={() => onSubmit()}
          />
        </View>
        <FormError
          message={formError?.message}
          action={formError?.expired ? { label: 'Request a new code', onPress: () => router.replace('/forgot-password') } : undefined}
        />
      </FormScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 22,
    paddingTop: 4,
  },
  fields: {
    gap: 14,
  },
});
