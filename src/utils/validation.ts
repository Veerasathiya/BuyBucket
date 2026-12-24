import { z } from 'zod';

import { cvvLength, detectCardBrand, digitsOnly, isExpiryInFuture, passesLuhn } from './card';

/** Shared patterns. */
export const PATTERNS = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  /** Indian mobile numbers: 10 digits starting with 6-9. */
  phone: /^[6-9]\d{9}$/,
  pincode: /^[1-9]\d{5}$/,
  otp: /^\d{6}$/,
  name: /^[A-Za-z][A-Za-z .'-]*$/,
  upi: /^[A-Za-z0-9._-]{2,256}@[A-Za-z][A-Za-z0-9]{1,64}$/,
  dateOfBirth: /^(\d{2})\/(\d{2})\/(\d{4})$/,
};

export const isEmail = (value: string) => PATTERNS.email.test(value.trim());
export const isPhone = (value: string) => PATTERNS.phone.test(digitsOnly(value));

const requiredString = (label: string) => z.string().trim().min(1, `${label} is required`);

export const nameField = requiredString('Full name')
  .min(2, 'Name must be at least 2 characters')
  .max(50, 'Name must be under 50 characters')
  .regex(PATTERNS.name, 'Name can only contain letters, spaces and . \' -');

export const emailField = requiredString('Email').regex(PATTERNS.email, 'Enter a valid email address');

export const phoneField = requiredString('Mobile number').regex(
  PATTERNS.phone,
  'Enter a valid 10-digit mobile number'
);

export const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (v: string) => v.length >= 8 },
  { id: 'upper', label: 'One uppercase letter', test: (v: string) => /[A-Z]/.test(v) },
  { id: 'lower', label: 'One lowercase letter', test: (v: string) => /[a-z]/.test(v) },
  { id: 'number', label: 'One number', test: (v: string) => /\d/.test(v) },
  { id: 'special', label: 'One special character', test: (v: string) => /[^A-Za-z0-9]/.test(v) },
] as const;

export const passwordField = z
  .string()
  .min(1, 'Password is required')
  .superRefine((value, ctx) => {
    const failed = PASSWORD_RULES.find((rule) => !rule.test(value));
    if (failed) ctx.addIssue({ code: 'custom', message: `Password needs ${failed.label.toLowerCase()}` });
  });

/** 0-4 score used by the password strength meter. */
export function passwordStrength(value: string): number {
  if (!value) return 0;
  const passed = PASSWORD_RULES.filter((rule) => rule.test(value)).length;
  if (passed <= 2) return 1;
  if (passed === 3 || value.length < 8) return 2;
  if (passed === 4) return 3;
  return value.length >= 12 ? 4 : 3;
}

/* ----------------------------------------------------------------------------------------------
 * Auth
 * --------------------------------------------------------------------------------------------*/

export const loginSchema = z
  .object({
    mode: z.enum(['email', 'phone']),
    identifier: z.string().trim(),
    password: z.string().min(1, 'Password is required'),
  })
  .superRefine((values, ctx) => {
    if (!values.identifier) {
      ctx.addIssue({
        code: 'custom',
        path: ['identifier'],
        message: values.mode === 'email' ? 'Email is required' : 'Mobile number is required',
      });
      return;
    }
    if (values.mode === 'email' && !isEmail(values.identifier)) {
      ctx.addIssue({ code: 'custom', path: ['identifier'], message: 'Enter a valid email address' });
    }
    if (values.mode === 'phone' && !isPhone(values.identifier)) {
      ctx.addIssue({ code: 'custom', path: ['identifier'], message: 'Enter a valid 10-digit mobile number' });
    }
  });
export type LoginFormValues = z.infer<typeof loginSchema>;

