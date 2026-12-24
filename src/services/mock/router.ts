import type { ApiErrorBody } from '@/types';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type QueryValue = string | undefined;

export interface MockRequest {
  method: HttpMethod;
  path: string;
  params: Record<string, string>;
  query: Record<string, QueryValue>;
  /** Parsed JSON body; handlers validate it. */
  body: any;
  /** Resolved from the bearer token for routes declared with `auth: true`. */
  userId: string;
  /** Bearer token sent with the request (if any). */
  token?: string;
  now: number;
}

type Handler = (request: MockRequest) => unknown;

interface Route {
  method: HttpMethod;
  path: string;
  pattern: RegExp;
  keys: string[];
  auth: boolean;
  handler: Handler;
}

/** Error thrown by handlers; converted into an HTTP error response by the adapter. */
export class MockHttpError extends Error {
  readonly status: number;
  readonly body: ApiErrorBody;

  constructor(status: number, code: string, message: string, details?: Record<string, string>) {
    super(message);
    this.status = status;
    this.body = { code, message, details };
  }
}

const routes: Route[] = [];

/** Registers a route. Path segments starting with ":" are parameters, e.g. `/orders/:id`. */
export function route(method: HttpMethod, path: string, handler: Handler, options: { auth?: boolean } = {}) {
  const keys: string[] = [];
  const source = path
    .split('/')
    .map((segment) => {
      if (segment.startsWith(':')) {
        keys.push(segment.slice(1));
        return '([^/]+)';
      }
      return segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('/');
  const entry: Route = { method, path, pattern: new RegExp(`^${source}/?$`), keys, auth: options.auth ?? false, handler };
  // Fast Refresh re-runs edited handler modules: the new handler replaces the old one.
  const existing = routes.findIndex((candidate) => candidate.method === method && candidate.path === path);
  if (existing === -1) routes.push(entry);
  else routes[existing] = entry;
}

export function matchRoute(method: HttpMethod, path: string) {
  for (const candidate of routes) {
    if (candidate.method !== method) continue;
    const match = candidate.pattern.exec(path);
    if (!match) continue;
    const params: Record<string, string> = {};
    candidate.keys.forEach((key, index) => {
      params[key] = decodeURIComponent(match[index + 1]);
    });
    return { route: candidate, params };
  }
  return null;
}

/* Small helpers shared by handlers. */

export function notFound(what = 'Resource'): never {
  throw new MockHttpError(404, 'NOT_FOUND', `${what} not found`);
}

export function badRequest(message: string, details?: Record<string, string>): never {
  throw new MockHttpError(400, 'VALIDATION_ERROR', message, details);
}

export function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim() === '') badRequest(`${field} is required`, { [field]: 'Required' });
  return value.trim();
}

export function paginate<T>(items: T[], query: Record<string, QueryValue>, defaultLimit = 20) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || defaultLimit));
  const start = (page - 1) * limit;
  const slice = items.slice(start, start + limit);
  return { items: slice, page, limit, total: items.length, hasMore: start + limit < items.length };
}
