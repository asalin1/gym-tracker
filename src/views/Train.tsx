import { useEffect, useMemo, useState } from 'preact/hooks';
import { startRest } from '../components/RestTimer';
import { ConfirmButton, NumInput, Sheet, Stepper, toast } from '../components/ui';
import { ExercisePicker, ExerciseSheet } from '../components/Exercise';
import { findExercise, increment, key, restFor } from '../data/exercises';
import { fmtLong, parse } from '../lib/dates';
import { goalLabel, goalProgress, liftGoalFor } from '../lib/goals';
import { fmtKg, loggedSets, nextTarget, prFor, sessions, setsText, type Target } from '../lib/progression';
import { getState, updateDay, useStore } from '../state';
import { FOOTBALL, REST, type Days, type ExerciseLog, type Template, type Workout } from '../types';
import { slotName } from './Today';

function templateKg(templates: Template[], name: string): number | null {
  for (const t of templates) for (const e of t.ex) if (key(e.n) === key(name) && e.kg != null) return e.kg;
  return null;
}

/** New exercise entry with sets prefilled from the next-session target. */
export function makeExercise(days: Days, templates: Template[], date: string, n: string, s: number, r1: number, r2: number): ExerciseLog {
  const ov = getState().config.overrides?.[key(n)];
  const tg = nextTarget(days, { n, r1, r2 }, date, templateKg(templates, n), ov);
  if (tg.kind === 'manual') {
    r1 = tg.reps;
    r2 = tg.r2;
  }
  return { n, r1, r2, sets: Array.from({ length: Math.max(1, s) }, () => ({ kg: tg.kg, r: null })) };
}

function lastWorkout(days: Days, date: string, templateId?: string): { date: string; wo: Workout } | null {
  const ds = Object.keys(days)
    .filter((d) => d < date && days[d].wo?.ex?.some((e) => loggedSets(e.sets).length))
    .sort();
  for (let i = ds.length - 1; i >= 0; i--) {
    const wo = days[ds[i]].wo!;
    if (!templateId || wo.t === templateId) return { date: ds[i], wo };
  }
  return null;
}

function StartPicker({ date }: { date: string }) {
  const { config, days } = useStore();
  const slot = config.schedule[parse(date).getDay()];
  const planned = config.templates.find((t) => t.id === slot);
  const last = lastWorkout(days, date);
  const start = (wo: Workout) =>
    updateDay(date, (d) => {
      d.type = 'train';
      d.wo = { ...wo, start: Date.now() };
    });
  const fromTemplate = (t: Template) =>
    start({ t: t.id, name: t.name, ex: t.ex.map((e) => makeExercise(days, config.templates, date, e.n, e.s, e.r1, e.r2)) });
  const others = config.templates.filter((t) => t !== planned);
  return (
    <>
      <p class="mut">{fmtLong(date)}</p>
      {planned ? (
        <section class="card">
          <p class="sm">Planned for today</p>
          <h2>{planned.name}</h2>
          <p class="mut">{planned.ex.map((e) => e.n).join(' · ')}</p>
          <button class="big" onClick={() => fromTemplate(planned)}>
            Start {planned.name}
          </button>
        </section>
      ) : (
        <section class="card">
          <h2>{slotName(slot, config.templates)}</h2>
          <p class="mut">
            {slot === FOOTBALL
              ? 'Match day. Log it as a session if you want it in your history.'
              : slot === REST || !slot
                ? 'Nothing planned. Rest, or pick any session below.'
                : ''}
          </p>
        </section>
      )}
      {last && (
        <section class="card">
          <p class="sm">Repeat your last session ({fmtLong(last.date)})</p>
          <button
            class="ghost big"
            onClick={() =>
              start({
                t: last.wo.t,
                name: last.wo.name,
                ex: last.wo.ex.map((e) => makeExercise(days, config.templates, date, e.n, Math.max(1, e.sets.length), e.r1, e.r2)),
              })
            }
          >
            {last.wo.name}
          </button>
        </section>
      )}
      <section class="card">
        <h2>Other sessions</h2>
        <div class="stack">
          {others.map((t) => (
            <button class="ghost big" onClick={() => fromTemplate(t)}>
              {t.name}
            </button>
          ))}
          <button class="ghost big" onClick={() => start({ t: '', name: 'Free session', ex: [] })}>
            Empty session
          </button>
        </div>
      </section>
    </>
  );
}

