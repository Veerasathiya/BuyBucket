export type Gender = 'male' | 'female' | 'other';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  gender?: Gender;
  /** ISO date (YYYY-MM-DD). */
  dateOfBirth?: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  /** Epoch milliseconds when the access token expires. */
  expiresAt: number;
}

export interface AuthSession {
  user: User;
  tokens: AuthTokens;
}

export type OtpPurpose = 'signup' | 'login' | 'reset_password';
export type SocialProvider = 'google' | 'apple';

export interface LoginInput {
  identifier: string;
  password: string;
}

export interface SignupInput {
  name: string;
  email: string;
  phone: string;
  password: string;
}

export interface OtpChallenge {
  identifier: string;
  maskedIdentifier: string;
  purpose: OtpPurpose;
  expiresInSeconds: number;
  resendInSeconds: number;
}

export interface VerifyOtpInput {
  identifier: string;
  purpose: OtpPurpose;
  otp: string;
}

export interface VerifyOtpResult {
  /** Present for `signup` and `login`. */
  session?: AuthSession;
  /** Present for `reset_password`. */
  resetToken?: string;
}

export interface UpdateProfileInput {
  name: string;
  email: string;
  phone: string;
  gender?: Gender;
  dateOfBirth?: string;
}
