// Small hand-made SVG charts. No chart library: five kinds of chart, all simple.
import { dayShort, parseYmd } from '../lib/format.js';

const ink = 'var(--chart-ink)';
const grid = 'var(--chart-grid)';

export function niceRange(vals, pad = 0.12) {
  let lo = Math.min(...vals); let hi = Math.max(...vals);
  if (!Number.isFinite(lo)) return [0, 1];
  if (lo === hi) { lo -= 1; hi += 1; }
  const p = (hi - lo) * pad;
  return [lo - p, hi + p];
}
const tickFmt = (v) => (Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 10) / 10);

export function Sparkline({ values, color = 'var(--tile-spark)', height = 30, fill = true }) {
  if (!values || values.length < 2) return null;
  const [lo, hi] = niceRange(values, 0.1);
  const pts = values.map((v, i) => [(i / (values.length - 1)) * 200, 30 - ((v - lo) / (hi - lo)) * 28 - 1]);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  return (
    <svg viewBox="0 0 200 30" width="100%" height={height} preserveAspectRatio="none" aria-hidden="true">
      {fill && <path d={`${d} L200 30 L0 30 Z`} fill={color} opacity=".18" />}
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

// series: [{ name, color, dashed, points: [{ d: 'YYYY-MM-DD', v }] }]; baseline and goal are horizontal reference lines
export function LineChart({ series, baseline, goal, height = 120, width = 320, decimals = 1 }) {
  const all = series.flatMap((s) => s.points);
  if (all.length < 2) return <div className="empty">Not enough data in this range yet.</div>;
  const L = 34; const R = 8; const T = 8; const B = 18;
  const times = all.map((p) => parseYmd(p.d).getTime());
  const t0 = Math.min(...times); const t1 = Math.max(...times);
  const vals = all.map((p) => p.v).concat(baseline != null ? [baseline] : [], goal != null ? [goal] : []);
  const [lo, hi] = niceRange(vals);
  const X = (d) => L + ((parseYmd(d).getTime() - t0) / (t1 - t0 || 1)) * (width - L - R);
  const Y = (v) => T + (1 - (v - lo) / (hi - lo)) * (height - T - B);
  const ticks = [0, 0.5, 1].map((f) => lo + f * (hi - lo));
  const first = all.find((p) => parseYmd(p.d).getTime() === t0).d; const lastD = all.find((p) => parseYmd(p.d).getTime() === t1).d;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img">
      {ticks.map((t) => (
        <g key={t}><line x1={L} x2={width - R} y1={Y(t)} y2={Y(t)} stroke={grid} strokeWidth="1" /><text x={L - 5} y={Y(t) + 3} fontSize="9" textAnchor="end" fill={ink}>{tickFmt(t)}</text></g>
      ))}
      {baseline != null && <g><line x1={L} x2={width - R} y1={Y(baseline)} y2={Y(baseline)} stroke={ink} strokeWidth="1.2" strokeDasharray="4 3" /></g>}
      {goal != null && <g><line x1={L} x2={width - R} y1={Y(goal)} y2={Y(goal)} stroke="#f6c453" strokeWidth="1.4" strokeDasharray="2 3" /><text x={width - R} y={Y(goal) - 3} fontSize="9" textAnchor="end" fill="#d9a21b">goal</text></g>}
      {series.map((s) => {
        const pts = s.points.map((p) => [X(p.d), Y(p.v)]);
        const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
        return (
          <g key={s.name}>
            <path d={d} fill="none" stroke={s.color} strokeWidth={s.dashed ? 1.5 : 2.2} strokeDasharray={s.dashed ? '3 3' : undefined} strokeLinejoin="round" strokeLinecap="round" />
            {pts.length <= 40 && !s.dashed && pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="2.2" fill={s.color} />)}
            {s.points.map((q, i) => (q.mark ? <circle key={`m${i}`} cx={pts[i][0]} cy={pts[i][1]} r="5" fill="#f6c453" stroke="#a9740f" strokeWidth="1.4" /> : null))}
            {pts.length > 40 && <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="3" fill={s.color} />}
          </g>
        );
      })}
      <text x={L} y={height - 4} fontSize="9" fill={ink}>{dayShort(first)}</text>
      <text x={width - R} y={height - 4} fontSize="9" textAnchor="end" fill={ink}>{dayShort(lastD)}</text>
    </svg>
  );
}

