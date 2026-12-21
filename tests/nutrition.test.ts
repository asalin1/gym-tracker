import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../src/data/defaults';
import { addDays } from '../src/lib/dates';
import { calorieAdvice, dayTargets } from '../src/lib/nutrition';
import type { Days } from '../src/types';

const s = { ...DEFAULT_CONFIG.settings, startWeight: 85, goalWeight: 80, baseKcal: 2100, rate: 0.45 };

/** 14 daily weigh-ins ending on `end`, dropping `perWeek` kg a week. */
function series(end: string, start: number, perWeek: number, extra: Partial<Days[string]> = {}): Days {
  const days: Days = {};
  for (let i = 13; i >= 0; i--) days[addDays(end, -i)] = { w: +(start - ((13 - i) * perWeek) / 7).toFixed(2), ...extra };
  return days;
}

describe('dayTargets', () => {
  it('gives training days more calories and carbs than rest days', () => {
    const train = dayTargets(s, 84, 'train');
    const rest = dayTargets(s, 84, 'rest');
    expect(train.kcal).toBe(2200);
    expect(rest.kcal).toBe(1950);
    expect(train.c).toBeGreaterThan(rest.c);
    expect(train.p).toBe(185);
  });
  it('caps protein at 190 g', () => expect(dayTargets(s, 100, 'train').p).toBe(190));
  it('includes accepted adjustments', () => expect(dayTargets({ ...s, kcalAdjust: 150 }, 84, 'train').kcal).toBe(2350));
});

describe('calorieAdvice', () => {
  const end = '2026-12-31';
  it('needs two weeks of weigh-ins', () => expect(calorieAdvice({}, s, end).status).toBe('no-data'));
  it('keeps calories when on pace', () => {
    const a = calorieAdvice(series(end, 85, 0.5), s, end);
    expect(a).toMatchObject({ status: 'on-pace', delta: 0 });
  });
  it('adds calories when losing more than 1 kg a week', () => {
    const a = calorieAdvice(series(end, 86, 1.4), s, end);
    expect(a.status).toBe('too-fast');
    expect(a.delta).toBeGreaterThan(0);
  });
  it('adds more when check-ins also look bad', () => {
    const a = calorieAdvice(series(end, 86, 1.4, { energy: 2, hunger: 5 }), s, end);
    expect(a.delta).toBe(200);
  });
  it('cuts a little when weight stalls', () => {
    const a = calorieAdvice(series(end, 84, 0.05), s, end);
    expect(a).toMatchObject({ status: 'too-slow', delta: -150 });
  });
});
