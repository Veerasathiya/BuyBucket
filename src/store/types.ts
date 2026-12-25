import type { ThunkAction, ThunkDispatch, UnknownAction } from '@reduxjs/toolkit';

import type { rootReducer } from './rootReducer';

export type RootState = ReturnType<typeof rootReducer>;
export type AppDispatch = ThunkDispatch<RootState, unknown, UnknownAction>;
/** A synchronous thunk; `dispatch(thunk)` returns `R`. */
export type AppThunk<R = void> = ThunkAction<R, RootState, unknown, UnknownAction>;
