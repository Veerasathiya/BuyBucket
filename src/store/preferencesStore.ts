import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { ThemePreference } from '@/theme/theme';
import { appStorage, STORAGE_KEYS } from '@/utils/storage';

interface PreferencesState {
  themePreference: ThemePreference;
  hasSeenOnboarding: boolean;
  setThemePreference: (preference: ThemePreference) => void;
  completeOnboarding: () => void;
}

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      themePreference: 'system',
      hasSeenOnboarding: false,
      setThemePreference: (themePreference) => set({ themePreference }),
      completeOnboarding: () => set({ hasSeenOnboarding: true }),
    }),
    {
      name: STORAGE_KEYS.preferences,
      storage: appStorage,
      version: 1,
      partialize: ({ themePreference, hasSeenOnboarding }) => ({ themePreference, hasSeenOnboarding }),
    }
  )
);
