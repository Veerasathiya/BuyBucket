import type {
  AuthSession,
  LoginInput,
  OtpChallenge,
  OtpPurpose,
  SignupInput,
  SocialProvider,
  User,
  VerifyOtpInput,
  VerifyOtpResult,
} from '@/types';

import { http } from './api/client';
import { ENDPOINTS } from './api/endpoints';

export const authService = {
  login: (input: LoginInput) => http.post<AuthSession>(ENDPOINTS.auth.login, input),

  /** Creates the account and sends an OTP to verify the mobile number. */
  register: (input: SignupInput) => http.post<OtpChallenge>(ENDPOINTS.auth.register, input),

  sendOtp: (identifier: string, purpose: OtpPurpose) =>
    http.post<OtpChallenge>(ENDPOINTS.auth.sendOtp, { identifier, purpose }),

  verifyOtp: (input: VerifyOtpInput) => http.post<VerifyOtpResult>(ENDPOINTS.auth.verifyOtp, input),

  resetPassword: (resetToken: string, password: string) =>
    http.post<{ success: true }>(ENDPOINTS.auth.resetPassword, { resetToken, password }),

  /**
   * Exchanges a provider credential for a session. In production, obtain `idToken` with
   * expo-auth-session (Google) or expo-apple-authentication (Apple) and verify it server-side.
   */
  socialLogin: (provider: SocialProvider, idToken: string) =>
    http.post<AuthSession>(ENDPOINTS.auth.social, { provider, idToken }),

  logout: () => http.post<{ success: true }>(ENDPOINTS.auth.logout),

  me: () => http.get<User>(ENDPOINTS.auth.me),
};
