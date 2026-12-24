import type { z } from 'zod';

import { MockHttpError, type QueryValue } from '../router';

/** Parses "a,b,c" query values. */
export function queryList(value: QueryValue): string[] | undefined {
  if (!value) return undefined;
  const items = value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  return items.length ? items : undefined;
}

export function queryNumber(value: QueryValue): number | undefined {
  if (value === undefined || value.trim() === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function optionalString(value: unknown, maxLength = 500): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLength) : undefined;
}

export function unprocessable(code: string, message: string, details?: Record<string, string>): never {
  throw new MockHttpError(422, code, message, details);
}

export function conflict(code: string, message: string, details?: Record<string, string>): never {
  throw new MockHttpError(409, code, message, details);
}

/** Validates a request body with the same zod schemas the app's forms use. */
export function validateBody<T extends z.ZodType>(schema: T, body: unknown): z.output<T> {
  const result = schema.safeParse(body);
  if (result.success) return result.data;
  const details: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = issue.path.map(String).join('.') || 'body';
    details[key] ??= issue.message;
  }
  throw new MockHttpError(400, 'VALIDATION_ERROR', result.error.issues[0]?.message ?? 'Invalid request', details);
}

export const iso = (time: number) => new Date(time).toISOString();
