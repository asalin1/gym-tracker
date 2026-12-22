import { useEffect, useState } from 'preact/hooks';
import { DEFAULT_CONFIG } from './data/defaults';
import * as db from './lib/db';
import type { Config, Day, Days, Goal } from './types';

export interface AppState {
  ready: boolean;
  config: Config;
  days: Days;
  goals: Goal[];
  saveError: string | null;
}

let state: AppState = { ready: false, config: DEFAULT_CONFIG, days: {}, goals: [], saveError: null };
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());
const set = (patch: Partial<AppState>) => {
  state = { ...state, ...patch };
  emit();
};

export const getState = () => state;

/** Re-render the calling component whenever the store changes. */
export function useStore(): AppState {
  const [, tick] = useState(0);
  useEffect(() => {
    const l = () => tick((n) => n + 1);
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);
  return state;
}

// Writes are debounced per key so typing in a field doesn't hammer IndexedDB.
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const pending = new Map<string, () => Promise<void>>();

function schedule(key: string, write: () => Promise<void>, ms = 250) {
  clearTimeout(timers.get(key));
  pending.set(key, write);
  timers.set(
    key,
    setTimeout(() => void flushKey(key), ms),
  );
}

async function flushKey(key: string) {
  const write = pending.get(key);
  pending.delete(key);
  timers.delete(key);
  if (!write) return;
  try {
    await write();
    if (state.saveError) set({ saveError: null });
  } catch (e) {
    set({ saveError: e instanceof Error ? e.message : 'Could not save' });
  }
}

export const flushAll = () => Promise.all([...pending.keys()].map(flushKey));
addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') void flushAll();
});
addEventListener('pagehide', () => void flushAll());

export async function load() {
  const snap = await db.loadAll();
  const config = snap.config ?? DEFAULT_CONFIG;
  set({ ready: true, config: migrate(config), days: snap.days, goals: snap.goals });
  void db.persist();
}

/** Fill in fields added after a user's config was first saved. */
function migrate(c: Config): Config {
  return {
    settings: { ...DEFAULT_CONFIG.settings, ...c.settings },
    templates: c.templates ?? DEFAULT_CONFIG.templates,
    schedule: c.schedule?.length === 7 ? c.schedule : DEFAULT_CONFIG.schedule,
    overrides: c.overrides ?? {},
  };
}

export function updateDay(date: string, fn: (d: Day) => void) {
  const d: Day = structuredClone(state.days[date] ?? {});
  fn(d);
  set({ days: { ...state.days, [date]: d } });
  schedule('day:' + date, () => db.putDay(date, d));
}

export function updateConfig(fn: (c: Config) => void) {
  const c = structuredClone(state.config);
  fn(c);
  set({ config: c });
  schedule('config', () => db.putConfig(c), 400);
}

export function saveGoal(g: Goal) {
  const goals = state.goals.some((x) => x.id === g.id) ? state.goals.map((x) => (x.id === g.id ? g : x)) : [...state.goals, g];
  set({ goals });
  schedule('goal:' + g.id, () => db.putGoal(g));
}

export function removeGoal(id: string) {
  set({ goals: state.goals.filter((g) => g.id !== id) });
  schedule('goal:' + id, () => db.deleteGoal(id), 0);
}

export async function replaceAll(snap: db.Snapshot) {
  await flushAll();
  const config = migrate(snap.config ?? state.config);
  await db.replaceAll({ ...snap, config });
  set({ config, days: snap.days, goals: snap.goals });
}

export const snapshot = (): db.Snapshot => ({ config: state.config, days: state.days, goals: state.goals });
