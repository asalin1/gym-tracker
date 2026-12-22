import { increment, key } from '../data/exercises';
import type { Days, ExerciseLog, SetLog, TargetOverride } from '../types';

export interface Session {
  date: string;
  sets: { kg: number; r: number }[];
  r1: number;
  r2: number;
}

export interface Target {
  kg: number | null;
  reps: number;
  /** Reps range top, so the UI can show "8–10". */
  r2: number;
  kind: 'start' | 'add-weight' | 'add-reps' | 'reps-only' | 'deload' | 'manual';
  why: string;
}

/** Epley estimated one-rep max. Bodyweight sets (kg 0) return 0. */
export const e1rm = (kg: number | null | undefined, r: number | null | undefined): number =>
  kg && kg > 0 && r && r > 0 ? kg * (1 + r / 30) : 0;

const round = (n: number) => Math.round(n * 100) / 100;

export const loggedSets = (sets: SetLog[] | undefined) =>
  (sets ?? []).filter((s) => s.r != null && s.r > 0).map((s) => ({ kg: s.kg ?? 0, r: s.r as number }));

/** All logged sessions of one exercise, oldest first. Sessions without reps are skipped. */
export function sessions(days: Days, name: string, before?: string): Session[] {
  const k = key(name);
  const out: Session[] = [];
  for (const date of Object.keys(days).sort()) {
    if (before && date >= before) continue;
    for (const e of days[date].wo?.ex ?? []) {
      if (key(e.n) !== k) continue;
      const sets = loggedSets(e.sets);
      if (sets.length) out.push({ date, sets, r1: e.r1, r2: e.r2 });
    }
  }
  return out;
}

/** Heaviest load used for at least one logged set. */
export const topKg = (sets: { kg: number }[]): number => (sets.length ? Math.max(...sets.map((s) => s.kg)) : 0);

export const bestE1rm = (sets: { kg: number; r: number }[]): number => Math.max(0, ...sets.map((s) => e1rm(s.kg, s.r)));

/**
 * Double progression: stay at a weight until every working set reaches the top of the
 * rep range, then add the smallest increment and drop back to the bottom of the range.
 * Three sessions with no progress at the same weight trigger a small deload.
 */
export function nextTarget(
  days: Days,
  ex: Pick<ExerciseLog, 'n' | 'r1' | 'r2'>,
  date: string,
  templateKg?: number | null,
  override?: TargetOverride,
): Target {
  const r1 = ex.r1 || 8;
  const r2 = Math.max(ex.r2 || r1, r1);
  const hist = sessions(days, ex.n, date);
  const last = hist.at(-1);
  if (override && !hist.some((h) => h.date > override.set)) {
    return { kg: override.kg, reps: override.r1, r2: override.r2, kind: 'manual', why: override.why || 'set by your coach' };
  }
  if (!last) {
    return {
      kg: templateKg ?? null,
      reps: r1,
      r2,
      kind: 'start',
      why: templateKg != null ? 'starting weight' : `pick a weight you can do ${r2} times with 2 reps left`,
    };
  }
  const kg = topKg(last.sets);
  const working = last.sets.filter((s) => s.kg === kg);
  const minReps = Math.min(...working.map((s) => s.r));

  if (kg <= 0) {
    const best = Math.max(...last.sets.map((s) => s.r));
    return { kg: 0, reps: best + 1, r2, kind: 'reps-only', why: `beat your best of ${best}` };
  }

  if (working.every((s) => s.r >= r2)) {
    const step = increment(ex.n, kg) || 2.5;
    return { kg: round(kg + step), reps: r1, r2, kind: 'add-weight', why: `hit ${r2} on every set at ${kg} kg` };
  }

  // Stall check: the last three sessions at this weight with no rep gain.
  const atKg = hist.filter((h) => topKg(h.sets) === kg).slice(-3);
  if (atKg.length === 3) {
    const score = (h: Session) => h.sets.filter((s) => s.kg === kg).reduce((t, s) => t + s.r, 0);
    if (score(atKg[2]) <= score(atKg[1]) && score(atKg[1]) <= score(atKg[0])) {
      const step = increment(ex.n, kg) || 2.5;
      const lighter = Math.max(step, Math.round((kg * 0.9) / step) * step);
      return {
        kg: round(lighter),
        reps: r2,
        r2,
        kind: 'deload',
        why: `stuck at ${kg} kg for 3 sessions, reset lighter and build back`,
      };
    }
  }

  const reps = Math.min(r2, Math.max(minReps + 1, r1));
  return { kg, reps, r2, kind: 'add-reps', why: `lowest set last time was ${minReps}` };
}

export type PrKind = 'e1rm' | 'weight' | 'reps';

/** Is this set a personal record compared with everything logged before `date`? */
export function prFor(days: Days, name: string, date: string, set: { kg: number | null; r: number | null }): PrKind | null {
  if (!set.r || set.r <= 0) return null;
  const prev = sessions(days, name, date).flatMap((s) => s.sets);
  if (!prev.length) return null;
  const kg = set.kg ?? 0;
  if (kg <= 0) {
    const best = Math.max(...prev.filter((s) => s.kg <= 0).map((s) => s.r), 0);
    return set.r > best ? 'reps' : null;
  }
  if (kg > Math.max(...prev.map((s) => s.kg))) return 'weight';
  if (e1rm(kg, set.r) > bestE1rm(prev) + 0.01) return 'e1rm';
  return null;
}

export const setsText = (sets: { kg: number | null; r: number | null }[]): string =>
  sets
    .filter((s) => s.r != null)
    .map((s) => `${s.kg ? fmtKg(s.kg) : 'BW'}×${s.r}`)
    .join(', ');

export const fmtKg = (n: number | null | undefined): string =>
  n == null ? '–' : String(Math.round(n * 100) / 100);
