import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { createJSONStorage, type StateStorage } from 'zustand/middleware';

/**
 * Plain persistent storage (AsyncStorage on native, localStorage on web).
 * Use for non-sensitive data: cart, wishlist, preferences, history.
 */
export const appStorage = createJSONStorage(() => AsyncStorage);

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
const secureStateStorage: StateStorage = {
  async getItem(name) {
    if (Platform.OS === 'web') return webStorage()?.getItem(name) ?? null;
    try {
      return await SecureStore.getItemAsync(name);
    } catch (error) {
      console.warn('[storage] Failed to read secure item', error);
      return null;
    }
  },
  async setItem(name, value) {
    if (Platform.OS === 'web') {
      webStorage()?.setItem(name, value);
      return;
    }
    try {
      await SecureStore.setItemAsync(name, value);
    } catch (error) {
      console.warn('[storage] Failed to write secure item', error);
    }
  },
  async removeItem(name) {
    if (Platform.OS === 'web') {
      webStorage()?.removeItem(name);
      return;
    }
    try {
      await SecureStore.deleteItemAsync(name);
    } catch (error) {
      console.warn('[storage] Failed to delete secure item', error);
    }
  },
};

export const secureStorage = createJSONStorage(() => secureStateStorage);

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
