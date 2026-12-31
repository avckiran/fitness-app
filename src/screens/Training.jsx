import { useMemo, useState } from 'react';
import { Footprints, HeartPulse, Timer, Waves } from 'lucide-react';
import { useGet } from '../api.js';
import TopBar from '../components/TopBar.jsx';
import { Pill, Seg, Skeleton, StateBanner } from '../components/Common.jsx';
import { LineChart, StackedBars } from '../components/Charts.jsx';
import { dayShort, lb, hm, mi, mmss, num } from '../lib/format.js';

const ZC = ['var(--z1)', 'var(--z2)', 'var(--z3)', 'var(--z4)', 'var(--z5)'];
const CLASS_COLOR = { run: 'var(--c-run)', row: 'var(--c-row)' };
const CLASS_NAME = { walk: 'Walk', run: 'Run', row: 'Row', hike: 'Hike', cycle: 'Cycle', elliptical: 'Elliptical', swim: 'Swim', stairs: 'Stairs' };

// ---------------------------------------------------------------- weekly load
function Load({ weekly }) {
  // start on the latest week that has training in it (a brand new week is still empty)
  const [sel, setSel] = useState(weekly.reduce((last, w, i) => (w.load > 0 ? i : last), weekly.length - 1));
  const bars = weekly.map((w) => ({ label: dayShort(w.week_start), parts: [{ v: w.aerobic_min, color: 'var(--aer)' }, { v: w.hiit_min, color: 'var(--hiit)' }, { v: w.strength_min, color: 'var(--str)' }] }));
  const cur = weekly[sel]; const prev = weekly[sel - 1];
  const chg = prev && prev.load ? Math.round(((cur.load - prev.load) / prev.load) * 100) : null;
  return (
    <div className="card">
      <h3><span>Training load · weekly</span><Pill tone="acc">load {cur.load}{chg == null ? '' : ` (${chg >= 0 ? '+' : ''}${chg}%)`}</Pill></h3>
      <StackedBars bars={bars} height={160} slot={72} selected={sel} onSelect={setSel} />
      <div className="legend"><span><span className="dot" style={{ background: 'var(--aer)' }} />Aerobic {cur.aerobic_min} min</span><span><span className="dot" style={{ background: 'var(--hiit)' }} />HIIT {cur.hiit_min} min</span><span><span className="dot" style={{ background: 'var(--str)' }} />Strength {cur.strength_min} min</span><span>Zone 2 {cur.zone2_min} min · week of {dayShort(cur.week_start)}</span></div>
    </div>
  );
}

// ---------------------------------------------------------------- strength progress: 5 recent lifts as pills, the rest in a list
const METRICS = { 'Top weight': ['top_weight_lb', 'lb'], 'Est. 1RM': ['e1rm_lb', 'lb'], Volume: ['volume_lb', 'lb'] };
function Strength({ strength }) {
  const recent = strength.recent.map((r) => r.exercise);
  const [name, setName] = useState(recent[0] || strength.exercises[0]?.exercise);
  const [metric, setMetric] = useState('Top weight');
  const inRecent = strength.recent.find((r) => r.exercise === name);
  const extra = useGet(inRecent || !name ? '/training/lift?exercise=_' : `/training/lift?exercise=${encodeURIComponent(name)}`);
  const points = inRecent ? inRecent.points : extra.data?.exercise === name ? extra.data.points : null;
  const [key] = METRICS[metric];
  const series = points ? points.filter((p) => p[key] != null).map((p) => ({ d: p.date, v: p[key], mark: p.is_record })) : [];
  const best = points ? Math.max(0, ...points.map((p) => p[key] || 0)) : 0;
  const recs = points ? points.filter((p) => p.is_record).length : 0;
  const rest = strength.exercises.filter((e) => !recent.includes(e.exercise));
  const short = (n) => n.replace(/\s*\(.*\)\s*$/, '');
  return (
    <div className="card">
      <h3>Strength progress</h3>
      <div className="tabs">
        {recent.map((n) => <button key={n} className={n === name ? 'on' : ''} onClick={() => setName(n)}>{short(n)}</button>)}
        {rest.length > 0 && (
          <select className={!recent.includes(name) ? 'on' : ''} value={recent.includes(name) ? '' : name} onChange={(e) => e.target.value && setName(e.target.value)} aria-label="More exercises">
            <option value="">More exercises…</option>
            {rest.map((e) => <option key={e.exercise} value={e.exercise}>{e.exercise} ({e.sessions})</option>)}
          </select>
        )}
      </div>
      <Seg options={Object.keys(METRICS)} value={metric} onChange={setMetric} />
      {!points ? <div className="skel" style={{ height: 140 }} /> : series.length < 2 ? <div className="empty">Needs two sessions with weight to draw a line. Done so far: {points.length}.</div> : <LineChart series={[{ name, color: 'var(--str)', points: series }]} height={150} width={640} />}
      {points && series.length > 0 && <div className="note">{short(name)} · best {lb(best)} · {recs} record{recs === 1 ? '' : 's'} (gold dots) · {points.length} sessions</div>}
    </div>
  );
}

