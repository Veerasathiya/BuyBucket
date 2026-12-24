import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AuthHeader,
  DEMO_LOGIN_TEXT,
  DemoHint,
  FormError,
  LegalNotice,
  SocialButtons,
} from '@/components/auth/AuthParts';
import { Logo } from '@/components/brand/Logo';
import { Button, FormScrollView, FormTextField, Screen, SegmentedControl, Text } from '@/components/ui';
import { MOCK_HINTS } from '@/constants/config';
import { useLogin, useSendOtp, useSocialLogin } from '@/hooks/queries/auth';
import { toApiError } from '@/services/api/errors';
import type { SocialProvider } from '@/types';
import { digitsOnly } from '@/utils/card';
import { haptics } from '@/utils/haptics';
import { isPhone, loginSchema, type LoginFormValues } from '@/utils/validation';

type Mode = LoginFormValues['mode'];

export default function LoginScreen() {
  const login = useLogin();
  const sendOtp = useSendOtp();
  const social = useSocialLogin();
  const [formError, setFormError] = useState<{ message: string; signupHint?: boolean } | undefined>();

  const { control, handleSubmit, setValue, clearErrors, setError, getValues } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { mode: 'email', identifier: '', password: '' },
    mode: 'onTouched',
  });
  const mode = useWatch({ control, name: 'mode' });
  const busy = login.isPending || sendOtp.isPending || social.isPending;

  const changeMode = (next: Mode) => {
    setValue('mode', next);
    setValue('identifier', '');
    clearErrors();
    setFormError(undefined);
  };

  const onSubmit = handleSubmit((values) => {
    setFormError(undefined);
    login.mutate(
      { identifier: values.mode === 'phone' ? digitsOnly(values.identifier) : values.identifier.trim(), password: values.password },
      {
        onSuccess: () => haptics.success(),
        onError: (error) => {
          const apiError = toApiError(error);
          haptics.error();
          setFormError({ message: apiError.message, signupHint: apiError.code === 'ACCOUNT_NOT_FOUND' });
        },
      }
    );
  });

  const loginWithOtp = () => {
    const phone = digitsOnly(getValues('identifier'));
    if (!isPhone(phone)) {
      setError('identifier', { type: 'manual', message: 'Enter your 10-digit mobile number to get an OTP' });
      return;
    }
    setFormError(undefined);
    sendOtp.mutate(
      { identifier: phone, purpose: 'login' },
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
          const apiError = toApiError(error);
          setFormError({ message: apiError.message, signupHint: apiError.code === 'ACCOUNT_NOT_FOUND' });
        },
      }
    );
  };

  const onSocial = (provider: SocialProvider) => {
    setFormError(undefined);
    social.mutate(provider, {
      onSuccess: () => haptics.success(),
      onError: (error) => setFormError({ message: toApiError(error).message }),
    });
  };

  const fillDemo = () => {
    changeMode('email');
    setValue('identifier', MOCK_HINTS.email, { shouldValidate: true });
    setValue('password', MOCK_HINTS.password, { shouldValidate: true });
  };

  return (
    <Screen edges={['top']}>
      <FormScrollView contentContainerStyle={styles.content}>
        <View style={styles.logo}>
          <Logo size={34} />
        </View>
        <AuthHeader title="Welcome back" subtitle="Log in to continue shopping." />

        <SegmentedControl<Mode>
          options={[
            { label: 'Email', value: 'email', icon: 'mail-outline' },
            { label: 'Mobile', value: 'phone', icon: 'call-outline' },
          ]}
          value={mode}
          onChange={changeMode}
        />

        <View style={styles.fields}>
          {mode === 'email' ? (
            <FormTextField
              key="email"
              control={control}
              name="identifier"
              label="Email address"
              placeholder="you@example.com"
              leftIcon="mail-outline"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
            />
          ) : (
            <FormTextField
              key="phone"
              control={control}
              name="identifier"
              label="Mobile number"
              placeholder="98765 43210"
              prefix="+91"
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
              maxLength={10}
              transform={(text) => digitsOnly(text).slice(0, 10)}
            />
          )}
          <FormTextField
            control={control}
            name="password"
            label="Password"
            placeholder="Enter your password"
            leftIcon="lock-closed-outline"
            password
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={() => onSubmit()}
          />
          <View style={styles.row}>
            {mode === 'phone' ? (
              <Pressable onPress={loginWithOtp} hitSlop={8} accessibilityRole="button" disabled={busy}>
                <Text variant="captionMedium" color="primary">
                  {sendOtp.isPending ? 'Sending OTP…' : 'Log in with OTP'}
                </Text>
              </Pressable>
            ) : (
              <View />
            )}
            <Pressable onPress={() => router.push('/forgot-password')} hitSlop={8} accessibilityRole="button">
              <Text variant="captionMedium" color="primary">
                Forgot password?
              </Text>
            </Pressable>
          </View>
        </View>

        <FormError
          message={formError?.message}
          action={formError?.signupHint ? { label: 'Create an account', onPress: () => router.push('/signup') } : undefined}
        />

        <Button title="Log in" size="lg" fullWidth onPress={onSubmit} loading={login.isPending} disabled={busy && !login.isPending} />

        <DemoHint onUse={fillDemo}>{DEMO_LOGIN_TEXT}</DemoHint>

        <SocialButtons onPress={onSocial} loadingProvider={social.isPending ? social.variables : null} disabled={busy} />

        <View style={styles.signup}>
          <Text variant="body" color="textSecondary">
            New to BuyBucket?
          </Text>
          <Pressable onPress={() => router.push('/signup')} hitSlop={8} accessibilityRole="button">
            <Text variant="bodySemibold" color="primary">
              Create an account
            </Text>
          </Pressable>
        </View>
        <LegalNotice />
      </FormScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 20,
    paddingTop: 12,
  },
  logo: {
    marginBottom: 8,
  },
  fields: {
    gap: 14,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  signup: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
});
