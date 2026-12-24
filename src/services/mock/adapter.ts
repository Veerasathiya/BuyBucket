/**
 * Axios adapter that answers API requests from the in-app mock backend.
 *
 * It behaves like a real server from the app's point of view: requests take time, bodies are
 * serialized (no shared object references), errors come back as HTTP error responses with the
 * standard `{ code, message, details }` body, and protected routes require a valid bearer token.
 */
import {
  AxiosError,
  AxiosHeaders,
  CanceledError,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';

import { ENV } from '@/constants/config';

import { findUser, getDb, ready, scheduleSave } from './db';
import './handlers';
import { MockHttpError, matchRoute, type HttpMethod, type QueryValue } from './router';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function parseUrl(config: InternalAxiosRequestConfig) {
  let url = config.url ?? '';
  if (/^https?:\/\//i.test(url)) {
    const base = config.baseURL ?? '';
    url = base && url.startsWith(base) ? url.slice(base.length) : url.replace(/^https?:\/\/[^/]+/i, '');
  }
  const [rawPath, search = ''] = url.split('?');
  const query: Record<string, QueryValue> = {};
  for (const pair of search.split('&')) {
    if (!pair) continue;
    const [key, value = ''] = pair.split('=');
    query[decodeURIComponent(key)] = decodeURIComponent(value.replace(/\+/g, ' '));
  }
  const params = (config.params ?? {}) as Record<string, unknown>;
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    query[key] = Array.isArray(value) ? value.join(',') : String(value);
  }
  return { path: `/${rawPath.replace(/^\/+|\/+$/g, '')}`, query };
}

function parseBody(data: unknown): unknown {
  if (typeof data !== 'string') return data ?? {};
  if (!data) return {};
  try {
    return JSON.parse(data);
  } catch {
    return {};
  }
}

function bearerToken(config: InternalAxiosRequestConfig): string | undefined {
  const header = AxiosHeaders.from(config.headers).get('Authorization');
  if (typeof header !== 'string') return undefined;
  const match = /^Bearer\s+(.+)$/i.exec(header);
  return match?.[1];
}

/** Returns the signed-in user id, or throws 401 for protected routes. */
function resolveUserId(token: string | undefined, required: boolean, now: number): string {
  const reject = (code: string, message: string): string => {
    if (required) throw new MockHttpError(401, code, message);
    return '';
  };
  if (!token) return reject('UNAUTHORIZED', 'Please log in to continue.');
  const session = getDb().sessions.find((candidate) => candidate.accessToken === token);
  if (!session || !findUser(session.userId)) return reject('INVALID_TOKEN', 'Your session has expired. Please log in again.');
  if (session.accessExpiresAt <= now) return reject('TOKEN_EXPIRED', 'Your session has expired.');
  return session.userId;
}

function createResponse(config: InternalAxiosRequestConfig, status: number, data: unknown): AxiosResponse {
  return {
    // Serialized like a network response; axios parses it back, so callers never share
    // object references with the mock database.
    data: JSON.stringify(data),
    status,
    statusText: status < 400 ? 'OK' : 'Error',
    headers: new AxiosHeaders({ 'content-type': 'application/json' }),
    config,
    request: { mock: true },
  };
}

export const mockAdapter: AxiosAdapter = async (config) => {
  await ready();
  const method = (config.method ?? 'get').toUpperCase() as HttpMethod;
  const { path, query } = parseUrl(config);

  await wait(ENV.mockLatencyMs * (0.6 + Math.random() * 0.8));
  if (config.signal?.aborted) throw new CanceledError(undefined, config);

  if (method === 'GET' && ENV.mockFailureRate > 0 && Math.random() < ENV.mockFailureRate) {
    throw new AxiosError('Network Error', AxiosError.ERR_NETWORK, config, { mock: true });
  }

  const now = Date.now();
  try {
    const match = matchRoute(method, path);
    if (!match) throw new MockHttpError(404, 'NOT_FOUND', `No mock endpoint for ${method} ${path}`);
    const token = bearerToken(config);
    const userId = resolveUserId(token, match.route.auth, now);
    const result = await match.route.handler({
      method,
      path,
      params: match.params,
      query,
      body: parseBody(config.data),
      userId,
      token,
      now,
    });
    return createResponse(config, 200, result ?? { success: true });
  } catch (error) {
    if (error instanceof MockHttpError) {
      const response = createResponse(config, error.status, error.body);
      const code = error.status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST;
      throw new AxiosError(error.message, code, config, { mock: true }, response);
    }
    console.error(`[mock-api] ${method} ${path} failed`, error);
    const response = createResponse(config, 500, {
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong on our side. Please try again.',
    });
    throw new AxiosError('Internal Server Error', AxiosError.ERR_BAD_RESPONSE, config, { mock: true }, response);
  } finally {
    if (method !== 'GET') scheduleSave();
  }
};
