import { MOCK_HINTS } from '@/constants/config';
import { ENDPOINTS } from '@/services/api/endpoints';
import type { AuthSession, AuthTokens, OtpChallenge, OtpPurpose, SocialProvider, VerifyOtpResult } from '@/types';
import { maskEmail, maskPhone } from '@/utils/format';
import { createId } from '@/utils/random';
import { PATTERNS } from '@/utils/validation';

import { addNotification, findUser, getDb, requireUser, toPublicUser, userData } from '../db';
import { MockHttpError, badRequest, notFound, requireString, route } from '../router';
import type { UserRecord } from '../schema';
import {
  DAY,
  MINUTE,
  hashPassword,
  isEmailIdentifier,
  isValidEmail,
  isValidPhone,
  normalizeIdentifier,
  randomToken,
} from '../utils';
import { conflict, iso } from './helpers';

const ACCESS_TOKEN_TTL = 60 * MINUTE;
const REFRESH_TOKEN_TTL = 30 * DAY;
const OTP_TTL = 5 * MINUTE;
const OTP_RESEND_INTERVAL = 30_000;
const MAX_OTP_ATTEMPTS = 5;
const RESET_TOKEN_TTL = 15 * MINUTE;
const OTP_PURPOSES: OtpPurpose[] = ['signup', 'login', 'reset_password'];

function createSession(userId: string, now: number): AuthSession {
  const db = getDb();
  const session = {
    userId,
    accessToken: randomToken('at'),
    refreshToken: randomToken('rt', 40),
    accessExpiresAt: now + ACCESS_TOKEN_TTL,
    refreshExpiresAt: now + REFRESH_TOKEN_TTL,
  };
  db.sessions = [...db.sessions.filter((existing) => existing.refreshExpiresAt > now), session];
  return {
    user: toPublicUser(requireUser(userId)),
    tokens: { accessToken: session.accessToken, refreshToken: session.refreshToken, expiresAt: session.accessExpiresAt },
  };
}

function findUserByIdentifier(identifier: string): UserRecord | undefined {
  const normalized = normalizeIdentifier(identifier);
  return getDb().users.find((user) =>
    isEmailIdentifier(normalized) ? user.email.toLowerCase() === normalized : user.phone === normalized
  );
}

function accountNotFound(identifier: string): never {
  const byEmail = isEmailIdentifier(identifier);
  throw new MockHttpError(
    404,
    'ACCOUNT_NOT_FOUND',
    byEmail ? 'No account found with this email address.' : 'No account found with this mobile number.',
    { identifier: 'Account not found' }
  );
}

function readPassword(value: unknown, field = 'password'): string {
  if (typeof value !== 'string' || value.length < 8) {
    badRequest('Password must be at least 8 characters', { [field]: 'At least 8 characters' });
  }
  return value;
}

function issueOtp(identifier: string, purpose: OtpPurpose, now: number): OtpChallenge {
  const db = getDb();
  const previous = db.otps.find((otp) => otp.identifier === identifier && otp.purpose === purpose);
  if (previous && now - previous.sentAt < OTP_RESEND_INTERVAL) {
    const seconds = Math.ceil((OTP_RESEND_INTERVAL - (now - previous.sentAt)) / 1000);
    throw new MockHttpError(429, 'OTP_RATE_LIMITED', `Please wait ${seconds}s before requesting a new code.`);
  }
  db.otps = db.otps.filter(
    (otp) => otp.expiresAt > now && !(otp.identifier === identifier && otp.purpose === purpose)
  );
  // The mock backend always sends the same code; a real one generates a random code and
  // delivers it by SMS/email.
  db.otps.push({ identifier, purpose, code: MOCK_HINTS.otp, sentAt: now, expiresAt: now + OTP_TTL, attempts: 0 });
  return {
    identifier,
    maskedIdentifier: isEmailIdentifier(identifier) ? maskEmail(identifier) : maskPhone(identifier),
    purpose,
    expiresInSeconds: OTP_TTL / 1000,
    resendInSeconds: OTP_RESEND_INTERVAL / 1000,
  };
}

route('POST', ENDPOINTS.auth.login, ({ body, now }) => {
  const identifier = requireString(body?.identifier, 'identifier');
  if (typeof body?.password !== 'string' || body.password === '') {
    badRequest('Password is required', { password: 'Required' });
  }
  const user = findUserByIdentifier(identifier);
  if (!user) accountNotFound(identifier);
  if (!user.passwordHash) {
    const provider = user.provider === 'apple' ? 'Apple' : 'Google';
    throw new MockHttpError(400, 'SOCIAL_ACCOUNT', `This account uses ${provider} sign-in. Continue with ${provider} instead.`);
  }
  if (user.passwordHash !== hashPassword(body.password)) {
    throw new MockHttpError(401, 'INVALID_CREDENTIALS', 'Incorrect password. Please try again.', {
      password: 'Incorrect password',
    });
  }
  return createSession(user.id, now);
});

