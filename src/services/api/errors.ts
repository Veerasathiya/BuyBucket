import { isAxiosError } from 'axios';

import type { ApiErrorBody } from '@/types';

/** Normalized error thrown by every API service. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: Record<string, string>;

  constructor(message: string, status: number, code: string, details?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  get isNetworkError() {
    return this.status === 0;
  }

  get isUnauthorized() {
    return this.status === 401;
  }
}

const FRIENDLY_MESSAGES: Record<number, string> = {
  0: "You appear to be offline. Check your connection and try again.",
  401: 'Your session has expired. Please log in again.',
  403: "You don't have permission to do that.",
  404: "We couldn't find what you were looking for.",
  408: 'The request timed out. Please try again.',
  429: 'Too many attempts. Please wait a moment and try again.',
  500: 'Something went wrong on our side. Please try again.',
  503: 'The service is temporarily unavailable. Please try again shortly.',
};

/** Converts axios/network/unknown errors into an ApiError with a user-friendly message. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (isAxiosError<ApiErrorBody>(error)) {
    if (!error.response) {
      const timedOut = error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT';
      return new ApiError(FRIENDLY_MESSAGES[timedOut ? 408 : 0], timedOut ? 408 : 0, error.code ?? 'NETWORK_ERROR');
    }
    const { status, data } = error.response;
    const message = data?.message || FRIENDLY_MESSAGES[status] || FRIENDLY_MESSAGES[500];
    return new ApiError(message, status, data?.code ?? `HTTP_${status}`, data?.details);
  }

  if (error instanceof Error) return new ApiError(error.message, -1, 'UNKNOWN');
  return new ApiError(FRIENDLY_MESSAGES[500], -1, 'UNKNOWN');
}

/** Message suitable for toasts and inline errors. */
export function getErrorMessage(error: unknown): string {
  return toApiError(error).message;
}
