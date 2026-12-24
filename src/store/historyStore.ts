import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { COMMERCE } from '@/constants/commerce';
import { appStorage, STORAGE_KEYS } from '@/utils/storage';

interface RecentlyViewedState {
  productIds: string[];
  add: (productId: string) => void;
  clear: () => void;
}

/** Products the shopper opened recently (most recent first). */
export const useRecentlyViewedStore = create<RecentlyViewedState>()(
  persist(
    (set, get) => ({
      productIds: [],
      add: (productId) => {
        if (get().productIds[0] === productId) return;
        set({
          productIds: [productId, ...get().productIds.filter((id) => id !== productId)].slice(
            0,
            COMMERCE.recentlyViewedLimit
          ),
        });
      },
      clear: () => set({ productIds: [] }),
    }),
    { name: STORAGE_KEYS.recentlyViewed, storage: appStorage, version: 1 }
  )
);

interface SearchHistoryState {
  terms: string[];
  add: (term: string) => void;
  remove: (term: string) => void;
  clear: () => void;
}

export const useSearchHistoryStore = create<SearchHistoryState>()(
  persist(
    (set, get) => ({
      terms: [],
      add: (term) => {
        const normalized = term.trim();
        if (!normalized) return;
        const others = get().terms.filter((item) => item.toLowerCase() !== normalized.toLowerCase());
        set({ terms: [normalized, ...others].slice(0, COMMERCE.searchHistoryLimit) });
      },
      remove: (term) => set({ terms: get().terms.filter((item) => item !== term) }),
      clear: () => set({ terms: [] }),
    }),
    { name: STORAGE_KEYS.searchHistory, storage: appStorage, version: 1 }
  )
);
