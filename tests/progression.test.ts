import { describe, expect, it } from 'vitest';
import { e1rm, nextTarget, prFor, sessions } from '../src/lib/progression';
import type { Days } from '../src/types';

const day = (n: string, sets: [number, number][], r1 = 8, r2 = 10) => ({
  type: 'train' as const,
  wo: { t: 'x', name: 'x', ex: [{ n, r1, r2, sets: sets.map(([kg, r]) => ({ kg, r })) }] },
});

describe('e1rm', () => {
  it('uses the Epley formula', () => expect(e1rm(100, 10)).toBeCloseTo(133.33, 1));
  it('is zero for bodyweight or empty sets', () => {
    expect(e1rm(0, 10)).toBe(0);
    expect(e1rm(50, null)).toBe(0);
  });
});

describe('nextTarget (double progression)', () => {
  it('uses the template weight the first time', () => {
    const t = nextTarget({}, { n: 'Hack squat', r1: 8, r2: 12 }, '2026-12-21', 30);
    expect(t).toMatchObject({ kind: 'start', kg: 30, reps: 8 });
  });

  it('adds weight when every working set reaches the top of the range', () => {
    const days: Days = { '2026-12-15': day('Wide cable row', [[75, 12], [75, 12], [75, 12]], 10, 12) };
    const t = nextTarget(days, { n: 'Wide cable row', r1: 10, r2: 12 }, '2026-12-20');
    expect(t.kind).toBe('add-weight');
    expect(t.kg).toBe(80); // cable increment is 5 kg in the library
    expect(t.reps).toBe(10);
  });

  it('keeps the weight and asks for one more rep otherwise', () => {
    const days: Days = { '2026-12-15': day('Lat pulldown (wide)', [[60, 12], [65, 7], [65, 6]]) };
    const t = nextTarget(days, { n: 'Lat pulldown (wide)', r1: 8, r2: 10 }, '2026-12-20');
    expect(t).toMatchObject({ kind: 'add-reps', kg: 65, reps: 8 });
  });

  it('progresses bodyweight moves by reps', () => {
    const days: Days = { '2026-12-17': day('Pull-up', [[0, 4]], 3, 10) };
    expect(nextTarget(days, { n: 'Pull-up', r1: 3, r2: 10 }, '2026-12-20')).toMatchObject({ kind: 'reps-only', reps: 5 });
  });

  it('suggests a deload after three sessions without progress', () => {
    const days: Days = {
      '2026-12-01': day('T-bar row', [[40, 7], [40, 6]], 6, 8),
      '2026-12-05': day('T-bar row', [[40, 7], [40, 6]], 6, 8),
      '2026-12-09': day('T-bar row', [[40, 6], [40, 6]], 6, 8),
    };
    const t = nextTarget(days, { n: 'T-bar row', r1: 6, r2: 8 }, '2026-12-12');
    expect(t.kind).toBe('deload');
    expect(t.kg).toBeLessThan(40);
  });

  it('ignores sessions on or after the given date', () => {
    const days: Days = { '2026-12-20': day('Leg curl', [[41, 12], [41, 12]], 10, 12) };
    expect(sessions(days, 'Leg curl', '2026-12-20')).toHaveLength(0);
  });
});

describe('prFor', () => {
  const days: Days = { '2026-12-15': day('Shoulder press (machine)', [[90, 8], [90, 8]]) };
  it('flags a heavier weight', () => expect(prFor(days, 'Shoulder press (machine)', '2026-12-20', { kg: 95, r: 5 })).toBe('weight'));
  it('flags a better estimated max at the same weight', () =>
    expect(prFor(days, 'Shoulder press (machine)', '2026-12-20', { kg: 90, r: 9 })).toBe('e1rm'));
  it('does not flag a weaker set', () => expect(prFor(days, 'Shoulder press (machine)', '2026-12-20', { kg: 90, r: 6 })).toBeNull());
  it('never flags the very first session', () => expect(prFor({}, 'Anything', '2026-12-20', { kg: 10, r: 10 })).toBeNull());
});

describe('manual target override', () => {
  const days: Days = { '2026-12-21': day('Hack squat', [[30, 12], [30, 12]], 8, 12) };
  const ov = { kg: 40, r1: 8, r2: 10, set: '2026-12-22', why: 'coach' };
  it('replaces the computed target for the next session', () =>
    expect(nextTarget(days, { n: 'Hack squat', r1: 8, r2: 12 }, '2026-12-28', null, ov)).toMatchObject({ kind: 'manual', kg: 40, reps: 8, r2: 10 }));
  it('expires once a session is logged after it was set', () => {
    const later: Days = { ...days, '2026-12-28': day('Hack squat', [[40, 9], [40, 8]], 8, 10) };
    expect(nextTarget(later, { n: 'Hack squat', r1: 8, r2: 10 }, '2027-01-02', null, ov).kind).not.toBe('manual');
  });
});
