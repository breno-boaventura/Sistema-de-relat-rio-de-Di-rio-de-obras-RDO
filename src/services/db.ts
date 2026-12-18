import { RDOData } from '../types';

const DB_NAME = 'rdo_diario_obra_db';
const DB_VERSION = 1;
const STORE_NAME = 'rdos';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('IndexedDB não é suportado neste navegador.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('data', 'data', { unique: false });
        store.createIndex('obra', 'obra', { unique: false });
        store.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Fallback using LocalStorage if IndexedDB fails in certain restricted iframe contexts
const FALLBACK_KEY = 'rdo_saved_reports_fallback';

function getFallbackReports(): RDOData[] {
  try {
    const raw = localStorage.getItem(FALLBACK_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveFallbackReports(list: RDOData[]) {
  try {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(list));
  } catch (err) {
    console.warn('Fallback storage full or unavailable', err);
  }
}

export async function getAllRDOs(): Promise<RDOData[]> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();

      req.onsuccess = () => {
        const list: RDOData[] = req.result || [];
        // Sort descending by date, then updatedAt
        list.sort((a, b) => {
          const dateDiff = (b.data || '').localeCompare(a.data || '');
          if (dateDiff !== 0) return dateDiff;
          return (b.updatedAt || '').localeCompare(a.updatedAt || '');
        });
        resolve(list);
      };
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('Usando fallback de armazenamento para listagem:', err);
    const list = getFallbackReports();
    list.sort((a, b) => (b.data || '').localeCompare(a.data || ''));
    return list;
  }
}

export async function getRDOById(id: string): Promise<RDOData | null> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(id);

      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('Usando fallback de armazenamento para busca:', err);
    const list = getFallbackReports();
    return list.find((item) => item.id === id) || null;
  }
}

export async function saveRDO(rdo: RDOData): Promise<void> {
  const updatedRDO: RDOData = {
    ...rdo,
    updatedAt: new Date().toISOString(),
  };

  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(updatedRDO);

      req.onsuccess = () => {
        // Also update lightweight fallback (without large images if needed, or with if space allows)
        try {
          const list = getFallbackReports().filter((item) => item.id !== updatedRDO.id);
          list.push({ ...updatedRDO, fotos: [] });
          saveFallbackReports(list);
        } catch {
          // ignore
        }
        resolve();
      };
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('Usando fallback de armazenamento para salvar:', err);
    const list = getFallbackReports().filter((item) => item.id !== updatedRDO.id);
    list.push(updatedRDO);
    saveFallbackReports(list);
  }
}

export async function deleteRDO(id: string): Promise<void> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(id);

      req.onsuccess = () => {
        const list = getFallbackReports().filter((item) => item.id !== id);
        saveFallbackReports(list);
        resolve();
      };
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('Usando fallback de armazenamento para excluir:', err);
    const list = getFallbackReports().filter((item) => item.id !== id);
    saveFallbackReports(list);
  }
}

export async function exportAllRDOsJSON(): Promise<string> {
  const all = await getAllRDOs();
  return JSON.stringify(all, null, 2);
}

export async function importRDOsJSON(jsonString: string): Promise<number> {
  const parsed = JSON.parse(jsonString);
  if (!Array.isArray(parsed)) {
    throw new Error('Formato de arquivo JSON inválido. Esperava-se uma lista de RDOs.');
  }

  let count = 0;
  for (const item of parsed) {
    if (item && item.id && item.obra && item.data) {
      await saveRDO(item);
      count++;
    }
  }
  return count;
}
