import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

import { toApiError } from '@/services/api/errors';

/**
 * Shows server-side validation messages next to the matching form fields and returns the
 * overall error message (for a banner or toast).
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[]
): string {
  const apiError = toApiError(error);
  for (const [field, message] of Object.entries(apiError.details ?? {})) {
    const match = fields.find((candidate) => candidate === field);
    if (match) setError(match, { type: 'server', message });
  }
  return apiError.message;
}
