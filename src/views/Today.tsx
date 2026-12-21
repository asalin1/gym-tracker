import { Bar, NumInput, Pills, toast } from '../components/ui';
import { addDays, daysBetween, fmtLong, parse, today, WEEKDAYS } from '../lib/dates';
import { calorieAdvice, dayTargets } from '../lib/nutrition';
import { fmtKg } from '../lib/progression';
import { weightTrend, weights } from '../lib/stats';
import { updateConfig, updateDay, useStore } from '../state';
import { FOOTBALL, REST, type DayType } from '../types';

const TYPES: [DayType, string][] = [
  ['train', 'Training'],
  ['rest', 'Rest'],
  ['out', 'Out'],
];

export function slotName(slot: string | undefined, templates: { id: string; name: string }[]): string {
  if (!slot || slot === REST) return 'Rest day';
  if (slot === FOOTBALL) return 'Football';
  return templates.find((t) => t.id === slot)?.name ?? 'Rest day';
}

export function Today(props: { date: string; setDate: (d: string) => void }) {
  const { config, days } = useStore();
  const s = config.settings;
  const D = props.date;
  const d = days[D] ?? {};
  const slot = config.schedule[parse(D).getDay()];
  const plannedTrain = slot && slot !== REST;
  const type: DayType = d.type ?? (d.wo || plannedTrain ? 'train' : 'rest');
  const trend = weightTrend(days, D);
  const bw = trend.avg ?? weights(days).at(-1)?.v ?? s.startWeight;
  const t = dayTargets(s, bw, type);
  const adv = calorieAdvice(days, s, D);
  const cutDay = s.startDate ? daysBetween(s.startDate, D) + 1 : 0;
  const lastW = weights(days).filter((p) => p.date < D).at(-1);
  const isToday = D === today();
  const sessionDone = d.wo?.end;

  return (
    <>
      <div class="row" style={{ marginBottom: '10px' }}>
        <button class="ghost icon" aria-label="Previous day" onClick={() => props.setDate(addDays(D, -1))}>
          ‹
        </button>
        <input type="date" class="grow" style={{ flex: '1' }} value={D} aria-label="Date" onChange={(e) => e.currentTarget.value && props.setDate(e.currentTarget.value)} />
        <button class="ghost icon" aria-label="Next day" onClick={() => props.setDate(addDays(D, 1))}>
          ›
        </button>
        {!isToday && (
          <button class="ghost" onClick={() => props.setDate(today())}>
            Today
          </button>
        )}
      </div>
      <p class="mut">
        {fmtLong(D)}
        {cutDay > 0 ? ` · day ${cutDay} of the cut` : ''}
      </p>

      <section class="card">
        <div class="row between">
          <h2 style={{ margin: 0 }}>{WEEKDAYS[parse(D).getDay()]}: {slotName(slot, config.templates)}</h2>
        </div>
        {d.wo ? (
          <p class="mut" style={{ marginTop: '6px' }}>
            {sessionDone ? 'Session finished. ' : 'Session in progress. '}
            {d.wo.name}
          </p>
        ) : null}
        <button class="big" style={{ marginTop: '10px' }} onClick={() => (location.hash = 'train')}>
          {d.wo ? (sessionDone ? 'View session' : 'Continue session') : plannedTrain && slot !== FOOTBALL ? 'Start session' : 'Log a session'}
        </button>
      </section>

      <section class="card">
        <h2>Morning weigh-in</h2>
        <div class="weigh">
          <NumInput id="w" value={d.w} label="Weight in kg" placeholder={lastW ? fmtKg(lastW.v) : 'kg'} onChange={(v) => updateDay(D, (x) => void (x.w = v))} />
          <span class="mut">kg</span>
        </div>
        <p class="sm" style={{ marginTop: '8px' }}>
          {trend.avg != null ? `7-day average ${trend.avg.toFixed(1)} kg` : 'Weigh in every morning after the toilet, before food.'}
          {trend.rate != null ? `, ${trend.rate >= 0 ? 'down' : 'up'} ${Math.abs(trend.rate).toFixed(2)} kg on last week.` : '.'}
          {d.w != null && lastW ? ` ${d.w - lastW.v >= 0 ? '+' : ''}${(d.w - lastW.v).toFixed(1)} vs last weigh-in (water and carbs move this a lot).` : ''}
        </p>
      </section>

      <section class="card">
        <h2>Today's targets</h2>
        <div class="seg" role="group" aria-label="Day type" style={{ marginBottom: '12px' }}>
          {TYPES.map(([k, l]) => (
            <button aria-pressed={type === k} onClick={() => updateDay(D, (x) => void (x.type = k))}>
              {l}
            </button>
          ))}
        </div>
        <div class="macros">
          <div>
            <b>{t.kcal}</b>
            <span class="sm">kcal</span>
          </div>
          <div>
            <b>{t.p}</b>
            <span class="sm">protein g</span>
          </div>
          <div>
            <b>{t.c}</b>
            <span class="sm">carbs g</span>
          </div>
          <div>
            <b>{t.f}</b>
            <span class="sm">fat g</span>
          </div>
        </div>
        <label class="toggle" style={{ marginTop: '12px' }}>
          <span style={{ color: 'var(--ink)', fontSize: '16px' }}>Hit my protein today</span>
          <input type="checkbox" checked={!!d.proteinHit} onChange={(e) => updateDay(D, (x) => void (x.proteinHit = e.currentTarget.checked))} />
        </label>
        <div class="divider" />
        <p class="sm" style={{ marginBottom: '6px' }}>
          Weekly check · based on your weight trend, lifts and check-ins
        </p>
        <p style={{ fontWeight: 700, marginBottom: '4px' }}>
          {adv.status === 'no-data'
            ? 'Not enough data yet'
            : adv.delta === 0
              ? 'On pace: keep calories where they are'
              : `${adv.delta > 0 ? 'Add' : 'Cut'} ${Math.abs(adv.delta)} kcal a day`}
        </p>
        <p class="sm">{adv.reasons.join(' · ')}</p>
        {adv.delta !== 0 && isToday && (
          <button
            class="ghost"
            onClick={() => {
              updateConfig((c) => void (c.settings.kcalAdjust += adv.delta));
              toast(`Daily average now ${s.baseKcal + s.kcalAdjust + adv.delta} kcal`);
            }}
          >
            Apply {adv.delta > 0 ? '+' : '−'}
            {Math.abs(adv.delta)} kcal
          </button>
        )}
      </section>

      <section class="card stack">
        <h2>Check-in</h2>
        <div>
          <label>Energy (1 = drained, 5 = great)</label>
          <Pills value={d.energy} label="Energy" onChange={(v) => updateDay(D, (x) => void (x.energy = v))} />
        </div>
        <div>
          <label>Hunger (1 = fine, 5 = starving)</label>
          <Pills value={d.hunger} label="Hunger" onChange={(v) => updateDay(D, (x) => void (x.hunger = v))} />
        </div>
        <div>
          <label>Strength in the gym (1 = weak, 5 = strong)</label>
          <Pills value={d.strength} label="Strength" onChange={(v) => updateDay(D, (x) => void (x.strength = v))} />
        </div>
        <div class="grid2">
          <div>
            <label for="sleep">Sleep (hours)</label>
            <NumInput id="sleep" value={d.sleep} onChange={(v) => updateDay(D, (x) => void (x.sleep = v))} />
          </div>
          <div>
            <label for="steps">Steps</label>
            <NumInput id="steps" decimal={false} value={d.steps} onChange={(v) => updateDay(D, (x) => void (x.steps = v))} />
          </div>
        </div>
        <Bar pct={(d.steps ?? 0) / s.steps} />
        <p class="sm">
          {d.steps == null
            ? `Minimum ${s.steps.toLocaleString('en-GB')} steps`
            : d.steps >= s.steps
              ? 'Step minimum done.'
              : `${(s.steps - d.steps).toLocaleString('en-GB')} steps to the minimum`}
        </p>
        <div>
          <label for="note">Note</label>
          <textarea id="note" value={d.note ?? ''} onInput={(e) => updateDay(D, (x) => void (x.note = e.currentTarget.value))} />
        </div>
      </section>
    </>
  );
}
