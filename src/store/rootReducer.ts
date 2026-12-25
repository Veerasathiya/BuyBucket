import { combineReducers, createSlice } from '@reduxjs/toolkit';

import { authReducer } from './authSlice';
import { cartReducer } from './cartSlice';
import { checkoutReducer } from './checkoutSlice';
import { recentlyViewedReducer, searchHistoryReducer } from './historySlice';
import { preferencesReducer } from './preferencesSlice';
import { wishlistReducer } from './wishlistSlice';

/** Tracks whether persisted state has been restored from device storage (see `persistence.ts`). */
const hydrationSlice = createSlice({
  name: 'hydration',
  initialState: { done: false },
  reducers: {
    hydrationFinished: (state) => {
      state.done = true;
    },
  },
});

export const { hydrationFinished } = hydrationSlice.actions;

export const rootReducer = combineReducers({
  auth: authReducer,
  cart: cartReducer,
  checkout: checkoutReducer,
  preferences: preferencesReducer,
  recentlyViewed: recentlyViewedReducer,
  searchHistory: searchHistoryReducer,
  wishlist: wishlistReducer,
  hydration: hydrationSlice.reducer,
});
