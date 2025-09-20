import type { StateStorage } from "zustand/middleware";

const NAMESPACE = "shield-your-peace";
const DB_NAME = `${NAMESPACE}-db`;
const DB_STORE = "kv";
const DB_VERSION = 1;

const memoryStore = new Map<string, string>();

interface StorageAdapter extends StateStorage {
  type: "memory" | "localStorage" | "indexedDB";
  clear?: () => void | Promise<void>;
}

function createMemoryAdapter(): StorageAdapter {
  return {
    type: "memory",
    getItem: (name) => memoryStore.get(name) ?? null,
    setItem: (name, value) => {
      memoryStore.set(name, value);
    },
    removeItem: (name) => {
      memoryStore.delete(name);
    },
    clear: () => memoryStore.clear(),
  };
}

function createLocalStorageAdapter(): StorageAdapter | null {
  if (typeof window === "undefined" || !("localStorage" in window)) {
    return null;
  }

  try {
    const storage = window.localStorage;
    const probeKey = `${NAMESPACE}::probe`;
    storage.setItem(probeKey, "1");
    storage.removeItem(probeKey);

    return {
      type: "localStorage",
      getItem: (name) => {
        try {
          return storage.getItem(name);
        } catch (error) {
          console.warn(`storage: localStorage getItem failed for ${name}`, error);
          return null;
        }
      },
      setItem: (name, value) => {
        try {
          storage.setItem(name, value);
        } catch (error) {
          console.warn(`storage: localStorage setItem failed for ${name}`, error);
        }
      },
      removeItem: (name) => {
        try {
          storage.removeItem(name);
        } catch (error) {
          console.warn(`storage: localStorage removeItem failed for ${name}`, error);
        }
      },
      clear: () => {
        try {
          storage.clear();
        } catch (error) {
          console.warn("storage: localStorage clear failed", error);
        }
      },
    };
  } catch (error) {
    console.warn("storage: localStorage unavailable, attempting IndexedDB", error);
    return null;
  }
}

function createIndexedDBAdapter(): StorageAdapter | null {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return null;
  }

  let dbPromise: Promise<IDBDatabase> | null = null;

  const getDatabase = () => {
    if (!dbPromise) {
      dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
        const request = window.indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = () => {
          if (!request.result.objectStoreNames.contains(DB_STORE)) {
            request.result.createObjectStore(DB_STORE);
          }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error("IndexedDB error"));
      }).catch((error) => {
        console.warn("storage: IndexedDB unavailable", error);
        dbPromise = null;
        throw error;
      });
    }

    return dbPromise;
  };

  const run = async <T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>) => {
    try {
      const db = await getDatabase();
      return await new Promise<T>((resolve, reject) => {
        const tx = db.transaction(DB_STORE, mode);
        const store = tx.objectStore(DB_STORE);
        const request = fn(store);

        request.onsuccess = () => resolve(request.result as T);
        request.onerror = () => reject(request.error ?? new Error("IndexedDB request failed"));
        tx.onabort = () => reject(tx.error ?? new Error("IndexedDB transaction aborted"));
      });
    } catch (error) {
      console.warn("storage: IndexedDB operation failed", error);
      throw error;
    }
  };

  return {
    type: "indexedDB",
    async getItem(name) {
      try {
        const value = await run<IDBValidKey | undefined>("readonly", (store) => store.get(name));
        if (typeof value === "string") return value;
        return value != null ? String(value) : null;
      } catch {
        return null;
      }
    },
    async setItem(name, value) {
      try {
        await run("readwrite", (store) => store.put(value, name));
      } catch (error) {
        console.warn(`storage: IndexedDB setItem failed for ${name}`, error);
      }
    },
    async removeItem(name) {
      try {
        await run("readwrite", (store) => store.delete(name));
      } catch (error) {
        console.warn(`storage: IndexedDB removeItem failed for ${name}`, error);
      }
    },
    async clear() {
      try {
        await run("readwrite", (store) => store.clear());
      } catch (error) {
        console.warn("storage: IndexedDB clear failed", error);
      }
    },
  };
}

let cachedAdapter: StorageAdapter | null = null;

function resolveAdapter(): StorageAdapter {
  if (typeof window === "undefined") {
    return createMemoryAdapter();
  }

  if (cachedAdapter) {
    return cachedAdapter;
  }

  const local = createLocalStorageAdapter();
  if (local) {
    cachedAdapter = local;
    return local;
  }

  const idb = createIndexedDBAdapter();
  if (idb) {
    cachedAdapter = idb;
    return idb;
  }

  const memory = createMemoryAdapter();
  cachedAdapter = memory;
  return memory;
}

export function storageKey(key: string): string {
  return `${NAMESPACE}:${key}`;
}

export const STORAGE_NAMESPACE = NAMESPACE;
export const STORAGE_DB_NAME = DB_NAME;
export const STORAGE_DB_STORE = DB_STORE;

export function getStateStorage(): StateStorage {
  const adapter = resolveAdapter();

  return {
    getItem: (name) => adapter.getItem(name),
    setItem: (name, value) => adapter.setItem(name, value),
    removeItem: (name) => adapter.removeItem(name),
  };
}

export type MigrationMap<T> = Record<number, (state: T) => T>;

export function createPersistMigrate<T extends object>(
  initialState: T,
  migrations: MigrationMap<T> = {},
) {
  const ordered = Object.keys(migrations)
    .map((version) => Number(version))
    .filter((version) => Number.isFinite(version))
    .sort((a, b) => a - b);

  return (persistedState: unknown, persistedVersion: number): T => {
    if (!persistedState || typeof persistedState !== "object") {
      return initialState;
    }

    let state: T = { ...initialState, ...(persistedState as Partial<T>) };

    for (const version of ordered) {
      if (persistedVersion < version) {
        try {
          state = migrations[version](state);
        } catch (error) {
          console.warn(`storage: migration for version ${version} failed`, error);
          return initialState;
        }
      }
    }

    return state;
  };
}

export function getStorageType(): StorageAdapter["type"] {
  return resolveAdapter().type;
}
