export type Muscle =
  | 'chest'
  | 'shoulders'
  | 'rear delts'
  | 'back'
  | 'biceps'
  | 'triceps'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'adductors'
  | 'calves'
  | 'abs';

export type Equipment = 'machine' | 'cable' | 'dumbbell' | 'smith' | 'barbell' | 'bodyweight';

export interface ExerciseDef {
  name: string;
  muscle: Muscle;
  equipment: Equipment;
  compound: boolean;
  /** Smallest sensible weight jump in kg (0 = progress by reps). */
  inc: number;
  r1: number;
  r2: number;
  /** Short coaching cue. */
  cue?: string;
}

const d = (
  name: string,
  muscle: Muscle,
  equipment: Equipment,
  compound: boolean,
  inc: number,
  r1: number,
  r2: number,
  cue?: string,
): ExerciseDef => ({ name, muscle, equipment, compound, inc, r1, r2, cue });

/** Library of exercises. Names are the keys used in logs, so never rename an entry. */
export const EXERCISES: ExerciseDef[] = [
  // Chest
  d('Smith incline press', 'chest', 'smith', true, 2.5, 6, 10, 'kg per side. Bench at 30°, touch upper chest.'),
  d('Chest press (machine)', 'chest', 'machine', true, 5, 8, 12),
  d('Incline DB press', 'chest', 'dumbbell', true, 2.5, 8, 12),
  d('Flat DB press', 'chest', 'dumbbell', true, 2.5, 8, 12),
  d('Cable fly', 'chest', 'cable', false, 2.5, 12, 15, 'Slight bend in the elbows, squeeze at the middle.'),
  d('Low-to-high cable fly', 'chest', 'cable', false, 2.5, 12, 15, 'Upper chest focus.'),
  d('Pec deck', 'chest', 'machine', false, 5, 12, 15),
  d('Dips', 'chest', 'bodyweight', true, 0, 6, 12, 'Lean forward for chest, upright for triceps.'),
  d('Push-up', 'chest', 'bodyweight', true, 0, 10, 20),
  // Shoulders
  d('Shoulder press (machine)', 'shoulders', 'machine', true, 5, 6, 10),
  d('DB shoulder press', 'shoulders', 'dumbbell', true, 2.5, 8, 12),
  d('Lateral raise', 'shoulders', 'dumbbell', false, 2.5, 12, 15, 'Lead with the elbows, stop at shoulder height.'),
  d('Cable lateral raise', 'shoulders', 'cable', false, 1.25, 12, 15),
  d('Upright row (cable)', 'shoulders', 'cable', false, 2.5, 10, 12),
  d('Rear delt fly', 'rear delts', 'dumbbell', false, 1, 12, 15),
  d('Reverse pec deck', 'rear delts', 'machine', false, 5, 12, 15),
  d('Archer / face pull', 'rear delts', 'cable', false, 2.5, 12, 15),
  // Back
  d('Lat pulldown (wide)', 'back', 'cable', true, 5, 8, 10, 'Pull elbows to your hips, chest up.'),
  d('Close-grip lat pulldown', 'back', 'cable', true, 5, 8, 12),
  d('Pull-up', 'back', 'bodyweight', true, 0, 3, 10, 'Full hang at the bottom, chin over the bar.'),
  d('Chin-up', 'back', 'bodyweight', true, 0, 3, 10),
  d('T-bar row', 'back', 'machine', true, 2.5, 6, 12),
  d('Wide cable row', 'back', 'cable', true, 5, 10, 12),
  d('Seated cable row (close)', 'back', 'cable', true, 5, 8, 12),
  d('Single-arm cable row', 'back', 'cable', false, 2.5, 10, 12),
  d('Chest-supported DB row', 'back', 'dumbbell', true, 2.5, 8, 12),
  d('Single-arm DB row', 'back', 'dumbbell', true, 2.5, 8, 12),
  d('Machine row', 'back', 'machine', true, 5, 8, 12),
  d('Straight-arm pulldown', 'back', 'cable', false, 2.5, 12, 15),
  d('Back extension', 'back', 'bodyweight', false, 0, 12, 15),
  d('DB shrug', 'back', 'dumbbell', false, 2.5, 10, 15),
  // Biceps
  d('DB curl (standing)', 'biceps', 'dumbbell', false, 2.5, 10, 12),
  d('Hammer curl', 'biceps', 'dumbbell', false, 2.5, 10, 12),
  d('Incline DB curl', 'biceps', 'dumbbell', false, 1, 10, 12),
  d('Cable curl', 'biceps', 'cable', false, 2.5, 10, 15),
  d('Bayesian cable curl', 'biceps', 'cable', false, 1.25, 10, 15),
  d('Preacher curl (machine)', 'biceps', 'machine', false, 2.5, 8, 12),
  // Triceps
  d('Single-arm pushdown', 'triceps', 'cable', false, 2.5, 10, 12),
  d('Rope pushdown', 'triceps', 'cable', false, 2.5, 10, 15),
  d('Overhead cable extension', 'triceps', 'cable', false, 2.5, 10, 12),
  d('Skull crusher (EZ bar)', 'triceps', 'barbell', false, 2.5, 8, 12),
  d('Close-grip Smith press', 'triceps', 'smith', true, 2.5, 6, 10),
  // Quads
  d('Hack squat', 'quads', 'machine', true, 5, 8, 12, 'Feet mid-platform, control the way down.'),
  d('Leg press', 'quads', 'machine', true, 10, 8, 12),
  d('Smith squat', 'quads', 'smith', true, 5, 6, 8),
  d('Goblet squat', 'quads', 'dumbbell', true, 2.5, 8, 12),
  d('Bulgarian split squat', 'quads', 'dumbbell', true, 2.5, 8, 10, 'Lean forward a bit for glutes, upright for quads.'),
  d('Walking lunge', 'quads', 'dumbbell', true, 2.5, 10, 12),
  d('Step-up', 'quads', 'dumbbell', true, 2.5, 8, 12),
  d('Leg extension', 'quads', 'machine', false, 5, 12, 15),
  // Hamstrings and glutes
  d('DB Romanian deadlift', 'hamstrings', 'dumbbell', true, 2.5, 8, 10, 'Push hips back, soft knees, feel the hamstrings stretch.'),
  d('Leg curl', 'hamstrings', 'machine', false, 5, 10, 12),
  d('Seated leg curl', 'hamstrings', 'machine', false, 5, 10, 12),
  d('Hip thrust (Smith)', 'glutes', 'smith', true, 5, 8, 12),
  d('Cable glute kickback', 'glutes', 'cable', false, 2.5, 12, 15),
  d('Abductor machine', 'glutes', 'machine', false, 5, 12, 15),
  d('Adductor machine', 'adductors', 'machine', false, 5, 12, 15),
  // Calves
  d('Calf raise', 'calves', 'machine', false, 5, 12, 15, 'Full stretch at the bottom, pause at the top.'),
  d('Seated calf raise', 'calves', 'machine', false, 5, 12, 20),
  d('Leg press calf raise', 'calves', 'machine', false, 10, 12, 20),
  // Abs
  d('Hanging knee raise', 'abs', 'bodyweight', false, 0, 10, 15),
  d('Hanging leg raise', 'abs', 'bodyweight', false, 0, 8, 15),
  d('Reverse crunch', 'abs', 'bodyweight', false, 0, 12, 15),
  d('Crunch', 'abs', 'bodyweight', false, 0, 15, 20),
  d('Cable crunch', 'abs', 'cable', false, 5, 10, 15),
  d('Ab wheel', 'abs', 'bodyweight', false, 0, 8, 12),
  d('Plank (seconds)', 'abs', 'bodyweight', false, 0, 45, 60),
];