// ---------------------------------------------------------------- aerobic: bars per session (zones) + min/avg/max heart rate on the same dates
// every aerobic session shows its zones when the Watch recorded them; a session with no zone data is one solid bar
const zoned = (s) => Array.isArray(s.zone_min) && s.zone_min.some((v) => v > 0);

function Aerobic({ aerobic }) {
  const [cls, setCls] = useState('All');
  const [sel, setSel] = useState(null);
  const list = aerobic.sessions;
  const slot = 46; const L = 30; const W = Math.max(300, L + list.length * slot + 6);
  const hrAll = list.flatMap((s) => [s.hr_min, s.hr_max]).filter((v) => v != null);
  const lo = Math.floor((Math.min(...hrAll, 120) - 5) / 5) * 5; const hi = Math.ceil((Math.max(...hrAll, 160) + 5) / 5) * 5;
  const H = 120; const Y = (v) => 10 + (1 - (v - lo) / (hi - lo)) * (H - 28);
  const X = (i) => L + i * slot + slot / 2;
  const dim = (s) => cls !== 'All' && s.activity_class !== cls;
  const bars = list.map((s) => ({
    label: dayShort(s.date), dim: dim(s),
    parts: zoned(s) ? s.zone_min.map((v, i) => ({ v, color: ZC[i] })) : [{ v: s.minutes, color: CLASS_COLOR[s.activity_class] || 'var(--aer)' }],
  }));
  const s = sel != null ? list[sel] : null;
  const line = (key, color, w) => list.map((x, i) => [X(i), Y(x[key])]).map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ');
  return (
    <div className="card">
      <h3><span>Aerobic progress</span><small>last {aerobic.days} days</small></h3>
      <div className="tabs">{['All', ...aerobic.classes].map((c) => <button key={c} className={c === cls ? 'on' : ''} onClick={() => setCls(c)}>{CLASS_NAME[c] || c}</button>)}</div>
      {!list.length ? <div className="empty">No aerobic sessions in this window.</div> : (
        <>
          <p className="sub">Minutes per session</p>
          <div className="scroll" ref={(el) => { if (el && !el.dataset.done) { el.scrollLeft = el.scrollWidth; el.dataset.done = '1'; } }}>
            <div style={{ width: W }}>
              <StackedBars bars={bars} height={170} slot={slot} selected={sel} onSelect={setSel} minWidth={W} />
              <p className="sub" style={{ marginTop: 8 }}>Heart rate per session</p>
              <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ maxWidth: 'none' }} role="img" aria-label="Minimum, average and maximum heart rate per session">
                {[lo, (lo + hi) / 2, hi].map((t) => <g key={t}><line x1={L} x2={W} y1={Y(t)} y2={Y(t)} stroke="var(--chart-grid)" /><text x={L - 5} y={Y(t) + 3} fontSize="9" textAnchor="end" fill="var(--chart-ink)">{Math.round(t)}</text></g>)}
                {[['hr_max', 'var(--c-hrmax)'], ['hr_avg', 'var(--c-hravg)'], ['hr_min', 'var(--c-hrmin)']].map(([k, c]) => (
                  <g key={k}>
                    <path d={line(k)} fill="none" stroke={c} strokeWidth={k === 'hr_avg' ? 2.4 : 1.6} strokeLinejoin="round" opacity=".9" />
                    {list.map((x, i) => <circle key={i} cx={X(i)} cy={Y(x[k])} r={k === 'hr_avg' ? 3 : 2} fill={c} opacity={dim(x) ? 0.25 : 1} onClick={() => setSel(i)} />)}
                  </g>
                ))}
                {sel != null && <line x1={X(sel)} x2={X(sel)} y1="6" y2={H - 14} stroke="var(--ink)" strokeOpacity=".3" strokeDasharray="3 3" />}
              </svg>
            </div>
          </div>
          <div className="legend">
            {['Zone 1', 'Zone 2', 'Zone 3', 'Zone 4', 'Zone 5'].map((z, i) => <span key={z}><span className="dot" style={{ background: ZC[i] }} />{z}</span>)}
            {[...new Set(list.filter((x) => !zoned(x)).map((x) => x.activity_class))].map((c) => <span key={c}><span className="dot" style={{ background: CLASS_COLOR[c] || 'var(--aer)' }} />{CLASS_NAME[c] || c} (no zones)</span>)}
            <span><span className="dot" style={{ background: 'var(--c-hrmin)' }} />Min HR</span><span><span className="dot" style={{ background: 'var(--c-hravg)' }} />Avg HR</span><span><span className="dot" style={{ background: 'var(--c-hrmax)' }} />Max HR</span>
          </div>
          <div className="daybox">
            {s ? <><b>{dayShort(s.date)} · {s.title}</b> · {hm(s.minutes)}{s.distance_mi != null ? ` · ${mi(s.distance_mi)}` : ''}
              <div>Heart rate: min {s.hr_min} · avg {s.hr_avg} · max {s.hr_max}{zoned(s) ? ` · Zone 2: ${num(s.zone_min[1], 0)} min` : ''}</div></> : <span className="note">Tap a bar or a dot to see that session.</span>}
          </div>
        </>
      )}
    </div>
  );
}

