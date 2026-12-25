import { createListenerMiddleware } from '@reduxjs/toolkit';

import type { AppDispatch, RootState } from './types';

/**
 * Side effects that react to state changes (clearing account data on logout, syncing the cart).
 * `startAppListening` returns a function that removes the listener.
 */
export const listenerMiddleware = createListenerMiddleware();

export const startAppListening = listenerMiddleware.startListening.withTypes<RootState, AppDispatch>();