// bars: [{ label, parts: [{ v, color }], dim, tip }]. Scrolls sideways when there are many bars.
export function StackedBars({ bars, height = 150, slot = 46, minWidth = 300, selected, onSelect, unit = '' }) {
  const L = 30; const T = 14; const B = 22;
  const width = Math.max(minWidth, L + bars.length * slot + 6);
  const totals = bars.map((b) => b.parts.reduce((a, p) => a + p.v, 0));
  const max = Math.max(10, ...totals) * 1.1;
  const Y = (v) => T + (1 - v / max) * (height - T - B);
  const bw = Math.min(30, slot * 0.62);
  const ticks = [0, 0.5, 1].map((f) => Math.round(f * max));
  return (
    <div className="scroll" ref={(el) => { if (el && !el.dataset.done) { el.scrollLeft = el.scrollWidth; el.dataset.done = '1'; } }}>
      <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} style={{ maxWidth: 'none', width: bars.length * slot + L > minWidth ? width : '100%' }} role="img">
        {ticks.map((t) => <g key={t}><line x1={L} x2={width} y1={Y(t)} y2={Y(t)} stroke={grid} /><text x={L - 5} y={Y(t) + 3} fontSize="9" textAnchor="end" fill={ink}>{t}</text></g>)}
        {bars.map((b, i) => {
          const x = L + i * slot + (slot - bw) / 2; let acc = 0;
          return (
            <g key={i} opacity={b.dim ? 0.28 : 1} onClick={() => onSelect && onSelect(i)} style={{ cursor: onSelect ? 'pointer' : 'default' }}>
              <rect x={L + i * slot} y={T} width={slot} height={height - T - B} fill="transparent" />
              {b.parts.map((p, j) => { const y0 = Y(acc); acc += p.v; const y1 = Y(acc); return p.v > 0 ? <rect key={j} x={x} y={y1} width={bw} height={Math.max(0, y0 - y1)} fill={p.color} rx={j === b.parts.length - 1 ? 3 : 0} /> : null; })}
              {selected === i && <rect x={x - 2} y={Y(totals[i]) - 2} width={bw + 4} height={Math.max(0, Y(0) - Y(totals[i])) + 4} fill="none" stroke="var(--ink)" strokeWidth="1.5" rx="4" />}
              <text x={L + i * slot + slot / 2} y={height - 6} fontSize="9" textAnchor="middle" fill={ink}>{b.label}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function Donut({ parts, size = 120, center }) {
  const r = size / 2 - 12; const c = 2 * Math.PI * r; let off = 0;
  const total = parts.reduce((a, p) => a + p.value, 0) || 1;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth="14" />
      {parts.map((p) => { const len = (p.value / total) * c; const el = <circle key={p.name} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={p.color} strokeWidth="14" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-off} transform={`rotate(-90 ${size / 2} ${size / 2})`} />; off += len; return el; })}
      {center && <text x={size / 2} y={size / 2 + 5} textAnchor="middle" fontFamily="var(--slab)" fontWeight="700" fontSize="16" fill="var(--ink)">{center}</text>}
    </svg>
  );
}

// three activity rings (move, exercise, stand); values are 0..1+ of the goal
export function Rings({ move, ex, stand, size = 34 }) {
  const rs = [[move, '#ff2d55', 15], [ex, '#a6f000', 10.5], [stand, '#00e0ff', 6]];
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
      {rs.map(([v, col, r]) => {
        const c = 2 * Math.PI * r; const f = Math.min(1, v || 0);
        return <g key={col}><circle cx="18" cy="18" r={r} fill="none" stroke={col} strokeOpacity=".22" strokeWidth="3.2" /><circle cx="18" cy="18" r={r} fill="none" stroke={col} strokeWidth="3.2" strokeLinecap="round" strokeDasharray={`${f * c} ${c}`} transform="rotate(-90 18 18)" /></g>;
      })}
    </svg>
  );
}

export function ScoreRing({ value, size = 76, label }) {
  const r = size / 2 - 6; const c = 2 * Math.PI * r; const f = Math.min(1, (value || 0) / 100);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--tile-fg)" strokeOpacity=".25" strokeWidth="7" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--tile-fg)" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${f * c} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x={size / 2} y={size / 2 + 6} textAnchor="middle" fontFamily="var(--slab)" fontWeight="700" fontSize="20" fill="var(--tile-fg)">{label ?? value}</text>
    </svg>
  );
}
