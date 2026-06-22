/**
 * Simple in-memory cache — survives navigation, cleared on sign-out.
 * Not persisted to disk, so it resets on app restart (that's fine).
 */

type CacheEntry<T> = { data: T; fetchedAt: number };

const store: Record<string, CacheEntry<any>> = {};

const TTL_MS = 600_000; // 10 minutes — stale after this

export const cache = {
  get<T>(key: string): T | null {
    const entry = store[key];
    if (!entry) return null;
    if (Date.now() - entry.fetchedAt > TTL_MS) return null; // stale
    return entry.data as T;
  },

  set<T>(key: string, data: T) {
    store[key] = { data, fetchedAt: Date.now() };
  },

  invalidate(key: string) {
    delete store[key];
  },

  clear() {
    Object.keys(store).forEach(k => delete store[k]);
  },
};
