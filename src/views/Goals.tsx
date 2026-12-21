import { useState } from 'preact/hooks';
import { ExercisePicker, GoalEditor } from '../components/Exercise';
import { Bar, ConfirmButton, NumInput } from '../components/ui';
import { fmtShort } from '../lib/dates';
import { goalLabel, goalProgress } from '../lib/goals';
import { removeGoal, saveGoal, useStore } from '../state';
import type { Goal } from '../types';

export function Goals() {
  const { goals, days, config } = useStore();
  const [adding, setAdding] = useState<'' | 'weight' | 'manual'>('');
  const [pickLift, setPickLift] = useState(false);
  const [liftFor, setLiftFor] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState<number | null>(null);
  const [unit, setUnit] = useState('');
  const [by, setBy] = useState('');
  const sorted = goals
    .slice()
    .sort((a, b) => Number(!!a.done) - Number(!!b.done) || (a.by || '9').localeCompare(b.by || '9') || (a.created ?? 0) - (b.created ?? 0));

  const add = () => {
    if (!target) return;
    const g: Goal = {
      id: 'g' + Date.now().toString(36),
      title: title.trim() || (adding === 'weight' ? `Reach ${target} kg` : 'Goal'),
      kind: adding as Goal['kind'],
      target,
      unit,
      by,
      current: adding === 'manual' ? 0 : null,
      done: false,
      created: Date.now(),
    };
    saveGoal(g);
    setAdding('');
    setTitle('');
    setTarget(null);
    setUnit('');
    setBy('');
  };

  return (
    <>
      <section class="card">
        <h2>Goals</h2>
        {!sorted.length && <p class="mut">No goals yet. Add one below.</p>}
        {sorted.map((g) => {
          const q = goalProgress(g, days, config.settings);
          return (
            <div style={{ padding: '12px 0', borderTop: '1px solid var(--line)', opacity: g.done ? 0.6 : 1 }}>
              <div class="row between">
                <b>{g.title}</b>
                <span class="sm">{g.by ? `by ${fmtShort(g.by)}` : ''}</span>
              </div>
              <Bar pct={q.pct} thick />
              <p class="sm" style={{ margin: '4px 0' }}>
                {q.text} · {Math.round(q.pct * 100)}%{g.kind === 'lift' ? ` · goal ${goalLabel(g)}` : ''}
              </p>
              <div class="row">
                {g.kind === 'manual' && (
                  <div style={{ width: '110px' }}>
                    <NumInput value={g.current} label={`Current value for ${g.title}`} onChange={(v) => saveGoal({ ...g, current: v })} />
                  </div>
                )}
                {g.kind === 'lift' && g.ex && (
                  <button class="ghost" onClick={() => setLiftFor(g.ex!)}>
                    Edit
                  </button>
                )}
                <button class="ghost" onClick={() => saveGoal({ ...g, done: !g.done })}>
                  {g.done ? 'Reopen' : 'Mark done'}
                </button>
                <ConfirmButton label="Delete" confirm="Tap again" onConfirm={() => removeGoal(g.id)} />
              </div>
            </div>
          );
        })}
      </section>

      <section class="card stack">
        <h2>Add a goal</h2>
        <div class="grid2">
          <button class="ghost" onClick={() => setPickLift(true)}>
            Exercise (kg × reps)
          </button>
          <button class="ghost" onClick={() => setAdding('weight')}>
            Body weight
          </button>
          <button class="ghost" onClick={() => setAdding('manual')}>
            Something else
          </button>
        </div>
        {liftFor && (
          <div class="stack">
            <h3>{liftFor}</h3>
            <GoalEditor key={liftFor} name={liftFor} />
            <button class="ghost" onClick={() => setLiftFor(null)}>
              Done
            </button>
          </div>
        )}
        {adding && (
          <div class="stack">
            <div>
              <label>Goal name</label>
              <input value={title} placeholder={adding === 'weight' ? 'Reach 80 kg' : 'Waist 80 cm'} onInput={(e) => setTitle(e.currentTarget.value)} />
            </div>
            <div class="grid2">
              <div>
                <label>{adding === 'weight' ? 'Target weight kg' : 'Target number'}</label>
                <NumInput value={target} onChange={setTarget} />
              </div>
              {adding === 'manual' ? (
                <div>
                  <label>Unit</label>
                  <input value={unit} placeholder="cm, days…" onInput={(e) => setUnit(e.currentTarget.value)} />
                </div>
              ) : (
                <div />
              )}
              <div>
                <label>By</label>
                <input type="date" value={by} onChange={(e) => setBy(e.currentTarget.value)} />
              </div>
            </div>
            <div class="row">
              <button disabled={!target} onClick={add}>
                Add goal
              </button>
              <button class="ghost" onClick={() => setAdding('')}>
                Cancel
              </button>
            </div>
          </div>
        )}
        <p class="sm">Exercise goals read your logged sets. A weighted goal compares your best estimated max with the target, a bodyweight goal (0 kg) compares reps.</p>
      </section>
      {pickLift && (
        <ExercisePicker
          title="Goal for which exercise?"
          onPick={(n) => {
            setPickLift(false);
            setLiftFor(n);
          }}
          onClose={() => setPickLift(false)}
        />
      )}
    </>
  );
}
