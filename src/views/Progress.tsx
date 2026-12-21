import { useState } from 'preact/hooks';
import { Chart } from '../components/Chart';
import { ExerciseStats, GoalEditor } from '../components/Exercise';
import { fmtLong, fmtShort, today } from '../lib/dates';
import { fmtKg, loggedSets, setsText } from '../lib/progression';
import { rolling, weightTrend, weights } from '../lib/stats';
import { strengthTrend } from '../lib/strength';
import { useStore } from '../state';

export function Progress({ openDay }: { openDay: (d: string) => void }) {
  const { days, config } = useStore();
  const s = config.settings;
  const pts = weights(days);
  const tr = weightTrend(days, today());
  const st = strengthTrend(days, today());
  const latest = pts.at(-1);
  const start = s.startWeight || pts[0]?.v;
  const lost = start && tr.avg != null ? start - tr.avg : null;
  const names = [...new Set(Object.keys(days).sort().reverse().flatMap((d) => (days[d].wo?.ex ?? []).filter((e) => loggedSets(e.sets).length).map((e) => e.n)))];
  const [ex, setEx] = useState(names[0] ?? '');
  const sel = names.includes(ex) ? ex : names[0] ?? '';
  const workouts = Object.keys(days)
    .filter((d) => days[d].wo?.ex?.some((e) => loggedSets(e.sets).length))
    .sort()
    .reverse();

  return (
    <>
      <section class="card">
        <h2>Body weight</h2>
        <div class="kpis">
          <div class="kpi">
            <span class="sm">Latest{latest ? ` · ${fmtShort(latest.date)}` : ''}</span>
            <b>{latest ? fmtKg(latest.v) : '–'}</b>
          </div>
          <div class="kpi">
            <span class="sm">7-day avg</span>
            <b>{tr.avg != null ? tr.avg.toFixed(1) : '–'}</b>
          </div>
          <div class="kpi">
            <span class="sm">Per week</span>
            <b class="acc">{tr.rate != null ? `${tr.rate >= 0 ? '−' : '+'}${Math.abs(tr.rate).toFixed(2)}` : '–'}</b>
          </div>
          <div class="kpi">
            <span class="sm">Lost</span>
            <b>{lost != null ? lost.toFixed(1) : '–'}</b>
          </div>
          <div class="kpi">
            <span class="sm">To goal</span>
            <b>{s.goalWeight && tr.avg != null ? Math.max(0, tr.avg - s.goalWeight).toFixed(1) : '–'}</b>
          </div>
        </div>
        <Chart
          series={[
            { points: pts, kind: 'dots', color: 'var(--mut)', label: 'Daily weigh-ins' },
            { points: rolling(pts), kind: 'line', color: 'var(--fill)', label: '7-day average' },
          ]}
          goal={s.goalWeight || null}
          unit=" kg"
          empty="Weigh in a few mornings to see your trend."
        />
        <p class="sm">Dots are daily weigh-ins, the line is the 7-day average, the dashed line is your goal.</p>
        {st.pct != null && (
          <p class="mut">
            Strength over the last 2 weeks: <b class={st.pct >= 0 ? 'up' : 'down'}>{st.pct >= 0 ? '+' : ''}{st.pct.toFixed(1)}%</b> across {st.exercises} exercises.
          </p>
        )}
      </section>

      <section class="card stack">
        <h2>Exercise history</h2>
        {names.length ? (
          <>
            <select value={sel} onChange={(e) => setEx(e.currentTarget.value)} aria-label="Exercise">
              {names.map((n) => (
                <option value={n}>{n}</option>
              ))}
            </select>
            <ExerciseStats name={sel} />
            <div class="divider" />
            <h3>Goal for {sel}</h3>
            <GoalEditor key={sel} name={sel} />
          </>
        ) : (
          <p class="mut">Log a session and every exercise's history shows up here.</p>
        )}
      </section>

      <section class="card">
        <h2>Past workouts</h2>
        {workouts.length ? (
          workouts.map((d) => {
            const wo = days[d].wo!;
            return (
              <details>
                <summary>
                  {fmtLong(d)} <span class="sm">{wo.name}</span>
                </summary>
                <div style={{ paddingBottom: '10px' }}>
                  {wo.ex
                    .filter((e) => loggedSets(e.sets).length)
                    .map((e) => (
                      <p style={{ margin: '4px 0' }}>
                        <b>{e.n}</b> <span class="mut">{setsText(e.sets)}</span>
                      </p>
                    ))}
                  <button class="ghost" onClick={() => openDay(d)}>
                    Open this session
                  </button>
                </div>
              </details>
            );
          })
        ) : (
          <p class="mut">No workouts logged yet.</p>
        )}
      </section>
    </>
  );
}