route('POST', ENDPOINTS.auth.register, ({ body, now }) => {
  const name = requireString(body?.name, 'name');
  const email = requireString(body?.email, 'email').toLowerCase();
  const phone = normalizeIdentifier(requireString(body?.phone, 'phone'));
  const password = readPassword(body?.password);

  if (!PATTERNS.name.test(name) || name.length < 2) badRequest('Enter your full name', { name: 'Invalid name' });
  if (!isValidEmail(email)) badRequest('Enter a valid email address', { email: 'Invalid email' });
  if (!isValidPhone(phone)) badRequest('Enter a valid 10-digit mobile number', { phone: 'Invalid mobile number' });

  const db = getDb();
  if (db.users.some((user) => user.email.toLowerCase() === email)) {
    conflict('EMAIL_TAKEN', 'An account with this email already exists. Try logging in instead.', {
      email: 'Already registered',
    });
  }
  if (db.users.some((user) => user.phone === phone)) {
    conflict('PHONE_TAKEN', 'This mobile number is already registered. Try logging in instead.', {
      phone: 'Already registered',
    });
  }

  db.pendingSignups = [
    ...db.pendingSignups.filter((pending) => pending.phone !== phone && pending.email !== email),
    { name, email, phone, passwordHash: hashPassword(password), createdAt: now },
  ];
  // A new sign-up always gets a fresh code.
  db.otps = db.otps.filter((otp) => !(otp.identifier === phone && otp.purpose === 'signup'));
  return issueOtp(phone, 'signup', now);
});

route('POST', ENDPOINTS.auth.sendOtp, ({ body, now }) => {
  const identifier = normalizeIdentifier(requireString(body?.identifier, 'identifier'));
  const purpose = body?.purpose as OtpPurpose;
  if (!OTP_PURPOSES.includes(purpose)) badRequest('Unknown verification purpose');

  if (purpose === 'signup') {
    if (!getDb().pendingSignups.some((pending) => pending.phone === identifier)) {
      throw new MockHttpError(410, 'SIGNUP_EXPIRED', 'Your sign-up session has expired. Please sign up again.');
    }
  } else if (!findUserByIdentifier(identifier)) {
    accountNotFound(identifier);
  }
  return issueOtp(identifier, purpose, now);
});

route('POST', ENDPOINTS.auth.verifyOtp, ({ body, now }): VerifyOtpResult => {
  const identifier = normalizeIdentifier(requireString(body?.identifier, 'identifier'));
  const purpose = body?.purpose as OtpPurpose;
  const code = String(body?.otp ?? '').trim();
  if (!OTP_PURPOSES.includes(purpose)) badRequest('Unknown verification purpose');

  const db = getDb();
  const record = db.otps.find((otp) => otp.identifier === identifier && otp.purpose === purpose);
  if (!record || record.expiresAt < now) {
    throw new MockHttpError(410, 'OTP_EXPIRED', 'This code has expired. Request a new one.', { otp: 'Code expired' });
  }
  if (record.attempts >= MAX_OTP_ATTEMPTS) {
    throw new MockHttpError(429, 'OTP_LOCKED', 'Too many incorrect attempts. Request a new code.', { otp: 'Locked' });
  }
  if (record.code !== code) {
    record.attempts += 1;
    const left = MAX_OTP_ATTEMPTS - record.attempts;
    throw new MockHttpError(
      400,
      'INVALID_OTP',
      left > 0 ? `Incorrect code. ${left} ${left === 1 ? 'attempt' : 'attempts'} left.` : 'Too many incorrect attempts. Request a new code.',
      { otp: 'Incorrect code' }
    );
  }
  db.otps = db.otps.filter((otp) => otp !== record);

  if (purpose === 'signup') {
    const pending = db.pendingSignups.find((candidate) => candidate.phone === identifier);
    if (!pending) throw new MockHttpError(410, 'SIGNUP_EXPIRED', 'Your sign-up session has expired. Please sign up again.');
    if (db.users.some((user) => user.email.toLowerCase() === pending.email || user.phone === pending.phone)) {
      conflict('ACCOUNT_EXISTS', 'An account with these details already exists. Try logging in.');
    }
    const user: UserRecord = {
      id: createId('usr'),
      name: pending.name,
      email: pending.email,
      phone: pending.phone,
      createdAt: iso(now),
      passwordHash: pending.passwordHash,
      provider: 'password',
    };
    db.users.push(user);
    db.pendingSignups = db.pendingSignups.filter((candidate) => candidate !== pending);
    userData(user.id);
    addNotification(
      user.id,
      {
        type: 'account',
        title: 'Welcome to BuyBucket',
        body: 'Your account is ready. Use code WELCOME10 to get 10% off on orders above ₹499.',
      },
      now
    );
    return { session: createSession(user.id, now) };
  }

  const user = findUserByIdentifier(identifier);
  if (!user) accountNotFound(identifier);
  if (purpose === 'login') return { session: createSession(user.id, now) };

  const resetToken = randomToken('rst');
  db.resetTokens = [
    ...db.resetTokens.filter((token) => token.userId !== user.id && token.expiresAt > now),
    { token: resetToken, userId: user.id, expiresAt: now + RESET_TOKEN_TTL },
  ];
  return { resetToken };
});

