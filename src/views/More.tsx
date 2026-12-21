import { useEffect, useState } from 'preact/hooks';
import { ExercisePicker } from '../components/Exercise';
import { ConfirmButton, NumInput, toast } from '../components/ui';
import { findExercise } from '../data/exercises';
import { addDays, fmtShort, today, WEEKDAYS } from '../lib/dates';
import { parseBackup, toBackup } from '../lib/backup';
import { weeklyReview } from '../lib/review';
import { replaceAll, snapshot, updateConfig, useStore } from '../state';
import { FOOTBALL, REST, type Settings } from '../types';

type Tab = 'review' | 'plan' | 'settings';

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast('Copied');
  } catch {
    toast('Copy blocked: select the text and copy it');
  }
}

function ReviewPanel() {
  const { days, config, goals } = useStore();
  const [end, setEnd] = useState(today());
  const r = weeklyReview(days, config, goals, end);
  return (
    <>
      <section class="card">
        <div class="row between">
          <button class="ghost icon" aria-label="Previous week" onClick={() => setEnd(addDays(end, -7))}>
            ‹
          </button>
          <span class="mut">
            {fmtShort(r.from)} – {fmtShort(r.to)}
          </span>
          <button class="ghost icon" aria-label="Next week" disabled={end >= today()} onClick={() => setEnd(addDays(end, 7))}>
            ›
          </button>
        </div>
        <h2 style={{ marginTop: '10px', fontSize: '22px' }}>{r.headline}</h2>
        <h3 style={{ marginTop: '12px' }}>Next week</h3>
        <ol style={{ paddingLeft: '20px', margin: '6px 0 0' }}>
          {r.actions.map((a) => (
            <li style={{ marginBottom: '6px' }}>{a}</li>
          ))}
        </ol>
      </section>
      {r.sections.map((s) => (
        <section class="card">
          <h3>{s.title}</h3>
          <ul style={{ paddingLeft: '18px', margin: '6px 0 0' }}>
            {s.lines.map((l) => (
              <li>{l}</li>
            ))}
          </ul>
        </section>
      ))}
      <section class="card">
        <h3>Get a deeper review from Claude</h3>
        <p class="sm">Copies this week's numbers and sessions as text. Paste it into your Claude project for coaching.</p>
        <button class="big" onClick={() => copy(r.text)}>
          Copy week for Claude
        </button>
      </section>
    </>
  );
}

