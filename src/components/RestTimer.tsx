import { useEffect, useState } from 'preact/hooks';

// One rest timer for the whole app. It stores the end time, so it survives the screen sleeping.
let endAt = 0;
let total = 0;
const subs = new Set<() => void>();
const notify = () => subs.forEach((f) => f());

export function startRest(seconds: number) {
  total = seconds;
  endAt = Date.now() + seconds * 1000;
  beeped = false;
  notify();
}
export const stopRest = () => {
  endAt = 0;
  notify();
};
const addRest = (s: number) => {
  endAt += s * 1000;
  total += s;
  notify();
};

let beeped = false;
function alarm() {
  try {
    navigator.vibrate?.([200, 100, 200]);
  } catch {
    /* not supported */
  }
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.2, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.6);
  } catch {
    /* audio blocked */
  }
}

export function RestTimer() {
  const [, tick] = useState(0);
  useEffect(() => {
    const f = () => tick((n) => n + 1);
    subs.add(f);
    const i = setInterval(f, 250);
    return () => {
      subs.delete(f);
      clearInterval(i);
    };
  }, []);
  if (!endAt) return null;
  const left = Math.round((endAt - Date.now()) / 1000);
  if (left <= 0 && !beeped) {
    beeped = true;
    alarm();
  }
  if (left < -60) {
    endAt = 0;
    return null;
  }
  const a = Math.abs(left);
  const t = `${left < 0 ? '+' : ''}${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}`;
  return (
    <div class={'timer' + (left <= 0 ? ' over' : '')} role="timer" aria-live="off">
      <div class="grow">
        <div class="sm" style={{ color: '#fff', opacity: 0.85 }}>
          {left > 0 ? `Rest · ${Math.round(total / 60 * 10) / 10} min` : 'Rest done, next set'}
        </div>
        <b>{t}</b>
      </div>
      <button onClick={() => addRest(30)}>+30s</button>
      <button onClick={stopRest}>{left > 0 ? 'Skip' : 'Close'}</button>
    </div>
  );
}
