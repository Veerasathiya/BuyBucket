/** Helpers shared by the mock backend modules. */
import type { DeliveryEstimate } from '@/types';
import { PATTERNS } from '@/utils/validation';
import { hashString } from '@/utils/random';

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/**
 * Mock-only password hashing. A real backend must use a slow, salted algorithm
 * (argon2id/bcrypt) and never expose hashes to clients.
 */
export function hashPassword(password: string): string {
  return `mock$${hashString(`buybucket:${password}`).toString(16)}${hashString(`${password}:salt`).toString(16)}`;
}

export function randomToken(prefix: string, length = 32): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let token = '';
  for (let i = 0; i < length; i += 1) token += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `${prefix}_${token}`;
}

/** Normalizes an email or Indian mobile number for lookups. */
export function normalizeIdentifier(identifier: string): string {
  const value = identifier.trim().toLowerCase();
  if (value.includes('@')) return value;
  const digits = value.replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function isEmailIdentifier(identifier: string): boolean {
  return identifier.includes('@');
}

export function isValidPhone(phone: string): boolean {
  return PATTERNS.phone.test(phone.replace(/\D/g, '').slice(-10));
}

export function isValidEmail(email: string): boolean {
  return PATTERNS.email.test(email.trim());
}

/* ---------------------------------------------------------------------------------------------
 * Pincode lookup (approximate postal circles, good enough for a demo backend)
 * -------------------------------------------------------------------------------------------*/

const CITIES: Record<string, { city: string; state: string }> = {
  '110': { city: 'New Delhi', state: 'Delhi' },
  '122': { city: 'Gurugram', state: 'Haryana' },
  '160': { city: 'Chandigarh', state: 'Chandigarh' },
  '201': { city: 'Noida', state: 'Uttar Pradesh' },
  '226': { city: 'Lucknow', state: 'Uttar Pradesh' },
  '302': { city: 'Jaipur', state: 'Rajasthan' },
  '380': { city: 'Ahmedabad', state: 'Gujarat' },
  '395': { city: 'Surat', state: 'Gujarat' },
  '400': { city: 'Mumbai', state: 'Maharashtra' },
  '403': { city: 'Panaji', state: 'Goa' },
  '411': { city: 'Pune', state: 'Maharashtra' },
  '452': { city: 'Indore', state: 'Madhya Pradesh' },
  '500': { city: 'Hyderabad', state: 'Telangana' },
  '530': { city: 'Visakhapatnam', state: 'Andhra Pradesh' },
  '560': { city: 'Bengaluru', state: 'Karnataka' },
  '570': { city: 'Mysuru', state: 'Karnataka' },
  '600': { city: 'Chennai', state: 'Tamil Nadu' },
  '605': { city: 'Puducherry', state: 'Puducherry' },
  '641': { city: 'Coimbatore', state: 'Tamil Nadu' },
  '682': { city: 'Kochi', state: 'Kerala' },
  '695': { city: 'Thiruvananthapuram', state: 'Kerala' },
  '700': { city: 'Kolkata', state: 'West Bengal' },
  '751': { city: 'Bhubaneswar', state: 'Odisha' },
  '781': { city: 'Guwahati', state: 'Assam' },
  '800': { city: 'Patna', state: 'Bihar' },
  '834': { city: 'Ranchi', state: 'Jharkhand' },
};

const METROS = new Set(['110', '122', '201', '400', '411', '500', '560', '600', '700']);

function stateForPincode(pincode: string): string | undefined {
  const p3 = Number(pincode.slice(0, 3));
  const p2 = Number(pincode.slice(0, 2));
  if (p3 === 194) return 'Ladakh';
  if (p3 === 403) return 'Goa';
  if (p3 === 605) return 'Puducherry';
  if (p3 === 682 && pincode.startsWith('6825')) return 'Lakshadweep';
  if (p3 === 737) return 'Sikkim';
  if (p3 === 744) return 'Andaman and Nicobar Islands';
  if (p3 === 160) return 'Chandigarh';
  if ((p3 >= 246 && p3 <= 249) || p3 === 263) return 'Uttarakhand';
  if ((p3 >= 814 && p3 <= 816) || (p3 >= 825 && p3 <= 835)) return 'Jharkhand';
  if (p3 >= 790 && p3 <= 792) return 'Arunachal Pradesh';
  if (p3 >= 793 && p3 <= 794) return 'Meghalaya';
  if (p3 === 795) return 'Manipur';
  if (p3 === 796) return 'Mizoram';
  if (p3 >= 797 && p3 <= 798) return 'Nagaland';
  if (p3 === 799) return 'Tripura';
  if (p2 === 11) return 'Delhi';
  if (p2 >= 12 && p2 <= 13) return 'Haryana';
  if (p2 >= 14 && p2 <= 16) return 'Punjab';
  if (p2 === 17) return 'Himachal Pradesh';
  if (p2 >= 18 && p2 <= 19) return 'Jammu and Kashmir';
  if (p2 >= 20 && p2 <= 28) return 'Uttar Pradesh';
  if (p2 >= 30 && p2 <= 34) return 'Rajasthan';
  if (p2 >= 36 && p2 <= 39) return 'Gujarat';
  if (p2 >= 40 && p2 <= 44) return 'Maharashtra';
  if (p2 >= 45 && p2 <= 48) return 'Madhya Pradesh';
  if (p2 === 49) return 'Chhattisgarh';
  if (p2 === 50) return 'Telangana';
  if (p2 >= 51 && p2 <= 53) return 'Andhra Pradesh';
  if (p2 >= 56 && p2 <= 59) return 'Karnataka';
  if (p2 >= 60 && p2 <= 66) return 'Tamil Nadu';
  if (p2 >= 67 && p2 <= 69) return 'Kerala';
  if (p2 >= 70 && p2 <= 74) return 'West Bengal';
  if (p2 >= 75 && p2 <= 77) return 'Odisha';
  if (p2 === 78) return 'Assam';
  if (p2 >= 80 && p2 <= 85) return 'Bihar';
  return undefined;
}

/** Remote areas the demo courier network does not serve. */
const UNSERVICEABLE_PREFIXES = ['744', '194', '7373'];

export function lookupPincode(pincode: string): DeliveryEstimate {
  const prefix = pincode.slice(0, 3);
  const known = CITIES[prefix];
  const state = known?.state ?? stateForPincode(pincode);
  const serviceable = Boolean(state) && !UNSERVICEABLE_PREFIXES.some((p) => pincode.startsWith(p));
  const estimatedDays = METROS.has(prefix) ? 2 : 3 + (hashString(pincode) % 4);
  return {
    pincode,
    serviceable,
    city: known?.city,
    state,
    estimatedDays,
    codAvailable: serviceable && !pincode.startsWith('79'),
  };
}
