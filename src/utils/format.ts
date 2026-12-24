/**
 * Formatting helpers. Implemented without `Intl` so output is identical on every
 * JavaScript engine and platform (Hermes on iOS/Android and browsers).
 */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Groups digits the Indian way: 1234567 -> "12,34,567". */
export function groupIndian(value: number): string {
  const [integer, fraction] = Math.abs(value).toFixed(2).split('.');
  const lastThree = integer.slice(-3);
  const rest = integer.slice(0, -3);
  const grouped = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${lastThree}` : lastThree;
  const sign = value < 0 ? '-' : '';
  return fraction === '00' ? `${sign}${grouped}` : `${sign}${grouped}.${fraction}`;
}

/** Formats an INR amount: 1499 -> "₹1,499", 12.5 -> "₹12.50". */
export function formatPrice(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  const sign = rounded < 0 ? '-' : '';
  return `${sign}₹${groupIndian(Math.abs(rounded))}`;
}

export function formatNumber(value: number): string {
  return groupIndian(Math.round(value));
}

/** 1234 -> "1.2K", 1250000 -> "12.5L". */
export function formatCompactNumber(value: number): string {
  if (value >= 10_000_000) return `${trimZero(value / 10_000_000)}Cr`;
  if (value >= 100_000) return `${trimZero(value / 100_000)}L`;
  if (value >= 1_000) return `${trimZero(value / 1_000)}K`;
  return String(value);
}

function trimZero(value: number): string {
  return value.toFixed(1).replace(/\.0$/, '');
}

function toDate(input: string | number | Date): Date {
  return input instanceof Date ? input : new Date(input);
}

function pad(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

/**
 * - `short`:  "Fri, 27 Dec"
 * - `medium`: "27 Dec 2026"
 * - `long`:   "27 December 2026"
 */
export function formatDate(input: string | number | Date, style: 'short' | 'medium' | 'long' = 'medium'): string {
  const date = toDate(input);
  const day = date.getDate();
  if (style === 'short') return `${DAYS[date.getDay()]}, ${day} ${MONTHS[date.getMonth()]}`;
  if (style === 'long') return `${day} ${MONTHS_LONG[date.getMonth()]} ${date.getFullYear()}`;
  return `${day} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** "4:05 PM" */
export function formatTime(input: string | number | Date): string {
  const date = toDate(input);
  const hours = date.getHours();
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${pad(date.getMinutes())} ${suffix}`;
}

/** "27 Dec 2026, 4:05 PM" */
export function formatDateTime(input: string | number | Date): string {
  return `${formatDate(input, 'medium')}, ${formatTime(input)}`;
}

/** Human friendly distance from `now`: "just now", "5m ago", "Yesterday", "3 days ago". */
export function formatRelativeTime(input: string | number | Date, now: number): string {
  const diff = now - toDate(input).getTime();
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  if (diff < minute) return 'just now';
  if (diff < hour) return `${Math.floor(diff / minute)}m ago`;
  if (diff < day) return `${Math.floor(diff / hour)}h ago`;
  if (diff < 2 * day) return 'Yesterday';
  if (diff < 7 * day) return `${Math.floor(diff / day)} days ago`;
  return formatDate(input, 'medium');
}

/** Milliseconds -> "05:09:31". */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : '';
  return `${first}${last}`.toUpperCase();
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return phone;
  return `+91 ${'•'.repeat(Math.max(0, digits.length - 4))}${digits.slice(-4)}`;
}

export function maskEmail(email: string): string {
  const [name, domain] = email.split('@');
  if (!domain) return email;
  const visible = name.slice(0, 2);
  return `${visible}${'•'.repeat(Math.max(1, name.length - 2))}@${domain}`;
}

export function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '').slice(-10);
  return digits.length === 10 ? `+91 ${digits.slice(0, 5)} ${digits.slice(5)}` : phone;
}

export function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/** "out_for_delivery" -> "Out for delivery" */
export function humanize(value: string): string {
  return capitalize(value.replace(/_/g, ' '));
}
