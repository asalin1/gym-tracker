import { DEFAULT_CONFIG } from '../data/defaults';
import type { Config, Day, Goal, Settings } from '../types';
import type { Snapshot } from './db';

export const BACKUP_VERSION = 1;

export interface Backup extends Snapshot {
  app: 'gym-tracker';
  version: number;
  exported: string;
}

export const toBackup = (s: Snapshot): Backup => ({
  app: 'gym-tracker',
  version: BACKUP_VERSION,
  exported: new Date().toISOString(),
  ...s,
});

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Accepts this app's backups and the first web tracker's export
 * ({ config: { targets, templates }, days, goals }) and normalises both.
 */
export function parseBackup(raw: unknown): Snapshot {
  if (!isObj(raw)) throw new Error('Not a backup file.');
  const days: Record<string, Day> = {};
  if (isObj(raw.days)) {
    for (const [date, d] of Object.entries(raw.days)) if (DATE.test(date) && isObj(d)) days[date] = d as Day;
  }
  const goals: Goal[] = Array.isArray(raw.goals)
    ? raw.goals.filter((g): g is Goal => isObj(g) && typeof g.id === 'string' && typeof g.title === 'string')
    : [];
  let config: Config | null = null;
  if (isObj(raw.config)) {
    const c = raw.config as Record<string, unknown>;
    const legacy = isObj(c.targets) ? (c.targets as Record<string, unknown>) : null;
    const settings: Settings = { ...DEFAULT_CONFIG.settings, ...(isObj(c.settings) ? (c.settings as Partial<Settings>) : {}) };
    if (legacy) {
      for (const k of ['startWeight', 'goalWeight', 'startDate', 'steps'] as const) {
        if (legacy[k] != null) (settings as unknown as Record<string, unknown>)[k] = legacy[k];
      }
    }
    config = {
      settings,
      templates: Array.isArray(c.templates) ? (c.templates as Config['templates']) : DEFAULT_CONFIG.templates,
      schedule: Array.isArray(c.schedule) && c.schedule.length === 7 ? (c.schedule as string[]) : DEFAULT_CONFIG.schedule,
      overrides: isObj(c.overrides) ? (c.overrides as Config['overrides']) : {},
    };
  }
  if (!Object.keys(days).length && !goals.length && !config) throw new Error('This file has no tracker data.');
  return { config, days, goals };
}
