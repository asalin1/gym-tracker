import { useEffect, useState } from 'preact/hooks';
import { RestTimer } from './components/RestTimer';
import { Toaster } from './components/ui';
import { fmtLong, today } from './lib/dates';
import { useStore } from './state';
import { Goals } from './views/Goals';
import { More } from './views/More';
import { Progress } from './views/Progress';
import { Today } from './views/Today';
import { Train } from './views/Train';

const TABS = [
  { id: 'today', label: 'Today', icon: 'M12 3v2m0 14v2m9-9h-2M5 12H3m14.36-6.36-1.42 1.42M7.05 16.95l-1.41 1.41m12.72 0-1.42-1.42M7.05 7.05 5.64 5.64M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z' },
  { id: 'train', label: 'Train', icon: 'M6 7v10M3 9v6m15-8v10m3-8v6M6 12h12' },
  { id: 'progress', label: 'Progress', icon: 'M3 17l6-6 4 4 8-8M15 7h6v6' },
  { id: 'goals', label: 'Goals', icon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-4a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0-4a1 1 0 1 0 0-2 1 1 0 0 0 0 2z' },
  { id: 'more', label: 'More', icon: 'M4 6h16M4 12h16M4 18h16' },
] as const;
type TabId = (typeof TABS)[number]['id'];

const readTab = (): TabId => {
  const h = location.hash.slice(1);
  return (TABS.find((t) => t.id === h)?.id ?? 'today') as TabId;
};

export function App() {
  const { ready, saveError } = useStore();
  const [tab, setTab] = useState<TabId>(readTab());
  const [date, setDate] = useState(today());

  useEffect(() => {
    const f = () => {
      setTab(readTab());
      scrollTo(0, 0);
    };
    addEventListener('hashchange', f);
    // Coming back to the app the next morning should show the new day.
    let last = today();
    const vis = () => {
      if (document.visibilityState === 'visible' && today() !== last) {
        last = today();
        setDate(last);
      }
    };
    document.addEventListener('visibilitychange', vis);
    return () => {
      removeEventListener('hashchange', f);
      document.removeEventListener('visibilitychange', vis);
    };
  }, []);

  const title = TABS.find((t) => t.id === tab)!.label;
  return (
    <>
      <header class="top">
        <div>
          <h1>{tab === 'today' ? 'Gym Tracker' : title}</h1>
          <div class="sub">{date === today() ? fmtLong(date) : `Viewing ${fmtLong(date)}`}</div>
        </div>
      </header>
      <main>
        {saveError && <div class="banner">Not saved: {saveError}. Export a backup from More → Settings.</div>}
        {!ready ? (
          <p class="mut">Loading…</p>
        ) : tab === 'today' ? (
          <Today date={date} setDate={setDate} />
        ) : tab === 'train' ? (
          <Train date={date} />
        ) : tab === 'progress' ? (
          <Progress
            openDay={(d) => {
              setDate(d);
              location.hash = 'train';
            }}
          />
        ) : tab === 'goals' ? (
          <Goals />
        ) : (
          <More />
        )}
      </main>
      <RestTimer />
      <Toaster />
      <nav class="tabs" aria-label="Sections">
        {TABS.map((t) => (
          <a href={'#' + t.id} aria-current={tab === t.id ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d={t.icon} />
            </svg>
            {t.label}
          </a>
        ))}
      </nav>
    </>
  );
}
