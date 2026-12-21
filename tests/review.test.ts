import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../src/data/defaults';
import { parseBackup, toBackup } from '../src/lib/backup';
import { goalProgress } from '../src/lib/goals';
import { weeklyReview } from '../src/lib/review';
import type { Days } from '../src/types';

const days: Days = {
  '2026-12-14': { w: 84.5, wo: { t: 'push1', name: 'Push 1', ex: [{ n: 'Lateral raise', r1: 12, r2: 15, sets: [{ kg: 7.5, r: 15 }] }] } },
  '2026-12-16': { w: 83.3, proteinHit: true, wo: { t: 'push2', name: 'Push 2', ex: [{ n: 'Lateral raise', r1: 12, r2: 15, sets: [{ kg: 12.5, r: 12 }] }] } },
  '2026-12-18': { w: 84.2, steps: 4000 },
};

describe('weeklyReview', () => {
  const r = weeklyReview(days, DEFAULT_CONFIG, [], '2026-12-20');
  it('counts sessions and finds PRs', () => {
    expect(r.sections.find((s) => s.title === 'Training')!.lines[0]).toMatch(/^2 sessions logged/);
    expect(r.text).toContain('Lateral raise 12.5×12');
  });
  it('turns gaps into actions', () => {
    expect(r.actions.some((a) => a.includes('Weigh in'))).toBe(true);
    expect(r.actions.length).toBeLessThanOrEqual(4);
  });
});

describe('goalProgress', () => {
  it('tracks bodyweight rep goals', () => {
    const d: Days = { '2026-12-17': { wo: { t: '', name: '', ex: [{ n: 'Pull-up', r1: 3, r2: 10, sets: [{ kg: 0, r: 4 }] }] } } };
    expect(goalProgress({ id: 'p', title: '', kind: 'lift', ex: 'Pull-up', kg: 0, reps: 10 }, d, DEFAULT_CONFIG.settings).pct).toBeCloseTo(0.4);
  });
});

describe('backup', () => {
  it('round-trips its own format', () => {
    const snap = parseBackup(JSON.parse(JSON.stringify(toBackup({ config: DEFAULT_CONFIG, days, goals: [] }))));
    expect(Object.keys(snap.days)).toHaveLength(3);
    expect(snap.config?.templates.length).toBe(DEFAULT_CONFIG.templates.length);
  });
  it('imports the first web tracker export', () => {
    const snap = parseBackup({
      config: { targets: { startWeight: 85, goalWeight: 80.5, startDate: '2026-12-13', train: { kcal: 2200 } }, templates: [] },
      days: { '2026-12-13': { w: 85 }, nonsense: { w: 1 } },
      goals: [{ id: 'weight', title: 'Reach 80.5', kind: 'weight', target: 80.5 }],
    });
    expect(snap.config?.settings).toMatchObject({ startWeight: 85, goalWeight: 80.5, startDate: '2026-12-13' });
    expect(Object.keys(snap.days)).toEqual(['2026-12-13']);
    expect(snap.goals).toHaveLength(1);
  });
  it('rejects unrelated files', () => expect(() => parseBackup({ hello: 1 })).toThrow());
});