export const signupSchema = z
  .object({
    name: nameField,
    email: emailField,
    phone: phoneField,
    password: passwordField,
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    acceptTerms: z.boolean().refine((value) => value, 'Please accept the terms to continue'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });
export type SignupFormValues = z.infer<typeof signupSchema>;

export const forgotPasswordSchema = z.object({
  identifier: requiredString('Email or mobile number').refine(
    (value) => isEmail(value) || isPhone(value),
    'Enter a registered email or 10-digit mobile number'
  ),
});
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    password: passwordField,
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export const otpSchema = z.object({
  otp: z.string().regex(PATTERNS.otp, 'Enter the 6-digit code'),
});

/* ----------------------------------------------------------------------------------------------
 * Profile & addresses
 * --------------------------------------------------------------------------------------------*/

function isValidDob(value: string): boolean {
  const match = PATTERNS.dateOfBirth.exec(value);
  if (!match) return false;
  const [, dd, mm, yyyy] = match;
  const date = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
  const valid =
    date.getFullYear() === Number(yyyy) && date.getMonth() === Number(mm) - 1 && date.getDate() === Number(dd);
  if (!valid) return false;
  const age = (Date.now() - date.getTime()) / (365.25 * 24 * 3600 * 1000);
  return age >= 13 && age <= 120;
}

export const profileSchema = z.object({
  name: nameField,
  email: emailField,
  phone: phoneField,
  gender: z.enum(['male', 'female', 'other']).optional(),
  dateOfBirth: z
    .string()
    .trim()
    .refine((value) => value === '' || isValidDob(value), 'Enter a valid date (DD/MM/YYYY), age 13+'),
});
export type ProfileFormValues = z.infer<typeof profileSchema>;

export const addressSchema = z.object({
  fullName: nameField,
  phone: phoneField,
  pincode: requiredString('Pincode').regex(PATTERNS.pincode, 'Enter a valid 6-digit pincode'),
  line1: requiredString('House / flat / building').min(3, 'Please add more detail').max(120),
  line2: requiredString('Area / street').min(3, 'Please add more detail').max(120),
  landmark: z.string().trim().max(80, 'Landmark is too long'),
  city: requiredString('City').max(60),
  state: requiredString('State'),
  type: z.enum(['home', 'work', 'other']),
  isDefault: z.boolean(),
});
export type AddressFormValues = z.infer<typeof addressSchema>;

/* ----------------------------------------------------------------------------------------------
 * Payments
 * --------------------------------------------------------------------------------------------*/

export const cardSchema = z
  .object({
    number: requiredString('Card number'),
    expiry: requiredString('Expiry date'),
    cvv: z.string(),
    holderName: nameField,
    saveCard: z.boolean(),
  })
  .superRefine((values, ctx) => {
    const brand = detectCardBrand(values.number);
    const digits = digitsOnly(values.number);
    const expectedLength = brand === 'amex' ? 15 : 16;
    if (digits.length !== expectedLength || !passesLuhn(digits)) {
      ctx.addIssue({ code: 'custom', path: ['number'], message: 'Enter a valid card number' });
    }
    if (!/^\d{2}\/\d{2}$/.test(values.expiry)) {
      ctx.addIssue({ code: 'custom', path: ['expiry'], message: 'Use MM/YY format' });
    } else if (!isExpiryInFuture(values.expiry)) {
      ctx.addIssue({ code: 'custom', path: ['expiry'], message: 'This card has expired' });
    }
    if (!new RegExp(`^\\d{${cvvLength(brand)}}$`).test(values.cvv)) {
      ctx.addIssue({ code: 'custom', path: ['cvv'], message: `Enter the ${cvvLength(brand)}-digit CVV` });
    }
  });
export type CardFormValues = z.infer<typeof cardSchema>;

/** Card form used to save a card from the profile (no CVV is ever stored). */
export const saveCardSchema = z
  .object({
    number: requiredString('Card number'),
    expiry: requiredString('Expiry date'),
    holderName: nameField,
  })
  .superRefine((values, ctx) => {
    const brand = detectCardBrand(values.number);
    const digits = digitsOnly(values.number);
    if (digits.length !== (brand === 'amex' ? 15 : 16) || !passesLuhn(digits)) {
      ctx.addIssue({ code: 'custom', path: ['number'], message: 'Enter a valid card number' });
    }
    if (!/^\d{2}\/\d{2}$/.test(values.expiry)) {
      ctx.addIssue({ code: 'custom', path: ['expiry'], message: 'Use MM/YY format' });
    } else if (!isExpiryInFuture(values.expiry)) {
      ctx.addIssue({ code: 'custom', path: ['expiry'], message: 'This card has expired' });
    }
  });
export type SaveCardFormValues = z.infer<typeof saveCardSchema>;

export const upiSchema = z.object({
  vpa: requiredString('UPI ID').regex(PATTERNS.upi, 'Enter a valid UPI ID (e.g. name@okhdfcbank)'),
});
export type UpiFormValues = z.infer<typeof upiSchema>;

/* ----------------------------------------------------------------------------------------------
 * Orders, reviews & support
 * --------------------------------------------------------------------------------------------*/

export const reviewSchema = z.object({
  rating: z.number().int().min(1, 'Please select a rating').max(5),
  title: requiredString('Title').min(3, 'Title is too short').max(60, 'Keep the title under 60 characters'),
  comment: requiredString('Review')
    .min(15, 'Tell us a bit more (at least 15 characters)')
    .max(1000, 'Keep your review under 1000 characters'),
});
export type ReviewFormValues = z.infer<typeof reviewSchema>;

export const cancelOrderSchema = z
  .object({
    reason: requiredString('Reason'),
    comment: z.string().trim().max(300, 'Keep it under 300 characters'),
  })
  .refine((values) => values.reason !== 'Other' || values.comment.length >= 10, {
    path: ['comment'],
    message: 'Please describe the reason (at least 10 characters)',
  });
export type CancelOrderFormValues = z.infer<typeof cancelOrderSchema>;

export const returnRequestSchema = z
  .object({
    itemIds: z.array(z.string()).min(1, 'Select at least one item to return'),
    reason: requiredString('Reason'),
    comment: z.string().trim().max(500, 'Keep it under 500 characters'),
    refundMethod: z.enum(['original', 'wallet']),
  })
  .refine((values) => values.reason !== 'Other' || values.comment.length >= 10, {
    path: ['comment'],
    message: 'Please describe the issue (at least 10 characters)',
  });
export type ReturnRequestFormValues = z.infer<typeof returnRequestSchema>;

export const supportTicketSchema = z.object({
  topic: z.enum(['order', 'payment', 'return', 'account', 'other']),
  orderNumber: z.string().trim().max(20),
  message: requiredString('Message').min(20, 'Please describe the issue (at least 20 characters)').max(1000),
});
export type SupportTicketFormValues = z.infer<typeof supportTicketSchema>;

/** Converts "DD/MM/YYYY" to ISO "YYYY-MM-DD" (and back). */
export function dobToIso(value: string): string | undefined {
  const match = PATTERNS.dateOfBirth.exec(value);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : undefined;
}

export function isoToDob(value?: string): string {
  if (!value) return '';
  const [yyyy, mm, dd] = value.split('-');
  return yyyy && mm && dd ? `${dd}/${mm}/${yyyy}` : '';
}
