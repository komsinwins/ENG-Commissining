/**
 * Durable browser storage engine backed by IndexedDB (high-capacity, hundreds of MB+)
 * so uploaded equipment & handover photos never fail silently due to the 5MB localStorage quota.
 */

const DB_NAME = 'commissioning_durable_db';
const DB_VERSION = 1;
const STORE_NAME = 'kv_store';

let dbPromise: Promise<IDBDatabase | null> | null = null;

function isIndexedDBAvailable(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
  } catch {
    return false;
  }
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (!isIndexedDBAvailable()) {
    return Promise.resolve(null);
  }
  if (dbPromise) {
    return dbPromise;
  }

  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };

      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };

      request.onerror = () => {
        console.error('Failed to open IndexedDB:', request.error);
        dbPromise = null;
        resolve(null);
      };

      request.onblocked = () => {
        console.warn('IndexedDB open blocked by another tab');
        resolve(null);
      };
    } catch (err) {
      console.error('IndexedDB initialization error:', err);
      dbPromise = null;
      resolve(null);
    }
  });

  return dbPromise;
}

export async function idbGetAllEntries(): Promise<Record<string, unknown>> {
  const db = await openDatabase();
  if (!db) return {};

  return new Promise<Record<string, unknown>>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const entries: Record<string, unknown> = {};

      const cursorReq = store.openCursor();
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          entries[String(cursor.key)] = cursor.value;
          cursor.continue();
        }
      };

      tx.oncomplete = () => resolve(entries);
      tx.onerror = () => {
        console.error('IndexedDB read-all error:', tx.error);
        resolve(entries);
      };
    } catch (err) {
      console.error('IndexedDB cursor error:', err);
      resolve({});
    }
  });
}

export async function idbPutEntry(key: string, value: unknown): Promise<boolean> {
  const db = await openDatabase();
  if (!db) return false;

  return new Promise<boolean>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(value, key);

      tx.oncomplete = () => resolve(true);
      tx.onerror = () => {
        console.error(`IndexedDB write error for ${key}:`, tx.error);
        resolve(false);
      };
      tx.onabort = () => {
        console.error(`IndexedDB write aborted for ${key}:`, tx.error);
        resolve(false);
      };
    } catch (err) {
      console.error(`IndexedDB put exception for ${key}:`, err);
      resolve(false);
    }
  });
}

export async function idbPutMany(entries: Array<[string, unknown]>): Promise<boolean> {
  if (entries.length === 0) return true;
  const db = await openDatabase();
  if (!db) return false;

  return new Promise<boolean>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      for (const [key, value] of entries) {
        store.put(value, key);
      }

      tx.oncomplete = () => resolve(true);
      tx.onerror = () => {
        console.error('IndexedDB batch write error:', tx.error);
        resolve(false);
      };
      tx.onabort = () => {
        console.error('IndexedDB batch write aborted:', tx.error);
        resolve(false);
      };
    } catch (err) {
      console.error('IndexedDB batch put exception:', err);
      resolve(false);
    }
  });
}

export async function estimateDurableStorageUsage(): Promise<{
  usedBytes: number;
  quotaBytes: number;
} | null> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      return {
        usedBytes: est.usage || 0,
        quotaBytes: est.quota || 0,
      };
    }
  } catch {
    // ignore unsupported estimate API
  }
  return null;
}
