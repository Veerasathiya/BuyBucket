import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import { COMMERCE } from '@/constants/commerce';

export interface RecentlyViewedState {
  /** Most recent first. */
  productIds: string[];
}

/** Products the shopper opened recently. */
const recentlyViewedSlice = createSlice({
  name: 'recentlyViewed',
  initialState: { productIds: [] } as RecentlyViewedState,
  reducers: {
    addRecentlyViewed: (state, { payload: productId }: PayloadAction<string>) => {
      if (state.productIds[0] === productId) return;
      state.productIds = [productId, ...state.productIds.filter((id) => id !== productId)].slice(
        0,
        COMMERCE.recentlyViewedLimit
      );
    },
    clearRecentlyViewed: (state) => {
      state.productIds = [];
    },
    hydrateRecentlyViewed: (state, { payload }: PayloadAction<Partial<RecentlyViewedState>>) => ({
      ...state,
      ...payload,
    }),
  },
});

export interface SearchHistoryState {
  /** Most recent first. */
  terms: string[];
}

const searchHistorySlice = createSlice({
  name: 'searchHistory',
  initialState: { terms: [] } as SearchHistoryState,
  reducers: {
    addSearchTerm: (state, { payload }: PayloadAction<string>) => {
      const term = payload.trim();
      if (!term) return;
      const others = state.terms.filter((item) => item.toLowerCase() !== term.toLowerCase());
      state.terms = [term, ...others].slice(0, COMMERCE.searchHistoryLimit);
    },
    removeSearchTerm: (state, { payload }: PayloadAction<string>) => {
      state.terms = state.terms.filter((item) => item !== payload);
    },
    clearSearchHistory: (state) => {
      state.terms = [];
    },
    hydrateSearchHistory: (state, { payload }: PayloadAction<Partial<SearchHistoryState>>) => ({
      ...state,
      ...payload,
    }),
  },
});

export const { addRecentlyViewed, clearRecentlyViewed, hydrateRecentlyViewed } = recentlyViewedSlice.actions;
export const recentlyViewedReducer = recentlyViewedSlice.reducer;

export const { addSearchTerm, removeSearchTerm, clearSearchHistory, hydrateSearchHistory } = searchHistorySlice.actions;
export const searchHistoryReducer = searchHistorySlice.reducer;
