export type DayType = 'train' | 'rest' | 'out';

export interface SetLog {
  kg: number | null;
  r: number | null;
  done?: boolean;
}

export interface ExerciseLog {
  /** Exercise name; matches an entry in the exercise library or a custom name. */
  n: string;
  r1: number;
  r2: number;
  sets: SetLog[];
}

export interface Workout {
  /** Template id the session was started from ('' for a free session). */
  t: string;
  name: string;
  start?: number;
  end?: number;
  ex: ExerciseLog[];
}

export interface Day {
  w?: number | null;
  steps?: number | null;
  sleep?: number | null;
  energy?: number | null;
  hunger?: number | null;
  strength?: number | null;
  proteinHit?: boolean;
  note?: string;
  type?: DayType;
  wo?: Workout;
  /** Legacy fields from the first tracker; kept so imports round-trip. */
  kcal?: number | null;
  p?: number | null;
  c?: number | null;
  f?: number | null;
  water?: number | null;
}

export interface TemplateExercise {
  n: string;
  s: number;
  r1: number;
  r2: number;
  kg?: number | null;
}

export interface Template {
  id: string;
  name: string;
  ex: TemplateExercise[];
}

/** What is planned for a weekday: a template id, or one of the special slots. */
export type ScheduleSlot = string;
export const REST = 'rest';
export const FOOTBALL = 'football';

export interface Settings {
  startWeight: number;
  startDate: string;
  goalWeight: number;
  /** Target loss in kg per week. */
  rate: number;
  steps: number;
  /** Planned weekly-average calories before adjustments. */
  baseKcal: number;
  /** Adjustment the user accepted from the adaptive check (kcal per day). */
  kcalAdjust: number;
  restSec: number;
}

export interface Config {
  settings: Settings;
  templates: Template[];
  /** Index 0 = Sunday … 6 = Saturday, like Date.getDay(). */
  schedule: ScheduleSlot[];
  /** Manual next-session targets keyed by lower-case exercise name. */
  overrides?: Record<string, TargetOverride>;
}

/** A coach-set target that replaces the computed one for the next session after `set`. */
export interface TargetOverride {
  kg: number | null;
  r1: number;
  r2: number;
  why?: string;
  /** Date the override was set (YYYY-MM-DD); it expires once a session is logged after it. */
  set: string;
}

export type GoalKind = 'weight' | 'lift' | 'manual';

export interface Goal {
  id: string;
  title: string;
  kind: GoalKind;
  ex?: string;
  kg?: number | null;
  reps?: number | null;
  target?: number | null;
  current?: number | null;
  unit?: string;
  by?: string;
  done?: boolean;
  created?: number;
}

export type Days = Record<string, Day>;
