export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

/** Error body returned by the backend for non-2xx responses. */
export interface ApiErrorBody {
  code: string;
  message: string;
  /** Field-level validation messages keyed by field name. */
  details?: Record<string, string>;
}