function TargetLine({ tg }: { tg: Target }) {
  if (tg.kind === 'start' && tg.kg == null) return <p class="target sm">First time: {tg.why}.</p>;
  const what = tg.kg ? `${fmtKg(tg.kg)} kg × ${tg.kind === 'add-reps' ? `${tg.reps}+` : `${tg.reps}–${tg.r2}`}` : tg.kind === 'manual' ? `bodyweight × ${tg.reps}–${tg.r2}` : `${tg.reps}+ reps`;
  return (
    <p class={'target' + (tg.kind === 'deload' ? ' deload' : '')}>
      Target: <b>{what}</b> <span class="sm">· {tg.why}</span>
    </p>
  );
}

function ExerciseCard(props: { date: string; i: number; ex: ExerciseLog; count: number; onInfo: () => void; onSwap: () => void }) {
  const { days, config, goals } = useStore();
  const { date, i, ex } = props;
  const tg = useMemo(() => nextTarget(days, ex, date, templateKg(config.templates, ex.n), config.overrides?.[key(ex.n)]), [days, config, ex.n, ex.r1, ex.r2, date]);
  const last = sessions(days, ex.n, date).at(-1);
  const goal = liftGoalFor(goals, ex.n);
  const step = increment(ex.n, tg.kg ?? ex.sets[0]?.kg ?? 0) || 2.5;
  const bodyweight = findExercise(ex.n)?.inc === 0;
  const [menu, setMenu] = useState(false);
  const allTop = ex.sets.length > 0 && ex.sets.every((s) => s.r != null && s.r >= ex.r2);

  const edit = (fn: (e: ExerciseLog) => void) => updateDay(date, (d) => fn(d.wo!.ex[i]));

  const tick = (j: number) => {
    const s = ex.sets[j];
    if (s.done) return edit((e) => void (e.sets[j].done = false));
    const kg = s.kg ?? tg.kg ?? 0;
    const r = s.r ?? tg.reps;
    edit((e) => {
      e.sets[j] = { kg, r, done: true };
    });
    const pr = prFor(getState().days, ex.n, date, { kg, r });
    if (pr) toast(`New PR on ${ex.n}: ${kg ? fmtKg(kg) + ' kg × ' : ''}${r}`);
    if (j < ex.sets.length - 1 || i < props.count - 1) startRest(restFor(ex.n, getState().config.settings.restSec));
  };

  return (
    <section class="ex">
      <div class="row between">
        <button class="ex-name" onClick={props.onInfo}>
          {ex.n}
        </button>
        <span class="sm">
          {ex.r1}–{ex.r2} reps
        </span>
      </div>
      <TargetLine tg={tg} />
      <p class="sm" style={{ margin: 0 }}>
        {last ? `Last (${fmtLong(last.date)}): ${setsText(last.sets)}` : 'No history yet'}
        {goal ? ` · Goal ${goalLabel(goal)} (${Math.round(goalProgress(goal, days, config.settings).pct * 100)}%)` : ''}
      </p>
      {allTop && <p class="hint">Every set at the top of the range. The app will add weight next time.</p>}
      {ex.sets.map((s, j) => {
        const pr = s.done && prFor(days, ex.n, date, s);
        return (
          <div class={'set' + (s.done ? ' done' : '')}>
            <span class="n">
              {j + 1}
              {pr ? <span class="badge" style={{ marginLeft: 0 }}>PR</span> : null}
            </span>
            {bodyweight ? (
              <div class="sm" style={{ textAlign: 'center' }}>
                bodyweight
              </div>
            ) : (
              <Stepper value={s.kg} step={step} label={`set ${j + 1} kg`} placeholder={tg.kg != null ? fmtKg(tg.kg) : 'kg'} onChange={(v) => edit((e) => void (e.sets[j].kg = v))} />
            )}
            <NumInput value={s.r} decimal={false} label={`Set ${j + 1} reps`} placeholder={String(tg.reps)} onChange={(v) => edit((e) => void (e.sets[j].r = v))} />
            <button class="check" aria-pressed={!!s.done} aria-label={s.done ? `Undo set ${j + 1}` : `Done set ${j + 1}`} onClick={() => tick(j)}>
              ✓
            </button>
          </div>
        );
      })}
      <div class="row" style={{ marginTop: '10px' }}>
        <button
          class="ghost"
          onClick={() =>
            edit((e) => {
              const prev = e.sets.at(-1);
              e.sets.push({ kg: prev?.kg ?? tg.kg, r: null });
            })
          }
        >
          + Set
        </button>
        {ex.sets.length > 1 && (
          <button class="ghost" onClick={() => edit((e) => void e.sets.pop())}>
            − Set
          </button>
        )}
        <button class="ghost" style={{ marginLeft: 'auto' }} onClick={() => setMenu(true)}>
          More
        </button>
      </div>
      {menu && (
        <Sheet title={ex.n} onClose={() => setMenu(false)}>
          <div class="stack">
            <button
              class="ghost big"
              onClick={() => {
                setMenu(false);
                props.onSwap();
              }}
            >
              Swap for another exercise
            </button>
            <div class="grid2">
              <div>
                <label>Reps from</label>
                <NumInput value={ex.r1} decimal={false} onChange={(v) => v && edit((e) => void (e.r1 = v))} />
              </div>
              <div>
                <label>Reps to</label>
                <NumInput value={ex.r2} decimal={false} onChange={(v) => v && edit((e) => void (e.r2 = v))} />
              </div>
            </div>
            {i > 0 && (
              <button
                class="ghost big"
                onClick={() => {
                  updateDay(date, (d) => {
                    const a = d.wo!.ex;
                    [a[i - 1], a[i]] = [a[i], a[i - 1]];
                  });
                  setMenu(false);
                }}
              >
                Move up
              </button>
            )}
            <ConfirmButton
              label="Remove from this session"
              confirm="Tap again to remove"
              class="ghost big"
              onConfirm={() => {
                updateDay(date, (d) => void d.wo!.ex.splice(i, 1));
                setMenu(false);
              }}
            />
          </div>
        </Sheet>
      )}
    </section>
  );
}