function PlanPanel() {
  const { config } = useStore();
  const [open, setOpen] = useState<string | null>(null);
  const [picker, setPicker] = useState<{ ti: number; ei?: number } | null>(null);
  const slots = [
    [REST, 'Rest'],
    [FOOTBALL, 'Football'],
    ...config.templates.map((t) => [t.id, t.name]),
  ];
  return (
    <>
      <section class="card stack">
        <h2>Weekly schedule</h2>
        {[1, 2, 3, 4, 5, 6, 0].map((i) => (
          <div class="row">
            <span style={{ width: '96px' }}>{WEEKDAYS[i]}</span>
            <select
              class="grow"
              style={{ flex: '1' }}
              value={config.schedule[i]}
              aria-label={WEEKDAYS[i]}
              onChange={(e) => updateConfig((c) => void (c.schedule[i] = e.currentTarget.value))}
            >
              {slots.map(([v, l]) => (
                <option value={v}>{l}</option>
              ))}
            </select>
          </div>
        ))}
      </section>
      <section class="card">
        <h2>Session templates</h2>
        <p class="sm">Changes apply to sessions you start from now on. Weights come from your history; the start kg is only used the first time.</p>
        {config.templates.map((t, ti) => (
          <details open={open === t.id} onToggle={(e) => (e.currentTarget as HTMLDetailsElement).open && setOpen(t.id)}>
            <summary>
              {t.name} <span class="sm">{t.ex.length} exercises</span>
            </summary>
            <div class="stack" style={{ paddingBottom: '12px' }}>
              <div>
                <label>Name</label>
                <input value={t.name} onInput={(e) => updateConfig((c) => void (c.templates[ti].name = e.currentTarget.value))} />
              </div>
              {t.ex.map((e, ei) => (
                <div style={{ borderTop: '1px solid var(--line)', paddingTop: '8px' }}>
                  <div class="row between">
                    <button class="ex-name" style={{ fontSize: '16px' }} onClick={() => setPicker({ ti, ei })}>
                      {e.n}
                    </button>
                    <div class="row">
                      {ei > 0 && (
                        <button
                          class="ghost icon"
                          aria-label={`Move ${e.n} up`}
                          onClick={() =>
                            updateConfig((c) => {
                              const a = c.templates[ti].ex;
                              [a[ei - 1], a[ei]] = [a[ei], a[ei - 1]];
                            })
                          }
                        >
                          ↑
                        </button>
                      )}
                      <button class="ghost icon" aria-label={`Remove ${e.n}`} onClick={() => updateConfig((c) => void c.templates[ti].ex.splice(ei, 1))}>
                        ✕
                      </button>
                    </div>
                  </div>
                  <div class="grid4">
                    <div>
                      <label>Sets</label>
                      <NumInput value={e.s} decimal={false} onChange={(v) => v && updateConfig((c) => void (c.templates[ti].ex[ei].s = v))} />
                    </div>
                    <div>
                      <label>Reps from</label>
                      <NumInput value={e.r1} decimal={false} onChange={(v) => v && updateConfig((c) => void (c.templates[ti].ex[ei].r1 = v))} />
                    </div>
                    <div>
                      <label>Reps to</label>
                      <NumInput value={e.r2} decimal={false} onChange={(v) => v && updateConfig((c) => void (c.templates[ti].ex[ei].r2 = v))} />
                    </div>
                    <div>
                      <label>Start kg</label>
                      <NumInput value={e.kg} onChange={(v) => updateConfig((c) => void (c.templates[ti].ex[ei].kg = v))} />
                    </div>
                  </div>
                </div>
              ))}
              <div class="row">
                <button class="ghost" onClick={() => setPicker({ ti })}>
                  + Exercise
                </button>
                <button
                  class="ghost"
                  onClick={() =>
                    updateConfig((c) => void c.templates.splice(ti + 1, 0, { ...structuredClone(t), id: 't' + Date.now().toString(36), name: t.name + ' copy' }))
                  }
                >
                  Duplicate
                </button>
                <ConfirmButton
                  label="Delete"
                  confirm="Tap again to delete"
                  onConfirm={() =>
                    updateConfig((c) => {
                      c.templates.splice(ti, 1);
                      c.schedule = c.schedule.map((s) => (s === t.id ? REST : s));
                    })
                  }
                />
              </div>
            </div>
          </details>
        ))}
        <button
          class="ghost big"
          style={{ marginTop: '10px' }}
          onClick={() => {
            const id = 't' + Date.now().toString(36);
            updateConfig((c) => void c.templates.push({ id, name: 'New session', ex: [] }));
            setOpen(id);
          }}
        >
          + New template
        </button>
      </section>
      {picker && (
        <ExercisePicker
          title={picker.ei != null ? 'Change exercise' : 'Add to template'}
          around={picker.ei != null ? config.templates[picker.ti].ex[picker.ei].n : undefined}
          onPick={(n) => {
            const def = findExercise(n);
            updateConfig((c) => {
              const list = c.templates[picker.ti].ex;
              const item = { n, s: 3, r1: def?.r1 ?? 8, r2: def?.r2 ?? 12, kg: null };
              if (picker.ei != null) list[picker.ei] = { ...item, s: list[picker.ei].s };
              else list.push(item);
            });
            setPicker(null);
          }}
          onClose={() => setPicker(null)}
        />
      )}
    </>
  );
}

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
}
let installEvent: InstallEvent | null = null;
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installEvent = e as InstallEvent;
});

