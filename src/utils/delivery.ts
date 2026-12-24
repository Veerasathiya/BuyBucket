import { getDeliveryMethod } from '@/constants/commerce';
import type { DeliveryEstimate, DeliveryMethodId } from '@/types';

import { formatDate } from './format';

const DAY = 24 * 60 * 60 * 1000;

/** Adds business days (skips Sundays, when couriers do not deliver). */
export function addDeliveryDays(from: Date, days: number): Date {
  const date = new Date(from.getTime());
  let remaining = days;
  while (remaining > 0) {
    date.setTime(date.getTime() + DAY);
    if (date.getDay() !== 0) remaining -= 1;
  }
  return date;
}

/**
 * Business days a method takes. Standard delivery depends on the pincode (metros are faster);
 * express is next day in metros and two days elsewhere. Same-day is 0.
 */
export function deliveryDays(method: DeliveryMethodId, pincodeDays?: number): number {
  const config = getDeliveryMethod(method);
  if (pincodeDays === undefined || config.maxDays === 0) return config.maxDays;
  if (method === 'express') return pincodeDays <= 2 ? 1 : 2;
  return Math.min(config.maxDays, Math.max(config.minDays, pincodeDays));
}

/** Same-day delivery only runs in cities served within two days. */
export function isSameDayAvailable(estimate: Pick<DeliveryEstimate, 'serviceable' | 'estimatedDays'> | undefined): boolean {
  return Boolean(estimate?.serviceable && estimate.estimatedDays <= 2);
}

/** Expected delivery date for a method, starting from `from`. */
export function estimateDelivery(method: DeliveryMethodId, from: Date, pincodeDays?: number): Date {
  if (getDeliveryMethod(method).maxDays === 0) {
    const sameDay = new Date(from.getTime());
    // Same-day orders after 2 PM are delivered the next day.
    return sameDay.getHours() >= 14 ? addDeliveryDays(sameDay, 1) : sameDay;
  }
  return addDeliveryDays(from, deliveryDays(method, pincodeDays));
}

/** "Today", "Tomorrow" or "Fri, 27 Dec". */
export function deliveryLabel(method: DeliveryMethodId, from: Date, pincodeDays?: number): string {
  const date = estimateDelivery(method, from, pincodeDays);
  const today = new Date(from.getTime());
  if (date.toDateString() === today.toDateString()) return 'Today';
  const tomorrow = new Date(today.getTime() + DAY);
  if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
  return formatDate(date, 'short');
}
