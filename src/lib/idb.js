import { get, set, del, clear } from 'idb-keyval'

const KEY_PREFIX = 'planner:v1:'

export const cacheGet = (key) => get(KEY_PREFIX + key)
export const cacheSet = (key, value) => set(KEY_PREFIX + key, value)
export const cacheDel = (key) => del(KEY_PREFIX + key)
export const cacheClearAll = () => {
  const keys = ['state', 'lastSyncedAt']
  return Promise.all(keys.map((k) => del(KEY_PREFIX + k)))
}
