import type { DayType, Days, Settings } from '../types';
import { checkin, weightTrend } from './stats';
import { strengthTrend } from './strength';

export interface Macros {
  kcal: number;
  p: number;
  c: number;
  f: number;
}

/**
 * Daily targets from the weekly average. Training days get more carbs, rest days a bit more fat.
 * Protein ≈ 2.2 g/kg (capped at 190 g), fat ≥ 0.65–0.75 g/kg, carbs fill the rest.
 */
export function dayTargets(s: Settings, bodyweight: number, type: DayType): Macros {
  const avg = s.baseKcal + s.kcalAdjust;
  const bw = bodyweight > 0 ? bodyweight : s.startWeight > 0 ? s.startWeight : 80;
  const p = Math.min(190, Math.round(bw * 2.2));
  if (type === 'out') {
    const kcal = avg + 600;
    const f = Math.round(bw * 1);
    return { kcal, p: Math.min(p, 170), f, c: Math.max(0, Math.round((kcal - Math.min(p, 170) * 4 - f * 9) / 4)) };
  }
  const kcal = type === 'train' ? avg + 100 : avg - 150;
  const f = Math.round(bw * (type === 'train' ? 0.65 : 0.75));
  const c = Math.max(0, Math.round((kcal - p * 4 - f * 9) / 4));
  return { kcal: Math.round(kcal), p, c, f };
}

export interface Advice {
  /** Suggested change to the daily average, in kcal. 0 = keep. */
  delta: number;
  status: 'no-data' | 'on-pace' | 'too-fast' | 'too-slow' | 'gaining';
  reasons: string[];
}

/**
 * Weekly calorie check. Looks at the 7-day weight average against the week before, the strength
 * trend and the energy / hunger / strength check-ins, and proposes a small adjustment.
 */
export function calorieAdvice(days: Days, s: Settings, end: string): Advice {
  const w = weightTrend(days, end);
  if (w.rate == null) {
    return { delta: 0, status: 'no-data', reasons: ['Needs at least 3 weigh-ins in each of the last two weeks.'] };
  }
  const st = strengthTrend(days, end);
  const energy = checkin(days, end, 'energy');
  const hunger = checkin(days, end, 'hunger');
  const feel = checkin(days, end, 'strength');
  const flags: string[] = [];
  if (st.pct != null && st.pct < -3) flags.push(`lifts down ${Math.abs(st.pct).toFixed(1)}%`);
  if (energy != null && energy <= 2.5) flags.push(`energy low (${energy.toFixed(1)}/5)`);
  if (hunger != null && hunger >= 4) flags.push(`hunger high (${hunger.toFixed(1)}/5)`);
  if (feel != null && feel <= 2.5) flags.push(`strength feels low (${feel.toFixed(1)}/5)`);
  const rate = w.rate;
  const rateTxt = `${rate >= 0 ? 'losing' : 'gaining'} ${Math.abs(rate).toFixed(2)} kg/week (target ${s.rate})`;

  if (rate < 0) {
    return { delta: -150, status: 'gaining', reasons: [rateTxt, 'Check for missed logging or extra out days first.'] };
  }
  if (rate > 1 || (rate > s.rate + 0.3 && flags.length)) {
    return { delta: flags.length >= 2 ? 200 : 150, status: 'too-fast', reasons: [rateTxt, ...flags] };
  }
  if (rate < Math.max(0.15, s.rate - 0.25) && !flags.length) {
    return { delta: -150, status: 'too-slow', reasons: [rateTxt, 'No warning signs from lifts or check-ins.'] };
  }
  return { delta: 0, status: 'on-pace', reasons: [rateTxt, ...(flags.length ? flags : ['Lifts and check-ins look fine.'])] };
}
