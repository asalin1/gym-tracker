import { addDays } from './dates';
import { bestE1rm, sessions } from './progression';
import type { Days } from '../types';

export interface StrengthTrend {
  /** Average % change of best e1RM per exercise, last 14 days vs the 14 before. */
  pct: number | null;
  exercises: number;
}

/** Compares each exercise's best estimated max in the last two weeks with the two weeks before. */
export function strengthTrend(days: Days, end: string): StrengthTrend {
  const names = new Set<string>();
  for (const d of Object.values(days)) for (const e of d.wo?.ex ?? []) names.add(e.n);
  const recentFrom = addDays(end, -13);
  const prevFrom = addDays(end, -27);
  const changes: number[] = [];
  for (const n of names) {
    const all = sessions(days, n).filter((s) => s.date <= end);
    const recent = all.filter((s) => s.date >= recentFrom).flatMap((s) => s.sets);
    const prev = all.filter((s) => s.date >= prevFrom && s.date < recentFrom).flatMap((s) => s.sets);
    const a = bestE1rm(recent);
    const b = bestE1rm(prev);
    if (a > 0 && b > 0) changes.push((a - b) / b);
  }
  return {
    pct: changes.length ? (changes.reduce((x, y) => x + y, 0) / changes.length) * 100 : null,
    exercises: changes.length,
  };
}
