import { useEffect, useRef, useState } from 'preact/hooks';
import { fmtShort, parse } from '../lib/dates';

export interface Series {
  points: { date: string; v: number }[];
  kind: 'dots' | 'line';
  color: string;
  label: string;
}

/** Small responsive time-series chart drawn at the element's real width. */
export function Chart(props: { series: Series[]; goal?: number | null; height?: number; unit?: string; empty: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const [w, setW] = useState(600);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth || 600));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = props.height ?? 220;
  const P = { l: 40, r: 12, t: 14, b: 26 };
  const all = props.series.flatMap((s) => s.points);
  if (Math.max(0, ...props.series.map((s) => s.points.length)) < 2) {
    return (
      <svg ref={ref} class="chart" height={80} role="img" aria-label={props.empty}>
        <text x={0} y={40} fill="currentColor" font-size="14" opacity=".7">
          {props.empty}
        </text>
      </svg>
    );
  }
  const ys = all.map((p) => p.v).concat(props.goal ? [props.goal] : []);
  const span = Math.max(...ys) - Math.min(...ys);
  const pad = Math.max(0.5, span * 0.08);
  const lo = Math.floor(Math.min(...ys) - pad);
  const hi = Math.ceil(Math.max(...ys) + pad);
  const dates = all.map((p) => p.date).sort();
  const t0 = +parse(dates[0]);
  const t1 = +parse(dates.at(-1)!);
  const X = (d: string) => P.l + ((+parse(d) - t0) / (t1 - t0 || 1)) * (w - P.l - P.r);
  const Y = (v: number) => P.t + ((hi - v) / (hi - lo || 1)) * (H - P.t - P.b);
  const step = Math.max(1, Math.ceil((hi - lo) / 5));
  const ticks: number[] = [];
  for (let v = lo; v <= hi; v += step) ticks.push(v);
  return (
    <svg ref={ref} class="chart" viewBox={`0 0 ${w} ${H}`} height={H} role="img" aria-label={props.series.map((s) => s.label).join(', ')}>
      {ticks.map((v) => (
        <g>
          <line x1={P.l} x2={w - P.r} y1={Y(v)} y2={Y(v)} stroke="currentColor" opacity=".1" />
          <text x={P.l - 6} y={Y(v) + 4} text-anchor="end" font-size="12" fill="currentColor" opacity=".6">
            {v}
          </text>
        </g>
      ))}
      {props.goal ? (
        <g>
          <line x1={P.l} x2={w - P.r} y1={Y(props.goal)} y2={Y(props.goal)} stroke="#ff5a1f" stroke-dasharray="5 4" stroke-width="2" />
          <text x={w - P.r} y={Y(props.goal) - 6} text-anchor="end" font-size="12" fill="#ff5a1f">
            goal {props.goal}
          </text>
        </g>
      ) : null}
      {props.series.map((s) =>
        s.kind === 'line' ? (
          <polyline fill="none" stroke={s.color} stroke-width="3" stroke-linejoin="round" points={s.points.map((p) => `${X(p.date)},${Y(p.v)}`).join(' ')} />
        ) : (
          <g>
            {s.points.map((p) => (
              <circle cx={X(p.date)} cy={Y(p.v)} r="4" fill={s.color}>
                <title>{`${fmtShort(p.date)}: ${p.v}${props.unit ?? ''}`}</title>
              </circle>
            ))}
          </g>
        ),
      )}
      <text x={P.l} y={H - 6} font-size="12" fill="currentColor" opacity=".6">
        {fmtShort(dates[0])}
      </text>
      <text x={w - P.r} y={H - 6} font-size="12" text-anchor="end" fill="currentColor" opacity=".6">
        {fmtShort(dates.at(-1)!)}
      </text>
    </svg>
  );
}
