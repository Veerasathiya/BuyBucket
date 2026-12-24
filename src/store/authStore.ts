import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { AuthSession, AuthTokens, User } from '@/types';
import { secureStorage, STORAGE_KEYS } from '@/utils/storage';

interface AuthState {
  user: User | null;
  tokens: AuthTokens | null;
  setSession: (session: AuthSession) => void;
  setTokens: (tokens: AuthTokens) => void;
  updateUser: (user: User) => void;
  clearSession: () => void;
}

/**
 * Authenticated session. Persisted in the device keychain/keystore (expo-secure-store),
 * never in plain AsyncStorage.
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      tokens: null,
      setSession: ({ user, tokens }) => set({ user, tokens }),
      setTokens: (tokens) => set({ tokens }),
      updateUser: (user) => set({ user }),
      clearSession: () => set({ user: null, tokens: null }),
    }),
    {
      name: STORAGE_KEYS.auth,
      storage: secureStorage,
      version: 1,
      partialize: ({ user, tokens }) => ({ user, tokens }),
    }
  )
);

export const selectIsAuthenticated = (state: AuthState) => Boolean(state.user && state.tokens);
