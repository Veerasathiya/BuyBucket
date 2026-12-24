import { useSyncExternalStore } from 'react';

import { PERSISTED_STORES } from '@/store';

function subscribe(onChange: () => void) {
  const unsubscribers = PERSISTED_STORES.map((store) => store.persist.onFinishHydration(() => onChange()));
  return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
}

const getSnapshot = () => PERSISTED_STORES.every((store) => store.persist.hasHydrated());

/** True once every persisted store has been restored from device storage. */
export function useStoresHydrated(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
