import { openDB } from "idb";

const DB_NAME = "druder-offline";
const STORE_NAME = "mutations";

export interface QueuedMutation {
  id: string;
  method: string;
  url: string;
  data?: unknown;
  enqueuedAt: number;
}

async function getDb() {
  return openDB(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    },
  });
}

export async function enqueueMutation(method: string, url: string, data?: unknown): Promise<void> {
  const db = await getDb();
  const entry: QueuedMutation = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    method,
    url,
    data,
    enqueuedAt: Date.now(),
  };
  await db.put(STORE_NAME, entry);
  window.dispatchEvent(new Event("druder:queue-changed"));
}

export async function getQueuedMutations(): Promise<QueuedMutation[]> {
  const db = await getDb();
  const all = await db.getAll(STORE_NAME);
  return all.sort((a, b) => a.enqueuedAt - b.enqueuedAt);
}

export async function removeQueuedMutation(id: string): Promise<void> {
  const db = await getDb();
  await db.delete(STORE_NAME, id);
  window.dispatchEvent(new Event("druder:queue-changed"));
}