function SettingsPanel() {
  const { config, days, goals } = useStore();
  const s = config.settings;
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted, () => setPersisted(null));
  }, []);
  const field = (k: keyof Settings, label: string, decimal = true) => (
    <div>
      <label>{label}</label>
      <NumInput value={s[k] as number} decimal={decimal} onChange={(v) => v != null && updateConfig((c) => void ((c.settings[k] as number) = v))} />
    </div>
  );
  const standalone = matchMedia('(display-mode: standalone)').matches;

  const exportFile = () => {
    const blob = new Blob([JSON.stringify(toBackup(snapshot()), null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `gym-tracker-backup-${today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  const importFile = async (f: File | undefined) => {
    if (!f) return;
    try {
      const snap = parseBackup(JSON.parse(await f.text()));
      await replaceAll(snap);
      setMsg(`Imported ${Object.keys(snap.days).length} days and ${snap.goals.length} goals.`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Could not read that file.');
    }
  };

  return (
    <>
      <section class="card stack">
        <h2>Your cut</h2>
        <div class="grid2">
          {field('startWeight', 'Start weight kg')}
          {field('goalWeight', 'Goal weight kg')}
          <div>
            <label>Start date</label>
            <input type="date" value={s.startDate} onChange={(e) => updateConfig((c) => void (c.settings.startDate = e.currentTarget.value))} />
          </div>
          {field('rate', 'Target loss kg/week')}
          {field('steps', 'Step minimum', false)}
          {field('restSec', 'Rest timer seconds', false)}
        </div>
        <h3>Calories</h3>
        <div class="grid2">
          {field('baseKcal', 'Planned daily average', false)}
          <div>
            <label>Applied adjustments</label>
            <div class="row">
              <b>
                {s.kcalAdjust >= 0 ? '+' : ''}
                {s.kcalAdjust} kcal
              </b>
              {s.kcalAdjust !== 0 && (
                <button class="link" onClick={() => updateConfig((c) => void (c.settings.kcalAdjust = 0))}>
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
        <p class="sm">
          Training days get the average +100, rest days −150, out days +600. Protein is 2.2 g per kg (max 190 g), fat 0.65–0.75 g per kg, carbs fill the rest.
        </p>
      </section>

      <section class="card stack">
        <h2>Install on your phone</h2>
        {standalone ? (
          <p class="mut">Installed. You're using the app version.</p>
        ) : installEvent ? (
          <button class="big" onClick={() => installEvent?.prompt()}>
            Install app
          </button>
        ) : (
          <p class="mut">Android Chrome: menu ⋮ → Add to Home screen → Install. iPhone Safari: Share → Add to Home Screen.</p>
        )}
        <p class="sm">Works offline. Data is stored on this device{persisted ? ' and protected from automatic cleanup' : ''}.</p>
      </section>

      <section class="card stack">
        <h2>Backup</h2>
        <p class="sm">
          {Object.keys(days).length} days and {goals.length} goals on this device. Export a backup now and then, and use it to move your data to another phone or computer.
        </p>
        <button class="big" onClick={exportFile}>
          Export backup file
        </button>
        <button class="ghost big" onClick={() => copy(JSON.stringify(toBackup(snapshot())))}>
          Copy backup as text
        </button>
        <label class="ghost" style={{ display: 'block' }}>
          <span style={{ fontSize: '14px' }}>Import a backup (replaces the data on this device)</span>
          <input type="file" accept="application/json,.json" onChange={(e) => importFile(e.currentTarget.files?.[0])} />
        </label>
        {msg && <p class="mut">{msg}</p>}
      </section>
    </>
  );
}

export function More() {
  const [tab, setTab] = useState<Tab>('review');
  return (
    <>
      <div class="seg" role="group" aria-label="Section" style={{ marginBottom: '12px' }}>
        {(
          [
            ['review', 'Weekly review'],
            ['plan', 'Plan'],
            ['settings', 'Settings'],
          ] as [Tab, string][]
        ).map(([k, l]) => (
          <button aria-pressed={tab === k} onClick={() => setTab(k)}>
            {l}
          </button>
        ))}
      </div>
      {tab === 'review' ? <ReviewPanel /> : tab === 'plan' ? <PlanPanel /> : <SettingsPanel />}
    </>
  );
}