function Capacity({ cap }) {
  const z = cap.longest_zone2; const r = cap.longest_run; const w = cap.row_1000m;
  const row = w.kind === 'time' ? [mmss(w.time_s), `1000 m · ${dayShort(w.date)} · ${w.source === 'assessment' ? 'monthly assessment' : 'rowed'}`]
    : w.kind === 'furthest' ? [`${num(w.distance_m)} m`, `furthest row so far, in ${mmss(w.time_s)} · ${dayShort(w.date)}`]
    : w.kind === 'longer' ? ['Not measured', w.note] : ['Not rowed yet', 'Row 1000 m to set your first time'];
  return (
    <div className="grid3">
      <div className="cap"><div className="ic" style={{ background: 'var(--z2)' }}><HeartPulse size={17} /></div><div className="sub">Longest Zone 2 session</div><div className="v">{z ? `${z.zone2_min} min` : '–'}</div><div className="sm">{z ? `${dayShort(z.date)} · ${z.title}` : 'No Zone 2 time recorded yet'}</div></div>
      <div className="cap"><div className="ic" style={{ background: 'var(--c-run)' }}><Footprints size={17} /></div><div className="sub">Longest run</div><div className="v">{r ? mi(r.distance_mi) : '–'}</div><div className="sm">{r ? `${r.minutes} min · ${dayShort(r.date)}` : 'No run recorded yet'}</div></div>
      <div className="cap"><div className="ic" style={{ background: 'var(--c-row)' }}><Waves size={17} /></div><div className="sub">1000 m row</div><div className="v">{row[0]}</div><div className="sm">{row[1]}</div></div>
    </div>
  );
}

function Recent({ rows }) {
  return (
    <div className="card">
      <h3>Recent sessions</h3>
      <div className="scroll">
        <table><thead><tr><th>Date</th><th>Session</th><th className="r">Time</th><th className="r">Avg HR</th><th className="r">Load</th><th className="r">Zone 2</th><th className="r">Volume / distance</th></tr></thead>
          <tbody>{rows.map((s) => (
            <tr key={s.session_key}><td>{dayShort(s.date)}</td><td>{s.title}</td><td className="r">{s.minutes ? `${s.minutes} min` : '–'}</td><td className="r">{s.hr_avg ? Math.round(s.hr_avg) : '–'}</td><td className="r">{s.load ? Math.round(s.load) : '–'}</td><td className="r">{s.zone2_min ? `${s.zone2_min} min` : '–'}</td>
              <td className="r">{s.volume_lb ? lb(s.volume_lb, 0) : s.distance_mi ? mi(s.distance_mi) : '–'}</td></tr>
          ))}</tbody></table>
      </div>
    </div>
  );
}

export default function Training() {
  const { data, error, loading, stale, cachedAt, reload } = useGet('/training');
  const hasLifts = useMemo(() => data && data.strength.exercises.length > 0, [data]);
  return (
    <>
      <TopBar title="Training" onRefresh={reload} loading={loading} />
      <StateBanner error={error} stale={stale} cachedAt={cachedAt} data={data} />
      {!data && loading && <Skeleton />}
      {data && (
        <div className="stack">
          <Load weekly={data.weekly_load} />
          {hasLifts ? <Strength strength={data.strength} /> : <div className="card"><h3>Strength progress</h3><div className="empty">Log a strength workout in Hevy and it shows up here.</div></div>}
          <Aerobic aerobic={data.aerobic} />
          <Capacity cap={data.aerobic.capacity} />
          <Recent rows={data.recent_sessions} />
        </div>
      )}
    </>
  );
}
