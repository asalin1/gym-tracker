import type { Config, Day, Goal } from '../types';

/** Thin promise wrapper over IndexedDB. Stores: days (key = date), goals (key = id), meta (key = name). */
const NAME = 'gym-tracker';
const VERSION = 1;

let dbp: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  dbp ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('days')) db.createObjectStore('days');
      if (!db.objectStoreNames.contains('goals')) db.createObjectStore('goals', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbp;
}

const done = (tx: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });

const request = <T>(r: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

export interface Snapshot {
  config: Config | null;
  days: Record<string, Day>;
  goals: Goal[];
}

export async function loadAll(): Promise<Snapshot> {
  const db = await open();
  const tx = db.transaction(['days', 'goals', 'meta'], 'readonly');
  const daysStore = tx.objectStore('days');
  const [keys, values, goals, config] = await Promise.all([
    request(daysStore.getAllKeys()),
    request(daysStore.getAll()),
    request(tx.objectStore('goals').getAll()),
    request(tx.objectStore('meta').get('config')),
  ]);
  const days: Record<string, Day> = {};
  keys.forEach((k, i) => (days[String(k)] = values[i]));
  return { config: (config as Config) ?? null, days, goals: goals as Goal[] };
}

export async function putDay(date: string, day: Day): Promise<void> {
  const db = await open();
  const tx = db.transaction('days', 'readwrite');
  tx.objectStore('days').put(day, date);
  await done(tx);
}

export async function deleteDay(date: string): Promise<void> {
  const db = await open();
  const tx = db.transaction('days', 'readwrite');
  tx.objectStore('days').delete(date);
  await done(tx);
}

export async function putConfig(config: Config): Promise<void> {
  const db = await open();
  const tx = db.transaction('meta', 'readwrite');
  tx.objectStore('meta').put(config, 'config');
  await done(tx);
}

export async function putGoal(goal: Goal): Promise<void> {
  const db = await open();
  const tx = db.transaction('goals', 'readwrite');
  tx.objectStore('goals').put(goal);
  await done(tx);
}

export async function deleteGoal(id: string): Promise<void> {
  const db = await open();
  const tx = db.transaction('goals', 'readwrite');
  tx.objectStore('goals').delete(id);
  await done(tx);
}

/** Replace everything in one transaction (used by backup import). */
export async function replaceAll(s: Snapshot): Promise<void> {
  const db = await open();
  const tx = db.transaction(['days', 'goals', 'meta'], 'readwrite');
  const days = tx.objectStore('days');
  const goals = tx.objectStore('goals');
  days.clear();
  goals.clear();
  for (const [date, d] of Object.entries(s.days)) days.put(d, date);
  for (const g of s.goals) goals.put(g);
  if (s.config) tx.objectStore('meta').put(s.config, 'config');
  await done(tx);
}

/** Ask the browser not to evict our data under storage pressure. */
export async function persist(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
