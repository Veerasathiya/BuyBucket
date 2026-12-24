import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { AuthHeader, DemoHint, FormError } from '@/components/auth/AuthParts';
import { Button, EmptyState, FormScrollView, OtpInput, Screen, Text } from '@/components/ui';
import { MOCK_HINTS } from '@/constants/config';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { useSendOtp, useVerifyOtp } from '@/hooks/queries/auth';
import { useCountdown } from '@/hooks/useNow';
import { useHeaderHeight } from '@/navigation/useHeaderHeight';
import { toApiError } from '@/services/api/errors';
import type { OtpPurpose } from '@/types';
import { haptics } from '@/utils/haptics';

const PURPOSES: OtpPurpose[] = ['signup', 'login', 'reset_password'];

const COPY: Record<OtpPurpose, { title: string; button: string }> = {
  signup: { title: 'Verify your number', button: 'Verify & create account' },
  login: { title: 'Enter the code', button: 'Verify & log in' },
  reset_password: { title: 'Verify it’s you', button: 'Verify' },
};

export default function OtpVerificationScreen() {
  const params = useLocalSearchParams<{ identifier?: string; masked?: string; purpose?: string; resendAt?: string }>();
  const { colors } = useTheme();
  const toast = useToast();
  const headerHeight = useHeaderHeight();
  const verify = useVerifyOtp();
  const resend = useSendOtp();
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string>();
  const [resendAt, setResendAt] = useState(() => Number(params.resendAt) || 0);
  const remaining = useCountdown(resendAt);

  const purpose = PURPOSES.find((candidate) => candidate === params.purpose);
  const identifier = params.identifier;

  if (!purpose || !identifier) {
    return (
      <Screen>
        <EmptyState
          icon="time-outline"
          title="This verification link has expired"
          message="Start again to get a new code."
          actionLabel="Back to login"
          onAction={() => router.dismissTo('/login')}
        />
      </Screen>
    );
  }

  const submit = (code: string) => {
    if (code.length !== 6 || verify.isPending) return;
    setError(undefined);
    verify.mutate(
      { identifier, purpose, otp: code },
      {
        onSuccess: (result) => {
          haptics.success();
          if (purpose === 'reset_password' && result.resetToken) {
            router.replace({ pathname: '/reset-password', params: { token: result.resetToken } });
            return;
          }
          // Sign-up / OTP login: the session is stored and the root guard opens the app.
          if (purpose === 'signup') toast.show({ message: 'Account created. Welcome to BuyBucket!', type: 'success' });
        },
        onError: (err) => {
          haptics.error();
          const apiError = toApiError(err);
          setError(apiError.message);
          setOtp('');
        },
      }
    );
  };

  const resendCode = () => {
    setError(undefined);
    resend.mutate(
      { identifier, purpose },
      {
        onSuccess: (challenge) => {
          setResendAt(Date.now() + challenge.resendInSeconds * 1000);
          setOtp('');
          toast.show({ message: `A new code was sent to ${challenge.maskedIdentifier}`, type: 'info' });
        },
        onError: (err) => setError(toApiError(err).message),
      }
    );
  };

  const seconds = Math.ceil(remaining / 1000);
  return (
    <Screen>
      <FormScrollView headerOffset={headerHeight} contentContainerStyle={styles.content}>
        <AuthHeader
          icon="chatbubble-ellipses-outline"
          title={COPY[purpose].title}
          subtitle={
            <>
              We sent a 6-digit code to{' '}
              <Text variant="bodySemibold">{params.masked || identifier}</Text>. It expires in 10 minutes.
            </>
          }
        />

        <OtpInput
          value={otp}
          onChange={(value) => {
            setOtp(value);
            if (error) setError(undefined);
          }}
          onComplete={submit}
          error={Boolean(error)}
          disabled={verify.isPending}
        />
        <FormError message={error} />

        <Button
          title={COPY[purpose].button}
          size="lg"
          fullWidth
          onPress={() => submit(otp)}
          disabled={otp.length !== 6}
          loading={verify.isPending}
        />

        <View style={styles.resend}>
          {remaining > 0 ? (
            <Text variant="caption" color="textSecondary">
              Resend code in{' '}
              <Text variant="captionMedium" style={styles.tabular}>
                0:{seconds < 10 ? `0${seconds}` : seconds}
              </Text>
            </Text>
          ) : resend.isPending ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Pressable onPress={resendCode} hitSlop={10} accessibilityRole="button">
              <Text variant="captionMedium" color="primary">
                Didn’t get it? Resend code
              </Text>
            </Pressable>
          )}
          <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button">
            <Text variant="captionMedium" color="textSecondary">
              {purpose === 'signup' ? 'Edit details' : 'Change number or email'}
            </Text>
          </Pressable>
        </View>

        <DemoHint>{`Demo mode — use code ${MOCK_HINTS.otp}.`}</DemoHint>
      </FormScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 22,
    paddingTop: 4,
  },
  resend: {
    alignItems: 'center',
    gap: 14,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
});