function Summary({ date, wo }: { date: string; wo: Workout }) {
  const { days, config } = useStore();
  const done = wo.ex.flatMap((e) => loggedSets(e.sets).map((s) => ({ ...s, n: e.n })));
  const volume = done.reduce((t, s) => t + s.kg * s.r, 0);
  const prs = wo.ex.flatMap((e) => loggedSets(e.sets).filter((s) => prFor(days, e.n, date, s)).map((s) => `${e.n} ${setsText([s])}`));
  const mins = wo.start && wo.end ? Math.round((wo.end - wo.start) / 60000) : null;
  const tomorrow = new Date(parse(date));
  tomorrow.setDate(tomorrow.getDate() + 1);
  return (
    <section class="card">
      <h2>Session done</h2>
      <div class="kpis">
        <div class="kpi">
          <span class="sm">Time</span>
          <b>{mins != null ? `${mins} min` : '–'}</b>
        </div>
        <div class="kpi">
          <span class="sm">Sets</span>
          <b>{done.length}</b>
        </div>
        <div class="kpi">
          <span class="sm">Volume</span>
          <b>{Math.round(volume).toLocaleString('en-GB')} kg</b>
        </div>
        <div class="kpi">
          <span class="sm">PRs</span>
          <b class={prs.length ? 'good' : ''}>{prs.length}</b>
        </div>
      </div>
      {prs.length > 0 && <p style={{ marginTop: '10px' }}>New records: {prs.join(', ')}.</p>}
      <div class="divider" />
      <h3>Next time</h3>
      <ul style={{ paddingLeft: '18px', margin: '6px 0 0' }}>
        {wo.ex
          .filter((e) => loggedSets(e.sets).length)
          .map((e) => {
            const tg = nextTarget(days, e, `${date}~`, templateKg(config.templates, e.n), config.overrides?.[key(e.n)]);
            return (
              <li>
                {e.n}: <b>{tg.kg ? `${fmtKg(tg.kg)} kg × ${tg.kind === 'add-reps' ? tg.reps + '+' : `${tg.reps}–${tg.r2}`}` : `${tg.reps}+ reps`}</b>
              </li>
            );
          })}
      </ul>
    </section>
  );
}

