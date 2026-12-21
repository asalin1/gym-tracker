import { addDays, fmtShort, WEEKDAYS, parse } from './dates';
import { goalLabel, goalProgress } from './goals';
import { calorieAdvice } from './nutrition';
import { fmtKg, loggedSets, nextTarget, prFor, setsText } from './progression';
import { checkin, mean, weightTrend } from './stats';
import { REST, type Config, type Days, type Goal } from '../types';

export interface Review {
  from: string;
  to: string;
  headline: string;
  sections: { title: string; lines: string[] }[];
  actions: string[];
  /** Plain-text version for pasting into a chat with a coach. */
  text: string;
}

const f1 = (n: number | null) => (n == null ? '–' : n.toFixed(1));

export function weeklyReview(days: Days, cfg: Config, goals: Goal[], end: string): Review {
  const s = cfg.settings;
  const from = addDays(end, -6);
  const range = Array.from({ length: 7 }, (_, i) => addDays(from, i));
  const actions: string[] = [];

  // Weight
  const w = weightTrend(days, end);
  const weighIns = range.filter((d) => typeof days[d]?.w === 'number').length;
  const weightLines = [
    `7-day average ${f1(w.avg)} kg${w.prevAvg != null ? ` (week before ${f1(w.prevAvg)})` : ''}.`,
    w.rate != null ? `${w.rate >= 0 ? 'Losing' : 'Gaining'} ${Math.abs(w.rate).toFixed(2)} kg a week, target ${s.rate}.` : 'Not enough weigh-ins yet to measure the rate.',
    `${weighIns} of 7 mornings weighed.`,
  ];
  if (weighIns < 5) actions.push('Weigh in at least 5 mornings this week, right after the toilet, before eating.');

  // Training
  const trained = range.filter((d) => days[d]?.wo?.ex?.some((e) => loggedSets(e.sets).length));
  const planned = range.filter((d) => {
    const slot = cfg.schedule[parse(d).getDay()];
    return slot && slot !== REST;
  });
  const prs: string[] = [];
  for (const d of trained) {
    for (const e of days[d].wo!.ex) {
      const best = loggedSets(e.sets).find((x) => prFor(days, e.n, d, x));
      if (best) prs.push(`${e.n} ${setsText([best])} (${fmtShort(d)})`);
    }
  }
  const names = new Set<string>();
  for (const d of Object.values(days)) for (const e of d.wo?.ex ?? []) names.add(e.n);
  const stalled = [...names].filter((n) => {
    const any = Object.values(days).flatMap((d) => d.wo?.ex ?? []).find((e) => e.n === n);
    return any && nextTarget(days, any, addDays(end, 1)).kind === 'deload';
  });
  const missed = planned.filter((d) => !trained.includes(d) && !days[d]?.wo && days[d]?.type !== 'out' && days[d]?.type !== 'rest');
  const trainLines = [
    `${trained.length} sessions logged, ${planned.length} planned.`,
    prs.length ? `Personal records: ${prs.slice(0, 6).join('; ')}${prs.length > 6 ? ` and ${prs.length - 6} more` : ''}.` : 'No personal records this week.',
  ];
  if (stalled.length) {
    trainLines.push(`Stalled: ${stalled.join(', ')}.`);
    actions.push(`Deload or swap ${stalled[0]}: the app has set a lighter target for it.`);
  }
  if (missed.length >= 2) {
    actions.push(`You missed ${missed.map((d) => WEEKDAYS[parse(d).getDay()]).join(', ')}. Move a session rather than skip it.`);
  }

  // Recovery and activity
  const sleep = checkin(days, end, 'sleep');
  const energy = checkin(days, end, 'energy');
  const hunger = checkin(days, end, 'hunger');
  const steps = mean(range.map((d) => days[d]?.steps).filter((x): x is number => typeof x === 'number'));
  const protein = range.filter((d) => days[d]?.proteinHit).length;
  const recLines = [
    `Sleep ${f1(sleep)} h, energy ${f1(energy)}/5, hunger ${f1(hunger)}/5.`,
    `Steps ${steps == null ? '–' : Math.round(steps).toLocaleString('en-GB')} a day (minimum ${s.steps.toLocaleString('en-GB')}).`,
    `Protein target hit on ${protein} of 7 days.`,
  ];
  if (steps != null && steps < s.steps) actions.push(`Steps averaged under ${s.steps}. Add a 20-minute walk after your biggest meal.`);
  if (protein < 5) actions.push('Protein was hit on fewer than 5 days. Add a shake or a high-protein snack every day.');
  if (sleep != null && sleep < 7) actions.push('Sleep under 7 hours hurts recovery on a cut. Aim for 7.5+.');

  // Calories
  const adv = calorieAdvice(days, s, end);
  const calLines = [...adv.reasons];
  if (adv.delta) {
    calLines.push(`Suggestion: ${adv.delta > 0 ? 'add' : 'cut'} ${Math.abs(adv.delta)} kcal a day.`);
    actions.unshift(`${adv.delta > 0 ? 'Add' : 'Cut'} ${Math.abs(adv.delta)} kcal a day (apply it on the Today screen).`);
  }

  // Goals
  const goalLines = goals
    .filter((g) => !g.done)
    .map((g) => `${g.title}: ${Math.round(goalProgress(g, days, s).pct * 100)}% (${goalLabel(g)}${g.by ? `, by ${fmtShort(g.by)}` : ''})`);

  const headline =
    adv.status === 'too-fast'
      ? 'Losing too fast. Protect your muscle.'
      : adv.status === 'too-slow'
        ? 'Weight has stalled. Time for a small cut.'
        : adv.status === 'gaining'
          ? 'Weight went up this week.'
          : adv.status === 'on-pace'
            ? prs.length
              ? `On pace, and ${prs.length} new PR${prs.length > 1 ? 's' : ''}.`
              : 'On pace. Keep going.'
            : 'Keep logging. The review gets smarter with more data.';

  if (!actions.length) actions.push('Nothing to change. Repeat this week and push for one more rep on every lift.');

  const sections = [
    { title: 'Weight', lines: weightLines },
    { title: 'Training', lines: trainLines },
    { title: 'Recovery and activity', lines: recLines },
    { title: 'Calories', lines: calLines },
    ...(goalLines.length ? [{ title: 'Goals', lines: goalLines }] : []),
  ];

  const sessionsText = trained
    .map((d) => `${fmtShort(d)} ${days[d].wo!.name}: ${days[d].wo!.ex.filter((e) => loggedSets(e.sets).length).map((e) => `${e.n} ${setsText(e.sets)}`).join('; ')}`)
    .join('\n');
  const weightsText = range.map((d) => `${fmtShort(d)} ${days[d]?.w != null ? fmtKg(days[d].w) : '–'}`).join(', ');
  const text = [
    `Weekly review ${fmtShort(from)}–${fmtShort(end)}: ${headline}`,
    ...sections.map((x) => `\n${x.title}\n- ${x.lines.join('\n- ')}`),
    `\nWeigh-ins: ${weightsText}`,
    sessionsText ? `\nSessions\n${sessionsText}` : '',
    `\nNext week\n- ${actions.slice(0, 4).join('\n- ')}`,
  ].join('\n');

  return { from, to: end, headline, sections, actions: actions.slice(0, 4), text };
}
