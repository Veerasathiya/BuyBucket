import type { PayloadAction } from '@reduxjs/toolkit';

import { appStorage, secureStorage, STORAGE_KEYS, type KeyValueStorage } from '@/utils/storage';

import { hydrateAuth } from './authSlice';
import { hydrateCart } from './cartSlice';
import { hydrateCheckout } from './checkoutSlice';
import { hydrateRecentlyViewed, hydrateSearchHistory } from './historySlice';
import { hydratePreferences } from './preferencesSlice';
import { hydrationFinished } from './rootReducer';
import type { AppDispatch, RootState } from './types';
import { hydrateWishlist } from './wishlistSlice';

type PersistedSlice = Exclude<keyof RootState, 'hydration'>;

interface PersistConfig<K extends PersistedSlice> {
  slice: K;
  key: string;
  storage: KeyValueStorage;
  /** Bump to discard data saved in an older shape. */
  version: number;
  /** Fields saved to the device; everything else is session-only. */
  fields: readonly (keyof RootState[K])[];
  hydrate: (state: Partial<RootState[K]>) => PayloadAction<Partial<RootState[K]>>;
}

const config = <K extends PersistedSlice>(value: PersistConfig<K>) => value;

/**
 * What is saved where. The session goes to the keychain/keystore; everything else to
 * AsyncStorage. Data is stored as `{ state, version }` JSON under these keys.
 */
const PERSISTED = [
  config({ slice: 'auth', key: STORAGE_KEYS.auth, storage: secureStorage, version: 1, fields: ['user', 'tokens'], hydrate: hydrateAuth }),
  config({ slice: 'cart', key: STORAGE_KEYS.cart, storage: appStorage, version: 1, fields: ['items', 'coupon'], hydrate: hydrateCart }),
  config({
    slice: 'checkout',
    key: STORAGE_KEYS.checkout,
    storage: appStorage,
    version: 1,
    fields: ['selectedAddressId', 'deliveryMethod'],
    hydrate: hydrateCheckout,
  }),
  config({
    slice: 'preferences',
    key: STORAGE_KEYS.preferences,
    storage: appStorage,
    version: 1,
    fields: ['themePreference', 'hasSeenOnboarding'],
    hydrate: hydratePreferences,
  }),
  config({
    slice: 'recentlyViewed',
    key: STORAGE_KEYS.recentlyViewed,
    storage: appStorage,
    version: 1,
    fields: ['productIds'],
    hydrate: hydrateRecentlyViewed,
  }),
  config({
    slice: 'searchHistory',
    key: STORAGE_KEYS.searchHistory,
    storage: appStorage,
    version: 1,
    fields: ['terms'],
    hydrate: hydrateSearchHistory,
  }),
  config({ slice: 'wishlist', key: STORAGE_KEYS.wishlist, storage: appStorage, version: 1, fields: ['items'], hydrate: hydrateWishlist }),
];

type AnyConfig = (typeof PERSISTED)[number];

function pick(source: object, fields: readonly PropertyKey[]) {
  const record = source as Record<PropertyKey, unknown>;
  return Object.fromEntries(fields.filter((field) => field in record).map((field) => [field, record[field]]));
}

async function read(entry: AnyConfig): Promise<Record<string, unknown> | null> {
  try {
    const raw = await entry.storage.getItem(entry.key);
    if (!raw) return null;
    const saved = JSON.parse(raw) as { state?: unknown; version?: number };
    if (saved.version !== entry.version || typeof saved.state !== 'object' || saved.state === null) return null;
    return pick(saved.state, entry.fields as readonly PropertyKey[]);
  } catch (error) {
    console.warn(`[persistence] Ignoring unreadable ${entry.key}`, error);
    return null;
  }
}

interface PersistableStore {
  dispatch: AppDispatch;
  getState: () => RootState;
  subscribe: (listener: () => void) => () => void;
}

/**
 * Restores saved state, then writes each persisted slice back whenever it changes.
 * `state.hydration.done` turns true once restoring has finished, successfully or not.
 */
export function setupPersistence(store: PersistableStore) {
  const lastSlices = new Map<string, unknown>();
  const lastWritten = new Map<string, string>();
  const pending = new Map<string, Promise<void>>();

  const write = (entry: AnyConfig, value: string) => {
    lastWritten.set(entry.key, value);
    // Writes to the same key run in order, so a slow write never overwrites a newer one.
    const previous = pending.get(entry.key) ?? Promise.resolve();
    pending.set(
      entry.key,
      previous.then(() => entry.storage.setItem(entry.key, value)).catch((error) => {
        console.warn(`[persistence] Failed to save ${entry.key}`, error);
      })
    );
  };

  const saveChanges = () => {
    const state = store.getState();
    if (!state.hydration.done) return;
    for (const entry of PERSISTED) {
      const slice = state[entry.slice];
      if (lastSlices.get(entry.key) === slice) continue;
      lastSlices.set(entry.key, slice);
      const value = JSON.stringify({ state: pick(slice, entry.fields as readonly PropertyKey[]), version: entry.version });
      if (lastWritten.get(entry.key) !== value) write(entry, value);
    }
  };

  const unsubscribe = store.subscribe(saveChanges);

  void (async () => {
    const saved = await Promise.all(PERSISTED.map(read));
    PERSISTED.forEach((entry, index) => {
      const state = saved[index];
      if (!state) return;
      // Each entry's `hydrate` matches its slice; TypeScript cannot narrow the union here.
      store.dispatch((entry.hydrate as (value: Record<string, unknown>) => PayloadAction<unknown>)(state));
      lastWritten.set(entry.key, JSON.stringify({ state: pick(store.getState()[entry.slice], entry.fields as readonly PropertyKey[]), version: entry.version }));
    });
    store.dispatch(hydrationFinished());
  })();

  return unsubscribe;
}
