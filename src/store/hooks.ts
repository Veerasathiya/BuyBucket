import { useDispatch, useSelector } from 'react-redux';

import type { AppDispatch, RootState } from './types';

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

/** True once persisted state (session, cart, wishlist, preferences) has been restored. */
export const useStoresHydrated = () => useAppSelector((state) => state.hydration.done);
