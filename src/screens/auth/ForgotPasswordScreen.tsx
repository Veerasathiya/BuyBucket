import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { StyleSheet } from 'react-native';

import { AuthHeader, FormError } from '@/components/auth/AuthParts';
import { Button, FormScrollView, FormTextField, Screen } from '@/components/ui';
import { useSendOtp } from '@/hooks/queries/auth';
import { useHeaderHeight } from '@/navigation/useHeaderHeight';
import { toApiError } from '@/services/api/errors';
import { digitsOnly } from '@/utils/card';
import { forgotPasswordSchema, isPhone, type ForgotPasswordFormValues } from '@/utils/validation';

export default function ForgotPasswordScreen() {
  const headerHeight = useHeaderHeight();
  const sendOtp = useSendOtp();
  const [formError, setFormError] = useState<string>();
  const { control, handleSubmit } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { identifier: '' },
    mode: 'onTouched',
  });

  const onSubmit = handleSubmit(({ identifier }) => {
    setFormError(undefined);
    const normalized = isPhone(identifier) ? digitsOnly(identifier) : identifier.trim().toLowerCase();
    sendOtp.mutate(
      { identifier: normalized, purpose: 'reset_password' },
      {
        onSuccess: (challenge) =>
          router.push({
            pathname: '/otp-verification',
            params: {
              identifier: challenge.identifier,
              masked: challenge.maskedIdentifier,
              purpose: challenge.purpose,
              resendAt: String(Date.now() + challenge.resendInSeconds * 1000),
            },
          }),
        onError: (error) => setFormError(toApiError(error).message),
      }
    );
  });

  return (
    <Screen>
      <FormScrollView
        headerOffset={headerHeight}
        contentContainerStyle={styles.content}
        footer={<Button title="Send code" size="lg" fullWidth onPress={onSubmit} loading={sendOtp.isPending} />}>
        <AuthHeader
          icon="key-outline"
          title="Forgot password?"
          subtitle="Enter the email or mobile number linked to your account and we’ll send you a verification code."
        />
        <FormTextField
          control={control}
          name="identifier"
          label="Email or mobile number"
          placeholder="you@example.com or 98765 43210"
          leftIcon="person-circle-outline"
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="username"
          textContentType="username"
          returnKeyType="send"
          onSubmitEditing={() => onSubmit()}
          autoFocus
        />
        <FormError message={formError} />
      </FormScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 22,
    paddingTop: 4,
  },
});