const byKey = new Map(EXERCISES.map((e) => [key(e.name), e]));

export function key(name: string | undefined | null): string {
  return String(name ?? '').trim().toLowerCase();
}

export function findExercise(name: string): ExerciseDef | undefined {
  return byKey.get(key(name));
}

/** Other library exercises for the same muscle, compounds first when the source is a compound. */
export function alternatives(name: string): ExerciseDef[] {
  const src = findExercise(name);
  if (!src) return [];
  return EXERCISES.filter((e) => e.muscle === src.muscle && key(e.name) !== key(name)).sort(
    (a, b) => Number(b.compound === src.compound) - Number(a.compound === src.compound),
  );
}

/** Weight step for an exercise: library value, else a sensible guess from the load. */
export function increment(name: string, kg: number): number {
  const def = findExercise(name);
  if (def) return def.inc === 0 ? 0 : kg > 0 && kg < 10 && def.equipment === 'dumbbell' ? 1 : def.inc;
  if (kg <= 0) return 0;
  return kg < 10 ? 1 : 2.5;
}

/** Rest between sets in seconds: longer for heavy compounds. */
export function restFor(name: string, fallback: number): number {
  const def = findExercise(name);
  if (!def) return fallback;
  return def.compound ? Math.max(fallback, 150) : Math.min(fallback, 90);
}

export const MUSCLES: Muscle[] = [
  'chest',
  'shoulders',
  'rear delts',
  'back',
  'biceps',
  'triceps',
  'quads',
  'hamstrings',
  'glutes',
  'adductors',
  'calves',
  'abs',
];
