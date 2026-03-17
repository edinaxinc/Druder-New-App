const DB_NAME = "druder-offline";
const STORE_NAME = "mutation-queue";
const DB_VERSION = 1;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export interface QueuedMutation {
  id: string;
  method: string;
  url: string;
  data?: unknown;
  timestamp: number;
}

export async function enqueueMutation(
  method: string,
  url: string,
  data?: unknown,
): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(STORE_NAME, "readwrite");
  const store = tx.objectStore(STORE_NAME);
  const item: QueuedMutation = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    method,
    url,
    data,
    timestamp: Date.now(),
  };
  return new Promise((resolve, reject) => {
    const req = store.add(item);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

export async function getQueuedMutations(): Promise<QueuedMutation[]> {
  const db = await openDB();
  const tx = db.transaction(STORE_NAME, "readonly");
  const store = tx.objectStore(STORE_NAME);
  return new Promise((resolve, reject) => {
    const req = store.getAll();
    req.onsuccess = () => {
      resolve(req.result ?? []);
      db.close();
    };
    req.onerror = () => reject(req.error);
  });
}

export async function removeQueuedMutation(id: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(STORE_NAME, "readwrite");
  const store = tx.objectStore(STORE_NAME);
  return new Promise((resolve, reject) => {
    const req = store.delete(id);
    req.onsuccess = () => {
      resolve();
      db.close();
    };
    req.onerror = () => reject(req.error);
  });
}