export function Train({ date }: { date: string }) {
  const { days, config } = useStore();
  const wo = days[date]?.wo;
  const [info, setInfo] = useState<string | null>(null);
  const [picker, setPicker] = useState<{ swap?: number } | null>(null);
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 30000);
    return () => clearInterval(t);
  }, []);

  if (!wo) return <StartPicker date={date} />;

  const doneSets = wo.ex.reduce((t, e) => t + e.sets.filter((s) => s.done || (s.r != null && s.r > 0)).length, 0);
  const allSets = wo.ex.reduce((t, e) => t + e.sets.length, 0);
  const mins = wo.start ? Math.round(((wo.end ?? Date.now()) - wo.start) / 60000) : null;

  const pick = (n: string) => {
    const def = findExercise(n);
    const r1 = def?.r1 ?? 8;
    const r2 = def?.r2 ?? 12;
    const ex = makeExercise(days, config.templates, date, n, 3, r1, r2);
    updateDay(date, (d) => {
      if (picker?.swap != null) d.wo!.ex[picker.swap] = { ...ex, sets: ex.sets.slice(0, Math.max(1, d.wo!.ex[picker.swap].sets.length)) };
      else d.wo!.ex.push(ex);
    });
    setPicker(null);
  };

  return (
    <>
      <section class="card">
        <div class="row between">
          <div>
            <h2 style={{ margin: 0 }}>{wo.name}</h2>
            <p class="sm" style={{ margin: 0 }}>
              {fmtLong(date)} · {doneSets}/{allSets} sets{mins != null ? ` · ${mins} min` : ''}
            </p>
          </div>
          {wo.end ? (
            <button class="ghost" onClick={() => updateDay(date, (d) => void delete d.wo!.end)}>
              Reopen
            </button>
          ) : (
            <button onClick={() => updateDay(date, (d) => void (d.wo!.end = Date.now()))}>Finish</button>
          )}
        </div>
      </section>
      {wo.end && <Summary date={date} wo={wo} />}
      {wo.ex.map((ex, i) => (
        <ExerciseCard key={ex.n + i} date={date} i={i} ex={ex} count={wo.ex.length} onInfo={() => setInfo(ex.n)} onSwap={() => setPicker({ swap: i })} />
      ))}
      <button class="ghost big" onClick={() => setPicker({})}>
        + Add exercise
      </button>
      <div style={{ marginTop: '24px' }}>
        <ConfirmButton
          label="Delete this session"
          confirm="Tap again to delete the whole session"
          class="ghost big"
          onConfirm={() =>
            updateDay(date, (d) => {
              delete d.wo;
              if (d.type === 'train') delete d.type;
            })
          }
        />
      </div>
      {info && <ExerciseSheet name={info} onClose={() => setInfo(null)} />}
      {picker && (
        <ExercisePicker
          title={picker.swap != null ? `Swap ${wo.ex[picker.swap]?.n}` : 'Add exercise'}
          around={picker.swap != null ? wo.ex[picker.swap]?.n : undefined}
          onPick={pick}
          onClose={() => setPicker(null)}
        />
      )}
    </>
  );
}
