import { useMutation } from '@tanstack/react-query';

import { authService } from '@/services/auth.service';
import { logout, startSession } from '@/services/session';
import { signInWithProvider } from '@/services/social';
import type { LoginInput, OtpPurpose, SignupInput, SocialProvider, VerifyOtpInput } from '@/types';

export function useLogin() {
  return useMutation({
    mutationFn: (input: LoginInput) => authService.login(input),
    onSuccess: startSession,
  });
}

export function useRegister() {
  return useMutation({ mutationFn: (input: SignupInput) => authService.register(input) });
}

export function useSendOtp() {
  return useMutation({
    mutationFn: ({ identifier, purpose }: { identifier: string; purpose: OtpPurpose }) =>
      authService.sendOtp(identifier, purpose),
  });
}

/** Verifies an OTP. Sign-up and OTP login start a session; password reset returns a token. */
export function useVerifyOtp() {
  return useMutation({
    mutationFn: (input: VerifyOtpInput) => authService.verifyOtp(input),
    onSuccess: (result) => {
      if (result.session) startSession(result.session);
    },
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: ({ resetToken, password }: { resetToken: string; password: string }) =>
      authService.resetPassword(resetToken, password),
  });
}

export function useSocialLogin() {
  return useMutation({
    mutationFn: (provider: SocialProvider) => signInWithProvider(provider),
    onSuccess: startSession,
  });
}

export function useLogout() {
  return useMutation({ mutationFn: logout });
}
