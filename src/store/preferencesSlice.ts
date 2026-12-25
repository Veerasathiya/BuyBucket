import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import type { ThemePreference } from '@/theme/theme';

export interface PreferencesState {
  themePreference: ThemePreference;
  hasSeenOnboarding: boolean;
}

const initialState: PreferencesState = { themePreference: 'system', hasSeenOnboarding: false };

const preferencesSlice = createSlice({
  name: 'preferences',
  initialState,
  reducers: {
    setThemePreference: (state, { payload }: PayloadAction<ThemePreference>) => {
      state.themePreference = payload;
    },
    completeOnboarding: (state) => {
      state.hasSeenOnboarding = true;
    },
    hydratePreferences: (state, { payload }: PayloadAction<Partial<PreferencesState>>) => ({ ...state, ...payload }),
  },
});

export const { setThemePreference, completeOnboarding, hydratePreferences } = preferencesSlice.actions;
export const preferencesReducer = preferencesSlice.reducer;
