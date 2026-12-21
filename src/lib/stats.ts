import { addDays } from './dates';
import type { Days } from '../types';

export interface Point {
  date: string;
  v: number;
}

export const weights = (days: Days): Point[] =>
  Object.keys(days)
    .sort()
    .filter((d) => typeof days[d].w === 'number')
    .map((d) => ({ date: d, v: days[d].w as number }));

export const mean = (xs: number[]): number | null => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/** Average of the points whose date is in [from, to]. */
export const avgBetween = (pts: Point[], from: string, to: string): number | null =>
  mean(pts.filter((p) => p.date >= from && p.date <= to).map((p) => p.v));

export const countBetween = (pts: Point[], from: string, to: string): number =>
  pts.filter((p) => p.date >= from && p.date <= to).length;

/** 7-day rolling average ending on each weigh-in. */
export const rolling = (pts: Point[]): Point[] =>
  pts.map((p) => ({ date: p.date, v: avgBetween(pts, addDays(p.date, -6), p.date) as number }));

export interface WeightTrend {
  avg: number | null;
  prevAvg: number | null;
  /** kg lost per week (positive = losing). Null when either week has fewer than 3 weigh-ins. */
  rate: number | null;
}

export function weightTrend(days: Days, end: string): WeightTrend {
  const pts = weights(days);
  const from = addDays(end, -6);
  const pFrom = addDays(end, -13);
  const pTo = addDays(end, -7);
  const avg = avgBetween(pts, from, end);
  const prevAvg = avgBetween(pts, pFrom, pTo);
  const enough = countBetween(pts, from, end) >= 3 && countBetween(pts, pFrom, pTo) >= 3;
  return { avg, prevAvg, rate: enough && avg != null && prevAvg != null ? prevAvg - avg : null };
}

/** Average of a 1–5 check-in field over the last 7 days. */
export function checkin(days: Days, end: string, field: 'energy' | 'hunger' | 'strength' | 'sleep'): number | null {
  const xs: number[] = [];
  for (let i = 0; i < 7; i++) {
    const v = days[addDays(end, -i)]?.[field];
    if (typeof v === 'number') xs.push(v);
  }
  return mean(xs);
}
