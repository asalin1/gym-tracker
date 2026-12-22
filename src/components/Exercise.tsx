import { useState } from 'preact/hooks';
import { Chart } from './Chart';
import { Bar, NumInput, Sheet } from './ui';
import { alternatives, EXERCISES, findExercise, key, MUSCLES, type Muscle } from '../data/exercises';
import { fmtShort } from '../lib/dates';
import { goalIdFor, goalLabel, goalProgress } from '../lib/goals';
import { bestE1rm, fmtKg, sessions, setsText } from '../lib/progression';
import { saveGoal, updateConfig, useStore } from '../state';
import { today } from '../lib/dates';

export function ExerciseStats({ name }: { name: string }) {
  const { days } = useStore();
  const hist = sessions(days, name);
  const all = hist.flatMap((h) => h.sets);
  const best = bestE1rm(all);
  const bodyweight = all.length > 0 && all.every((s) => s.kg <= 0);
  const series = hist.map((h) => ({ date: h.date, v: bodyweight ? Math.max(...h.sets.map((s) => s.r)) : Math.round(bestE1rm(h.sets) * 10) / 10 }));
  return (
    <>
      <div class="kpis">
        <div class="kpi">
          <span class="sm">Sessions</span>
          <b>{hist.length}</b>
        </div>
        <div class="kpi">
          <span class="sm">Heaviest</span>
          <b>{all.length && !bodyweight ? `${fmtKg(Math.max(...all.map((s) => s.kg)))} kg` : '–'}</b>
        </div>
        <div class="kpi">
          <span class="sm">{bodyweight ? 'Most reps' : 'Best est. max'}</span>
          <b>{bodyweight ? Math.max(0, ...all.map((s) => s.r)) : best ? `${Math.round(best)} kg` : '–'}</b>
        </div>
      </div>
      <Chart
        series={[{ points: series, kind: 'line', color: 'var(--fill)', label: bodyweight ? 'Best reps per session' : 'Estimated max per session' }, { points: series, kind: 'dots', color: 'var(--fill)', label: '' }]}
        height={170}
        unit={bodyweight ? ' reps' : ' kg'}
        empty="Log two sessions to see a trend."
      />
      <p class="sm">{bodyweight ? 'Best reps per session.' : 'Estimated one-rep max from your best set each session. Rising or flat on a cut means you are keeping muscle.'}</p>
      {hist.length > 0 && (
        <div class="scroll">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Sets (kg × reps)</th>
                <th>Est. max</th>
              </tr>
            </thead>
            <tbody>
              {hist
                .slice()
                .reverse()
                .map((h, i, a) => {
                  const m = bestE1rm(h.sets);
                  const prev = a[i + 1] ? bestE1rm(a[i + 1].sets) : 0;
                  const d = m && prev ? m - prev : 0;
                  return (
                    <tr>
                      <td>{fmtShort(h.date)}</td>
                      <td>{setsText(h.sets)}</td>
                      <td>
                        {m ? Math.round(m) : '–'}
                        {Math.abs(d) >= 0.5 ? <span class={d > 0 ? 'up' : 'down'}> {d > 0 ? '+' : '−'}{Math.round(Math.abs(d))}</span> : null}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export function GoalEditor({ name }: { name: string }) {
  const { goals, days, config } = useStore();
  const g = goals.find((x) => x.kind === 'lift' && key(x.ex) === key(name));
  const [kg, setKg] = useState<number | null>(g?.kg ?? null);
  const [reps, setReps] = useState<number | null>(g?.reps ?? null);
  const [by, setBy] = useState(g?.by ?? '');
  const q = g ? goalProgress(g, days, config.settings) : null;
  return (
    <div>
      {g && q ? (
        <>
          <p style={{ margin: 0 }}>
            <b>{goalLabel(g)}</b>
            {g.by ? <span class="sm"> by {fmtShort(g.by)}</span> : null}
            {g.done ? <span class="sm"> (done)</span> : null}
          </p>
          <Bar pct={q.pct} thick />
          <p class="sm">
            {q.text} · {Math.round(q.pct * 100)}%
          </p>
        </>
      ) : (
        <p class="sm">No goal yet. Set the weight and reps you want to hit.</p>
      )}
      <div class="grid4" style={{ alignItems: 'end' }}>
        <div>
          <label>Goal kg</label>
          <NumInput value={kg} onChange={setKg} placeholder="0 = BW" />
        </div>
        <div>
          <label>Reps</label>
          <NumInput value={reps} decimal={false} onChange={setReps} />
        </div>
        <div>
          <label>By</label>
          <input type="date" value={by} onChange={(e) => setBy(e.currentTarget.value)} />
        </div>
        <button
          disabled={kg == null || !reps}
          onClick={() =>
            saveGoal({
              id: g?.id ?? goalIdFor(name),
              title: `${name} ${kg ? fmtKg(kg) + ' kg × ' + reps : reps + ' reps'}`,
              kind: 'lift',
              ex: name,
              kg,
              reps,
              by,
              done: false,
              created: g?.created ?? Date.now(),
            })
          }
        >
          {g ? 'Update' : 'Set goal'}
        </button>
      </div>
    </div>
  );
}

/** Manually set the target for the next session of an exercise (e.g. from a coach). */
export function TargetEditor({ name }: { name: string }) {
  const { config } = useStore();
  const k = key(name);
  const ov = config.overrides?.[k];
  const def = findExercise(name);
  const [kg, setKg] = useState<number | null>(ov?.kg ?? null);
  const [r1, setR1] = useState<number | null>(ov?.r1 ?? def?.r1 ?? 8);
  const [r2, setR2] = useState<number | null>(ov?.r2 ?? def?.r2 ?? 12);
  return (
    <div>
      <p class="sm">
        {ov
          ? `Next session is set to ${ov.kg ? fmtKg(ov.kg) + ' kg' : 'bodyweight'} × ${ov.r1}–${ov.r2}. It applies once, then the app goes back to its own targets.`
          : 'The app picks the next target from your history. Override it here for one session.'}
      </p>
      <div class="grid4" style={{ alignItems: 'end' }}>
        <div>
          <label>kg</label>
          <NumInput value={kg} onChange={setKg} />
        </div>
        <div>
          <label>Reps from</label>
          <NumInput value={r1} decimal={false} onChange={setR1} />
        </div>
        <div>
          <label>Reps to</label>
          <NumInput value={r2} decimal={false} onChange={setR2} />
        </div>
        <button
          disabled={!r1 || !r2}
          onClick={() =>
            updateConfig((c) => {
              c.overrides = { ...(c.overrides ?? {}), [k]: { kg, r1: r1!, r2: Math.max(r1!, r2!), set: today(), why: 'set manually' } };
            })
          }
        >
          Set
        </button>
      </div>
      {ov && (
        <button
          class="link"
          onClick={() =>
            updateConfig((c) => {
              delete c.overrides?.[k];
            })
          }
        >
          Clear override
        </button>
      )}
    </div>
  );
}

export function ExerciseSheet({ name, onClose }: { name: string; onClose: () => void }) {
  const def = findExercise(name);
  return (
    <Sheet title={name} onClose={onClose}>
      <div class="stack">
        {def && (
          <p class="mut">
            {def.muscle} · {def.equipment}
            {def.cue ? ` · ${def.cue}` : ''}
          </p>
        )}
        <ExerciseStats name={name} />
        <div class="divider" />
        <h3>Goal</h3>
        <GoalEditor name={name} />
        <div class="divider" />
        <h3>Next session target</h3>
        <TargetEditor name={name} />
        {def && (
          <>
            <div class="divider" />
            <h3>Alternatives</h3>
            <p class="sm">{alternatives(name).slice(0, 8).map((a) => a.name).join(' · ')}</p>
          </>
        )}
      </div>
    </Sheet>
  );
}

export function ExercisePicker(props: { title: string; around?: string; onPick: (n: string) => void; onClose: () => void }) {
  const { days } = useStore();
  const [q, setQ] = useState('');
  const src = props.around ? findExercise(props.around) : undefined;
  const [muscle, setMuscle] = useState<Muscle | ''>(src?.muscle ?? '');
  const used = new Set<string>();
  for (const d of Object.values(days)) for (const e of d.wo?.ex ?? []) used.add(key(e.n));
  const custom = [...new Set(Object.values(days).flatMap((d) => d.wo?.ex ?? []).map((e) => e.n))].filter((n) => !findExercise(n));
  const pool = [...EXERCISES.map((e) => ({ name: e.name, muscle: e.muscle as string, eq: e.equipment })), ...custom.map((n) => ({ name: n, muscle: 'custom', eq: '' }))];
  const qq = q.trim().toLowerCase();
  const list = pool
    .filter((e) => (!muscle || e.muscle === muscle) && (!qq || e.name.toLowerCase().includes(qq)) && key(e.name) !== key(props.around))
    .sort((a, b) => Number(used.has(key(b.name))) - Number(used.has(key(a.name))) || a.name.localeCompare(b.name));
  const exact = pool.some((e) => key(e.name) === qq);
  return (
    <Sheet title={props.title} onClose={props.onClose}>
      <input autoFocus placeholder="Search or type a new exercise" value={q} onInput={(e) => setQ(e.currentTarget.value)} aria-label="Search exercises" />
      <select style={{ marginTop: '8px' }} value={muscle} onChange={(e) => setMuscle(e.currentTarget.value as Muscle | '')} aria-label="Muscle">
        <option value="">All muscles</option>
        {MUSCLES.map((m) => (
          <option value={m}>{m}</option>
        ))}
      </select>
      <div class="list" style={{ marginTop: '8px' }}>
        {qq && !exact && (
          <button class="item" onClick={() => props.onPick(q.trim())}>
            Add “{q.trim()}” as a new exercise <span class="sm">custom</span>
          </button>
        )}
        {list.map((e) => (
          <button class="item" onClick={() => props.onPick(e.name)}>
            <span>{e.name}</span>
            <span class="sm">
              {e.muscle}
              {used.has(key(e.name)) ? ' · done before' : ''}
            </span>
          </button>
        ))}
      </div>
    </Sheet>
  );
}
