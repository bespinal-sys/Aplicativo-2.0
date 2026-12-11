import { InspectionDatabase } from '../types';
import { createDefaultDatabase } from '../data/defaultUnits';

const DB_NAME = 'inspeccion_tecnica_obra_db';
const DB_VERSION = 1;
const STORE_NAME = 'app_state';
const STATE_KEY = 'primary_database';
const FALLBACK_LS_KEY = 'inspeccion_tecnica_obra_fallback_v1';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadDatabase(): Promise<InspectionDatabase> {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => {
        if (req.result && typeof req.result === 'object' && Array.isArray(req.result.units)) {
          resolve(req.result as InspectionDatabase);
        } else {
          resolve(createDefaultDatabase());
        }
      };
      req.onerror = () => resolve(createDefaultDatabase());
    });
  } catch {
    try {
      const raw = localStorage.getItem(FALLBACK_LS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as InspectionDatabase;
        if (parsed && Array.isArray(parsed.units)) return parsed;
      }
    } catch {
      // ignore fallback errors
    }
    return createDefaultDatabase();
  }
}

export async function saveDatabase(data: InspectionDatabase): Promise<void> {
  const payload: InspectionDatabase = {
    ...data,
    lastUpdatedAt: new Date().toISOString(),
  };
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(payload, STATE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      localStorage.setItem(FALLBACK_LS_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors on fallback
    }
  }
}
