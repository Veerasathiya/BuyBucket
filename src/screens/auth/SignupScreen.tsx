import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Pressable, StyleSheet, View } from 'react-native';

import { AuthHeader, FormError, PasswordStrength, SocialButtons } from '@/components/auth/AuthParts';
import { Button, Checkbox, FormScrollView, FormTextField, Screen, Text } from '@/components/ui';
import { useRegister, useSocialLogin } from '@/hooks/queries/auth';
import { toApiError } from '@/services/api/errors';
import { useHeaderHeight } from '@/navigation/useHeaderHeight';
import { digitsOnly } from '@/utils/card';
import { applyServerErrors } from '@/utils/forms';
import { haptics } from '@/utils/haptics';
import { signupSchema, type SignupFormValues } from '@/utils/validation';

export default function SignupScreen() {
  const headerHeight = useHeaderHeight();
  const register = useRegister();
  const social = useSocialLogin();
  const [formError, setFormError] = useState<string>();

  const { control, handleSubmit, setError } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: '', email: '', phone: '', password: '', confirmPassword: '', acceptTerms: false },
    mode: 'onTouched',
  });
  const password = useWatch({ control, name: 'password' });

  const onSubmit = handleSubmit((values) => {
    setFormError(undefined);
    register.mutate(
      {
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        phone: values.phone,
        password: values.password,
      },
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
        onError: (error) => {
          haptics.error();
          const apiError = toApiError(error);
          if (apiError.code === 'EMAIL_TAKEN') {
            setError('email', { type: 'server', message: apiError.message });
            return;
          }
          if (apiError.code === 'PHONE_TAKEN') {
            setError('phone', { type: 'server', message: apiError.message });
            return;
          }
          setFormError(applyServerErrors(error, setError, ['name', 'email', 'phone', 'password']));
        },
      }
    );
  });

  return (
    <Screen>
      <FormScrollView headerOffset={headerHeight} contentContainerStyle={styles.content}>
        <AuthHeader title="Create your account" subtitle="Join BuyBucket for faster checkout, order tracking and exclusive offers." />

        <View style={styles.fields}>
          <FormTextField
            control={control}
            name="name"
            label="Full name"
            placeholder="e.g. Priya Sharma"
            leftIcon="person-outline"
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
          />
          <FormTextField
            control={control}
            name="email"
            label="Email address"
            placeholder="you@example.com"
            leftIcon="mail-outline"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
          />
          <FormTextField
            control={control}
            name="phone"
            label="Mobile number"
            placeholder="98765 43210"
            prefix="+91"
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            maxLength={10}
            transform={(text) => digitsOnly(text).slice(0, 10)}
            hint="We'll send an OTP to verify this number"
          />
          <FormTextField
            control={control}
            name="password"
            label="Password"
            placeholder="Create a strong password"
            leftIcon="lock-closed-outline"
            password
            autoComplete="new-password"
            textContentType="newPassword"
          />
          <PasswordStrength password={password} />
          <FormTextField
            control={control}
            name="confirmPassword"
            label="Confirm password"
            placeholder="Re-enter your password"
            leftIcon="lock-closed-outline"
            password
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="done"
          />
          <Controller
            control={control}
            name="acceptTerms"
            render={({ field, fieldState }) => (
              <Checkbox
                checked={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
                accessibilityLabel="I agree to the Terms of Use and Privacy Policy"
                label={
                  <Text variant="caption" color="textSecondary">
                    I agree to the{' '}
                    <Text variant="captionMedium" color="primary" onPress={() => router.push('/terms')}>
                      Terms of Use
                    </Text>{' '}
                    and{' '}
                    <Text variant="captionMedium" color="primary" onPress={() => router.push('/privacy-policy')}>
                      Privacy Policy
                    </Text>
                  </Text>
                }
              />
            )}
          />
        </View>

        <FormError message={formError} />
        <Button title="Create account" size="lg" fullWidth onPress={onSubmit} loading={register.isPending} disabled={social.isPending} />

        <SocialButtons
          onPress={(provider) =>
            social.mutate(provider, { onError: (error) => setFormError(toApiError(error).message) })
          }
          loadingProvider={social.isPending ? social.variables : null}
          disabled={register.isPending}
        />

        <View style={styles.login}>
          <Text variant="body" color="textSecondary">
            Already have an account?
          </Text>
          <Pressable onPress={() => router.back()} hitSlop={8} accessibilityRole="button">
            <Text variant="bodySemibold" color="primary">
              Log in
            </Text>
          </Pressable>
        </View>
      </FormScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 20,
    paddingTop: 4,
  },
  fields: {
    gap: 14,
  },
  login: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
});
