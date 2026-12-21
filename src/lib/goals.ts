import { key } from '../data/exercises';
import { bestE1rm, e1rm, fmtKg, sessions } from './progression';
import { weights } from './stats';
import type { Days, Goal, Settings } from '../types';

export interface GoalProgress {
  /** 0–1. */
  pct: number;
  text: string;
}

const clamp = (n: number) => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0));

export function goalProgress(g: Goal, days: Days, s: Settings): GoalProgress {
  if (g.kind === 'weight') {
    const cur = weights(days).at(-1)?.v;
    const target = g.target ?? s.goalWeight;
    if (cur == null || !target) return { pct: 0, text: 'No weigh-ins yet' };
    const start = s.startWeight || weights(days)[0]?.v || cur;
    return { pct: clamp((start - cur) / (start - target || 1)), text: `${fmtKg(cur)} kg now, ${fmtKg(Math.max(0, cur - target))} kg to go` };
  }
  if (g.kind === 'lift') {
    const sets = sessions(days, g.ex ?? '').flatMap((x) => x.sets);
    const kg = g.kg ?? 0;
    const reps = g.reps ?? 1;
    if (!sets.length) return { pct: 0, text: 'Not logged yet' };
    if (kg <= 0) {
      const best = Math.max(...sets.map((x) => x.r));
      return { pct: clamp(best / reps), text: `Best ${best} reps` };
    }
    const atKg = sets.filter((x) => x.kg >= kg).map((x) => x.r);
    const best = bestE1rm(sets);
    return {
      pct: clamp(best / e1rm(kg, reps)),
      text: atKg.length ? `Best at ${fmtKg(kg)} kg: ${Math.max(...atKg)} reps` : `Best est. max ${Math.round(best)} kg of ${Math.round(e1rm(kg, reps))}`,
    };
  }
  const c = g.current ?? 0;
  const t = g.target || 1;
  return { pct: clamp(c / t), text: `${c} of ${t}${g.unit ? ' ' + g.unit : ''}` };
}

export const goalLabel = (g: Goal): string =>
  g.kind === 'lift' ? (g.kg ? `${fmtKg(g.kg)} kg × ${g.reps}` : `${g.reps} reps`) : g.kind === 'weight' ? `${fmtKg(g.target)} kg` : `${g.target}${g.unit ? ' ' + g.unit : ''}`;

export const liftGoalFor = (goals: Goal[], name: string): Goal | undefined =>
  goals.find((g) => g.kind === 'lift' && !g.done && key(g.ex) === key(name));

export const goalIdFor = (name: string): string => 'x-' + key(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