route('POST', ENDPOINTS.auth.resetPassword, ({ body, now }) => {
  const token = requireString(body?.resetToken, 'resetToken');
  const password = readPassword(body?.password);
  const db = getDb();
  const record = db.resetTokens.find((candidate) => candidate.token === token);
  if (!record || record.expiresAt < now) {
    throw new MockHttpError(410, 'RESET_EXPIRED', 'Your reset session has expired. Please start again.');
  }
  const user = findUser(record.userId) ?? notFound('Account');
  const hash = hashPassword(password);
  if (user.passwordHash === hash) {
    badRequest('Choose a password you have not used before', { password: 'Same as your current password' });
  }
  user.passwordHash = hash;
  db.resetTokens = db.resetTokens.filter((candidate) => candidate.userId !== user.id);
  // Sign out everywhere after a password reset.
  db.sessions = db.sessions.filter((session) => session.userId !== user.id);
  addNotification(
    user.id,
    {
      type: 'account',
      title: 'Your password was changed',
      body: 'If you did not request this, contact our support team right away.',
    },
    now
  );
  return { success: true };
});

const SOCIAL_PROFILES: Record<SocialProvider, { name: string; email: string }> = {
  google: { name: 'Riya Kapoor', email: 'riya.kapoor@example.com' },
  apple: { name: 'Apple Shopper', email: 'shopper@privaterelay.example.com' },
};

route('POST', ENDPOINTS.auth.social, ({ body, now }) => {
  const provider = body?.provider as SocialProvider;
  if (provider !== 'google' && provider !== 'apple') badRequest('Unsupported sign-in provider');
  // A real backend verifies the identity token with Google/Apple before trusting it.
  requireString(body?.idToken, 'idToken');

  const db = getDb();
  const profile = SOCIAL_PROFILES[provider];
  let user = db.users.find((candidate) => candidate.email === profile.email);
  if (!user) {
    user = {
      id: createId('usr'),
      name: profile.name,
      email: profile.email,
      phone: '',
      createdAt: iso(now),
      passwordHash: null,
      provider,
    };
    db.users.push(user);
    addNotification(
      user.id,
      {
        type: 'account',
        title: 'Welcome to BuyBucket',
        body: 'Add your mobile number in your profile to get delivery updates by SMS.',
      },
      now
    );
  }
  return createSession(user.id, now);
});

route('POST', ENDPOINTS.auth.refresh, ({ body, now }): AuthTokens => {
  const refreshToken = requireString(body?.refreshToken, 'refreshToken');
  const session = getDb().sessions.find((candidate) => candidate.refreshToken === refreshToken);
  if (!session || session.refreshExpiresAt < now || !findUser(session.userId)) {
    throw new MockHttpError(401, 'INVALID_REFRESH_TOKEN', 'Your session has expired. Please log in again.');
  }
  session.accessToken = randomToken('at');
  session.refreshToken = randomToken('rt', 40);
  session.accessExpiresAt = now + ACCESS_TOKEN_TTL;
  return { accessToken: session.accessToken, refreshToken: session.refreshToken, expiresAt: session.accessExpiresAt };
});

route('POST', ENDPOINTS.auth.logout, ({ token }) => {
  if (token) {
    const db = getDb();
    db.sessions = db.sessions.filter((session) => session.accessToken !== token);
  }
  return { success: true };
});

route('GET', ENDPOINTS.auth.me, ({ userId }) => toPublicUser(requireUser(userId)), { auth: true });
