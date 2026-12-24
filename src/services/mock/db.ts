/**
 * Persistence for the mock backend. The database lives in memory and is written to
 * AsyncStorage (debounced) after every mutating request, so accounts, orders and addresses
 * survive app restarts just like a real server would.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { AppNotification, User } from '@/types';
import { createId } from '@/utils/random';
import { STORAGE_KEYS } from '@/utils/storage';

import { DB_VERSION, emptyUserData, type MockDatabase, type UserData, type UserRecord } from './schema';
import { createSeedDatabase } from './seed';

interface DatabaseState {
  database: MockDatabase | null;
  loading: Promise<MockDatabase> | null;
  saveTimer: ReturnType<typeof setTimeout> | null;
}

/**
 * Kept on `globalThis` so Fast Refresh, which re-runs this module when a dependency is edited,
 * reuses the loaded database instead of forking a second copy that diverges from it.
 */
const state: DatabaseState = ((globalThis as { __buybucketMockDb?: DatabaseState }).__buybucketMockDb ??= {
  database: null,
  loading: null,
  saveTimer: null,
});

async function persist(db: MockDatabase) {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.mockDatabase, JSON.stringify(db));
  } catch (error) {
    console.warn('[mock-db] Failed to save the mock database', error);
  }
}

async function load(): Promise<MockDatabase> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.mockDatabase);
    if (raw) {
      const parsed = JSON.parse(raw) as MockDatabase;
      if (parsed && parsed.version === DB_VERSION) return parsed;
    }
  } catch (error) {
    console.warn('[mock-db] Could not read the mock database; reseeding', error);
  }
  const seeded = createSeedDatabase(Date.now());
  await persist(seeded);
  return seeded;
}

/** Resolves once the database is loaded (or seeded on first launch). */
export function ready(): Promise<MockDatabase> {
  state.loading ??= load().then((db) => {
    state.database = db;
    return db;
  });
  return state.loading;
}

export function getDb(): MockDatabase {
  if (!state.database) throw new Error('The mock database was used before it finished loading');
  return state.database;
}

export function scheduleSave() {
  if (state.saveTimer) clearTimeout(state.saveTimer);
  state.saveTimer = setTimeout(() => {
    state.saveTimer = null;
    if (state.database) void persist(state.database);
  }, 250);
}

/** Restores the demo data (handy for testers; exposed in Help & Support in mock mode). */
export async function resetMockDatabase() {
  state.database = createSeedDatabase(Date.now());
  state.loading = Promise.resolve(state.database);
  await persist(state.database);
}

export function findUser(userId: string): UserRecord | undefined {
  return getDb().users.find((user) => user.id === userId);
}

export function requireUser(userId: string): UserRecord {
  const user = findUser(userId);
  if (!user) throw new Error(`Unknown user ${userId}`);
  return user;
}

export function userData(userId: string): UserData {
  const db = getDb();
  db.data[userId] ??= emptyUserData();
  return db.data[userId];
}

/** Public profile (never includes credentials). */
export function toPublicUser(record: UserRecord): User {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    phone: record.phone,
    gender: record.gender,
    dateOfBirth: record.dateOfBirth,
    avatarUrl: record.avatarUrl,
    createdAt: record.createdAt,
  };
}

export function addNotification(
  userId: string,
  notification: Omit<AppNotification, 'id' | 'createdAt' | 'read'>,
  now: number
): AppNotification {
  const created: AppNotification = {
    ...notification,
    id: createId('ntf'),
    createdAt: new Date(now).toISOString(),
    read: false,
  };
  const data = userData(userId);
  data.notifications = [created, ...data.notifications].slice(0, 60);
  return created;
}
