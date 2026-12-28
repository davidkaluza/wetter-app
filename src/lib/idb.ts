import { createStore, get, set, del } from 'idb-keyval';

const store = createStore('wetter-app', 'cache');

export interface Cached<T> {
  data: T;
  fetchedAt: number;
}

export async function cacheGet<T>(key: string): Promise<Cached<T> | undefined> {
  try {
    return await get<Cached<T>>(key, store);
  } catch {
    return undefined;
  }
}

export async function cacheSet<T>(key: string, data: T): Promise<void> {
  try {
    await set(key, { data, fetchedAt: Date.now() } satisfies Cached<T>, store);
  } catch {
    // IndexedDB can be unavailable on iOS low-storage; swallow.
  }
}

export async function cacheDelete(key: string): Promise<void> {
  try {
    await del(key, store);
  } catch {
    // ignore
  }
}
