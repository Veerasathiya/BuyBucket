import axios, { create, type AxiosError, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';
import { Platform } from 'react-native';

import { ENV } from '@/constants/config';
import { useAuthStore } from '@/store/authStore';
import type { AuthTokens } from '@/types';

import { mockAdapter } from '../mock/adapter';
import { ENDPOINTS } from './endpoints';
import { toApiError } from './errors';

/**
 * Shared HTTP client.
 *
 * - Adds the bearer token to every request.
 * - Refreshes an expired access token once (concurrent 401s share one refresh) and retries.
 * - Normalizes every failure into an `ApiError`.
 * - In mock mode (EXPO_PUBLIC_USE_MOCK_API=true) requests are answered by the in-app mock
 *   backend through a custom axios adapter, so the rest of the app is unaware of the difference.
 */
export const apiClient = create({
  baseURL: ENV.apiBaseUrl,
  timeout: 20_000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'X-Client-Platform': Platform.OS,
  },
  adapter: ENV.useMockApi ? mockAdapter : undefined,
});

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().tokens?.accessToken;
  if (token && !config.headers.has('Authorization')) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

let refreshPromise: Promise<AuthTokens> | null = null;

async function refreshTokens(): Promise<AuthTokens> {
  const refreshToken = useAuthStore.getState().tokens?.refreshToken;
  if (!refreshToken) throw new Error('No refresh token');
  // A bare request (no interceptors) so a failing refresh cannot recurse.
  const response = await axios.post<AuthTokens>(
    ENDPOINTS.auth.refresh,
    { refreshToken },
    { baseURL: ENV.apiBaseUrl, adapter: ENV.useMockApi ? mockAdapter : undefined, timeout: 15_000 }
  );
  useAuthStore.getState().setTokens(response.data);
  return response.data;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined;
    const isAuthCall = config?.url?.startsWith('/auth/');
    const hasSession = Boolean(useAuthStore.getState().tokens);

    if (error.response?.status === 401 && config && !config._retried && !isAuthCall && hasSession) {
      config._retried = true;
      try {
        refreshPromise ??= refreshTokens().finally(() => {
          refreshPromise = null;
        });
        const tokens = await refreshPromise;
        config.headers.set('Authorization', `Bearer ${tokens.accessToken}`);
        return apiClient(config);
      } catch {
        // Refresh failed: the session is no longer valid. Clearing it flips the auth guard,
        // which sends the user back to the login screen.
        useAuthStore.getState().clearSession();
      }
    }
    return Promise.reject(toApiError(error));
  }
);

/** Typed helpers that unwrap `response.data`. */
export const http = {
  get: async <T>(url: string, config?: AxiosRequestConfig) => (await apiClient.get<T>(url, config)).data,
  post: async <T>(url: string, body?: unknown, config?: AxiosRequestConfig) =>
    (await apiClient.post<T>(url, body, config)).data,
  put: async <T>(url: string, body?: unknown, config?: AxiosRequestConfig) =>
    (await apiClient.put<T>(url, body, config)).data,
  patch: async <T>(url: string, body?: unknown, config?: AxiosRequestConfig) =>
    (await apiClient.patch<T>(url, body, config)).data,
  delete: async <T>(url: string, config?: AxiosRequestConfig) => (await apiClient.delete<T>(url, config)).data,
};
