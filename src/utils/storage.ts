import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/** String key-value storage used to persist Redux state. */
export interface KeyValueStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

/**
 * Plain persistent storage (AsyncStorage on native, localStorage on web).
 * Use for non-sensitive data: cart, wishlist, preferences, history.
 */
export const appStorage: KeyValueStorage = {
  getItem: (key) => AsyncStorage.getItem(key),
  setItem: (key, value) => AsyncStorage.setItem(key, value),
  removeItem: (key) => AsyncStorage.removeItem(key),
};

function webStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/**
 * Encrypted storage backed by the iOS Keychain / Android Keystore via expo-secure-store.
 * Falls back to localStorage on web, where SecureStore is unavailable.
 */
export const secureStorage: KeyValueStorage = {
  async getItem(key) {
    if (Platform.OS === 'web') return webStorage()?.getItem(key) ?? null;
    try {
      return await SecureStore.getItemAsync(key);
    } catch (error) {
      console.warn('[storage] Failed to read secure item', error);
      return null;
    }
  },
  async setItem(key, value) {
    if (Platform.OS === 'web') {
      webStorage()?.setItem(key, value);
      return;
    }
    try {
      await SecureStore.setItemAsync(key, value);
    } catch (error) {
      console.warn('[storage] Failed to write secure item', error);
    }
  },
  async removeItem(key) {
    if (Platform.OS === 'web') {
      webStorage()?.removeItem(key);
      return;
    }
    try {
      await SecureStore.deleteItemAsync(key);
    } catch (error) {
      console.warn('[storage] Failed to delete secure item', error);
    }
  },
};

/** Keys used for persisted state. SecureStore keys may only contain [A-Za-z0-9._-]. */
export const STORAGE_KEYS = {
  auth: 'buybucket.auth',
  cart: 'buybucket.cart',
  wishlist: 'buybucket.wishlist',
  preferences: 'buybucket.preferences',
  recentlyViewed: 'buybucket.recently-viewed',
  searchHistory: 'buybucket.search-history',
  checkout: 'buybucket.checkout',
  mockDatabase: 'buybucket.mock-db.v1',
} as const;
