import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import type { AuthSession, AuthTokens, User } from '@/types';

import type { RootState } from './types';

export interface AuthState {
  user: User | null;
  tokens: AuthTokens | null;
}

const initialState: AuthState = { user: null, tokens: null };

/**
 * Authenticated session. Persisted in the device keychain/keystore (expo-secure-store),
 * never in plain AsyncStorage (see `persistence.ts`).
 */
const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setSession: (state, { payload }: PayloadAction<AuthSession>) => {
      state.user = payload.user;
      state.tokens = payload.tokens;
    },
    setTokens: (state, { payload }: PayloadAction<AuthTokens>) => {
      state.tokens = payload;
    },
    updateUser: (state, { payload }: PayloadAction<User>) => {
      state.user = payload;
    },
    clearSession: () => initialState,
    hydrateAuth: (state, { payload }: PayloadAction<Partial<AuthState>>) => ({ ...state, ...payload }),
  },
});

export const { setSession, setTokens, updateUser, clearSession, hydrateAuth } = authSlice.actions;
export const authReducer = authSlice.reducer;

export const selectUser = (state: RootState) => state.auth.user;
export const selectIsAuthenticated = (state: RootState) => Boolean(state.auth.user && state.auth.tokens);
