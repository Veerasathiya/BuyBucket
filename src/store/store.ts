import { configureStore } from '@reduxjs/toolkit';

import { listenerMiddleware } from './listener';
import { setupPersistence } from './persistence';
import { rootReducer } from './rootReducer';

/**
 * The app's Redux store. Components use `useAppSelector` / `useAppDispatch`; code outside React
 * (API client, session helpers) uses `store.getState()` and `store.dispatch()`.
 */
export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().prepend(listenerMiddleware.middleware),
});

setupPersistence(store);
