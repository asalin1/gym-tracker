import type { Config, Template } from '../types';

const t = (id: string, name: string, ex: [string, number, number, number, number?][]): Template => ({
  id,
  name,
  ex: ex.map(([n, s, r1, r2, kg]) => ({ n, s, r1, r2, kg: kg ?? null })),
});

export const DEFAULT_TEMPLATES: Template[] = [
  t('legs', 'Legs', [
    ['Hack squat', 3, 8, 12, 30],
    ['DB Romanian deadlift', 3, 8, 10, 10],
    ['Bulgarian split squat', 2, 8, 10, 0],
    ['Leg extension', 2, 12, 15, 63],
    ['Leg curl', 3, 10, 12, 41],
    ['Calf raise', 3, 12, 15, 20],
    ['Adductor machine', 2, 12, 15],
  ]),
  t('push1', 'Push 1 (chest first)', [
    ['Smith incline press', 3, 6, 10, 25],
    ['Shoulder press (machine)', 3, 8, 10, 90],
    ['Cable fly', 3, 12, 15, 25],
    ['Lateral raise', 4, 12, 15, 12.5],
    ['Rear delt fly', 2, 12, 15],
    ['Single-arm pushdown', 3, 10, 12, 10],
    ['Overhead cable extension', 3, 10, 12, 35],
  ]),
  t('pull1', 'Pull 1 (width)', [
    ['Lat pulldown (wide)', 4, 8, 10, 65],
    ['T-bar row', 3, 10, 12, 32.5],
    ['Wide cable row', 2, 10, 12, 80],
    ['Single-arm cable row', 2, 10, 12, 37.5],
    ['Archer / face pull', 3, 12, 15, 30],
    ['Lateral raise', 3, 12, 15, 12.5],
    ['Back extension', 2, 12, 15, 0],
    ['DB curl (standing)', 3, 10, 12, 12.5],
    ['Hammer curl', 2, 10, 12, 10],
  ]),
  t('legs2', 'Legs 2', [
    ['Smith squat', 3, 6, 8],
    ['Seated leg curl', 3, 10, 12],
    ['Walking lunge', 2, 10, 12],
    ['Leg extension', 2, 12, 15, 63],
    ['Abductor machine', 2, 12, 15],
    ['Calf raise', 3, 12, 15, 20],
  ]),
  t('push2', 'Push 2 (shoulders first)', [
    ['Shoulder press (machine)', 3, 6, 8, 90],
    ['Smith incline press', 2, 10, 12, 20],
    ['Cable fly', 2, 12, 15, 20],
    ['Lateral raise', 5, 12, 15, 12.5],
    ['Rear delt fly', 2, 12, 15],
    ['Single-arm pushdown', 3, 10, 12, 10],
    ['Overhead cable extension', 3, 10, 12, 35],
  ]),
  t('pull2', 'Pull 2 (thickness)', [
    ['T-bar row', 4, 6, 8, 35],
    ['Lat pulldown (wide)', 3, 10, 12, 60],
    ['Wide cable row', 2, 10, 12, 80],
    ['Single-arm cable row', 2, 10, 12, 37.5],
    ['Archer / face pull', 3, 12, 15, 30],
    ['Lateral raise', 3, 12, 15, 12.5],
    ['Back extension', 2, 12, 15, 0],
    ['DB curl (standing)', 3, 10, 12, 12.5],
    ['Hammer curl', 2, 10, 12, 10],
  ]),
  t('home', 'Outdoor (pull-ups + core)', [
    ['Pull-up', 4, 3, 5, 0],
    ['Hanging knee raise', 3, 10, 15, 0],
    ['Reverse crunch', 3, 12, 15, 0],
    ['Crunch', 3, 15, 20, 0],
    ['Plank (seconds)', 2, 45, 60, 0],
  ]),
];

export const DEFAULT_CONFIG: Config = {
  settings: {
    // Body stats are set in the app (More → Settings) or come from a backup import,
    // so no personal data lives in the repository.
    startWeight: 0,
    startDate: '',
    goalWeight: 0,
    rate: 0.45,
    steps: 7000,
    baseKcal: 2100,
    kcalAdjust: 0,
    restSec: 120,
  },
  templates: DEFAULT_TEMPLATES,
  // Sun, Mon, Tue, Wed, Thu, Fri, Sat
  schedule: ['home', 'legs', 'push1', 'pull1', 'legs2', 'push2', 'pull2'],
};
