import { useMemo, useState } from 'react';
import { Activity, Bike, ChevronLeft, ChevronRight, CircleAlert, CircleCheck, CircleDashed, CircleX, Circle, Dumbbell, Flame, Footprints, HeartPulse, Minus, Moon, Mountain, PersonStanding, TrendingUp, TriangleAlert, Waves } from 'lucide-react';
import { useGet } from '../api.js';
import TopBar from '../components/TopBar.jsx';
import { Pill, Seg, Skeleton, StateBanner } from '../components/Common.jsx';
import { Donut, LineChart, Rings, ScoreRing, Sparkline } from '../components/Charts.jsx';
import { TYPE_LABEL, addDays, clock, dayLong, dayShort, hm, monthName, mmss, num, parseYmd, weekday } from '../lib/format.js';

// one line icon per activity, the same set as the other screens; colour follows aerobic / strength / HIIT
const ACT_ICON = { strength: Dumbbell, hiit: Flame, run: Footprints, walk: Footprints, row: Waves, swim: Waves, cycle: Bike, hike: Mountain, mobility: PersonStanding, rest: Moon, aerobic: HeartPulse };
const ACT_TYPE = { strength: 'strength', hiit: 'hiit', mobility: 'mobility', rest: 'mobility' };
function ActIcon({ item, size = 20 }) {
  const key = item.activity_class || item.type || item.kind;
  const Ic = ACT_ICON[key] || ACT_ICON[item.type] || Activity;
  return <Ic size={size} strokeWidth={2} style={{ color: TYPE_COLOR[ACT_TYPE[key] || item.type] || TYPE_COLOR.aerobic }} aria-hidden="true" />;
}
const TYPE_COLOR = { aerobic: 'var(--aer)', strength: 'var(--str)', hiit: 'var(--hiit)', mobility: 'var(--rest)' };
const STATUS = {
  done: [CircleCheck, 'ok', 'Done'], changed: [CircleAlert, 'part', 'Did something different'], missed: [CircleX, 'miss', 'Missed'],
  pending: [CircleDashed, 'pend', 'To do today'], upcoming: [Circle, 'pend', 'Coming up'], not_planned: [Minus, 'pend', 'Not planned'],
};

// a rest day is always shown the same way, whatever the coach titled the row
const planName = (p) => (p.type === 'rest' ? 'Rest and Recovery' : p.title);

// the arrows on the week and month cards: back / forward, and a way back to now
function Nav({ onPrev, onNext, onNow, nowLabel }) {
  return (
    <span className="nav">
      {onNow && <button className="btn" onClick={onNow}>{nowLabel}</button>}
      <button className="arrow" onClick={onPrev} disabled={!onPrev} aria-label="Previous"><ChevronLeft size={18} /></button>
      <button className="arrow" onClick={onNext} disabled={!onNext} aria-label="Next"><ChevronRight size={18} /></button>
    </span>
  );
}

// ---------------------------------------------------------------- Today: four coloured tiles
function PlanTile({ today }) {
  const names = today.plan.filter((p) => p.type !== 'rest').map((p) => p.title);
  const rest = today.plan.length && !names.length;
  const done = today.actual.filter((a) => a.minutes >= 10 || a.type === 'strength');
  return (
    <div className="tile t-plan">
      <div className="lab"><Dumbbell size={15} />Today</div>
      <div className="val">{rest ? 'Rest and Recovery' : names.length ? names.join(' + ') : 'Nothing planned'}</div>
      <div className="sm">
        {today.status === 'done' && done.length ? `Done: ${done.map((a) => `${a.title} ${a.minutes ? `${a.minutes} min` : ''}`.trim()).join(', ')}` :
          today.status === 'changed' ? `Did ${done.map((a) => a.title).join(', ')} instead` :
          rest ? 'Recovery is part of the plan' : names.length ? 'Not done yet' : 'Ask the coach to plan the week'}
      </div>
    </div>
  );
}

function LoadTile({ load }) {
  if (!load.available) return <div className="tile t-load"><div className="lab"><TrendingUp size={15} />Training load</div><div className="sm">Not enough data yet</div></div>;
  const pos = Math.max(0, Math.min(1, ((load.ratio ?? 1) - 0.4) / 1.3)) * 100;
  const cut = [0.8, 1.2, 1.5].map((r) => ((r - 0.4) / 1.3) * 100);
  return (
    <div className="tile t-load">
      <div className="lab"><TrendingUp size={15} />Training load</div>
      <div>
        <div className="tri">
          <div><b>{num(load.fitness)}</b><small>Fitness</small></div>
          <div><b>{num(load.fatigue)}</b><small>Fatigue</small></div>
          <div><b>{load.form > 0 ? '+' : ''}{num(load.form)}</b><small>Form</small></div>
        </div>
        <div className="zone" style={{ background: `linear-gradient(90deg,#6bb8ff 0 ${cut[0]}%,#3fe0b0 ${cut[0]}% ${cut[1]}%,#ffd25e ${cut[1]}% ${cut[2]}%,#ff6b6b ${cut[2]}%)` }}><i style={{ left: `${pos}%` }} /></div>
        <div className="row"><span className="sm">Fatigue ÷ Fitness {load.ratio ?? '–'}</span><span className="pill">{load.verdict || '–'}{load.provisional ? ' (early)' : ''}</span></div>
      </div>
    </div>
  );
}

function RecoveryTile({ rec }) {
  if (!rec.available) return <div className="tile t-rec"><div className="lab"><HeartPulse size={15} />Recovery</div><div className="sm">No HRV yet</div></div>;
  const d = rec.hrv_delta_ms;
  return (
    <div className="tile t-rec">
      <div className="lab"><HeartPulse size={15} />Recovery</div>
      <div>
        <div className="val">HRV {num(rec.hrv_ms)} ms</div>
        <div className="sm">{d == null ? '' : `${num(Math.abs(d), 1)} ${d >= 0 ? 'above' : 'below'} your baseline · `}resting HR {num(rec.resting_hr)}</div>
      </div>
      <Sparkline values={rec.spark_hrv} />
    </div>
  );
}

function SleepTile({ sleep }) {
  if (!sleep.available) return <div className="tile t-sleep"><div className="lab"><Moon size={15} />Sleep</div><div className="sm">No sleep data yet</div></div>;
  const st = sleep.stages_min || {};
  return (
    <div className="tile t-sleep">
      <div className="lab"><Moon size={15} />Sleep<span style={{ textTransform: 'none', fontWeight: 600 }}> · night of {dayShort(sleep.night_of || sleep.date)}</span></div>
      <div className="row" style={{ justifyContent: 'flex-start', gap: 14 }}>
        <ScoreRing value={sleep.score} />
        <div><div className="val" style={{ fontSize: 22 }}>{hm(sleep.asleep_min)}</div><div className="sm">{clock(sleep.bed_at)} – {clock(sleep.wake_at)}</div></div>
      </div>
      <div className="sm">Deep {hm(st.deep)} · REM {hm(st.rem)} · efficiency {num(sleep.efficiency_pct, 0)}%</div>
    </div>
  );
}

// ---------------------------------------------------------------- This week
function WeekCard({ week, nav }) {
  const [sel, setSel] = useState(week.days.find((d) => d.is_today)?.date);
  const day = week.days.find((d) => d.date === sel);
  const icons = (items, fut) => items.length ? items.slice(0, 2).map((p, i) => <span key={i} title={planName(p)}><ActIcon item={p} /></span>) : <span className="none">–</span>;
  return (
    <div className="card">
      <h3><span>{week.is_current !== false ? 'This week' : 'Week'}<small>{dayShort(week.start)} – {dayShort(week.end)}</small></span>{nav}</h3>
      <div className="wk">
        <div />
        {week.days.map((d) => <div key={d.date} className="h">{d.weekday}</div>)}
        <div className="l">&nbsp;</div>
        {week.days.map((d) => <button key={d.date} className={`dn ${d.is_today ? 'is-today' : ''} ${d.is_future ? 'fut' : ''} ${sel === d.date ? 'sel' : ''}`} onClick={() => setSel(d.date)} aria-label={dayLong(d.date)}>{parseYmd(d.date).getDate()}</button>)}
        <div className="l">Planned</div>
        {week.days.map((d) => <button key={d.date} className={`pi ${d.is_future ? 'fut' : ''} ${d.planned.length ? '' : 'none'}`} onClick={() => setSel(d.date)} aria-label={`Planned ${d.planned.map(planName).join(', ') || 'nothing'}`}>{icons(d.planned)}</button>)}
        <div className="l">Progress</div>
        {week.days.map((d) => { const [Ic, cls] = STATUS[d.status] || STATUS.not_planned; return <div key={d.date} className={`st ${cls}`} title={STATUS[d.status]?.[2]}><Ic size={22} /></div>; })}
        <div className="l">Activity</div>
        {week.days.map((d) => <div key={d.date}>{d.rings ? <div className="ringtile"><Rings move={d.rings.move_pct} ex={d.rings.exercise_pct} stand={d.rings.stand_pct} /></div> : <div className="pi none">–</div>}</div>)}
      </div>
      {day && (
        <div className="daybox">
          <b>{dayLong(day.date)}</b> · {STATUS[day.status]?.[2]}
          <div>Planned: {day.planned.length ? day.planned.map(planName).join(', ') : 'Nothing planned'}</div>
          <div>Done: {day.actual.length ? day.actual.map((a) => `${a.title}${a.minutes ? ` (${a.minutes} min)` : ''}`).join(', ') : day.is_future ? '–' : 'nothing logged'}</div>
          {day.rings && <div className="note">Move {num(day.rings.move_kcal)} / {week.ring_goals.move_kcal} kcal · Exercise {day.rings.exercise_min} / {week.ring_goals.exercise_min} min · Stand {day.rings.stand_hours} / {week.ring_goals.stand_hours} h</div>}
        </div>
      )}
    </div>
  );
}

// Moves between weeks: the current one comes with /home, any other is fetched (null means this week)
function Week({ week: cur }) {
  const [start, setStart] = useState(null);
  const r = useGet(start ? `/week?start=${start}` : null);
  const view = !start ? cur : r.data && r.data.start === start ? r.data : null;
  const b = cur.bounds;
  const at = view ? view.start : start;
  const go = (n) => { const s = addDays(at, 7 * n); setStart(s === cur.start ? null : s); };
  const nav = b && <Nav onPrev={at > b.first ? () => go(-1) : null} onNext={at < b.last ? () => go(1) : null} onNow={start ? () => setStart(null) : null} nowLabel="This week" />;
  if (view) return <WeekCard key={view.start} week={view} nav={nav} />;
  return (
    <div className="card">
      <h3><span>Week<small>{dayShort(start)} – {dayShort(addDays(start, 6))}</small></span>{nav}</h3>
      {r.error ? <div className="empty">{r.error}</div> : <div className="skel" style={{ height: 150 }} />}
    </div>
  );
}

// ---------------------------------------------------------------- Coach notes: plain bullets
function Coach({ coach }) {
  const items = [...coach.flags.map((f) => ({ id: `f${f.id}`, flag: true, title: f.title, text: [f.summary, f.body_area && `Area: ${f.body_area}`].filter(Boolean).join(' · ') })),
    ...coach.notes.map((n) => ({ id: n.id, title: n.title, text: n.summary, next: n.next_step }))];
  return (
    <div className="card">
      <h3>Coach notes</h3>
      {!items.length ? <div className="empty">Nothing saved yet. Your coach adds notes here after a review.</div> : (
        <ul className="bul">
          {items.map((n) => (
            <li key={n.id} className={n.flag ? 'flag' : ''}>
              <div><b>{n.flag && <TriangleAlert size={13} style={{ verticalAlign: '-1px', marginRight: 4, color: 'var(--warn)' }} />}{n.title}</b>
                {n.text && <span className="note" style={{ display: 'block' }}>{n.text}</span>}
                {n.next && <span className="note" style={{ display: 'block' }}>Next: {n.next}</span>}</div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- This month
function MonthCard({ month, assessment, nav }) {
  const a = assessment; const mix = month.mix; const ps = month.plan_summary;
  const [y, m] = month.month.split('-').map(Number);
  const cells = [...Array(month.first_weekday).fill(null), ...month.days];
  return (
    <div className="card">
      <h3><span>{month.is_current !== false ? `This month · ${monthName(m - 1)}` : `${monthName(m - 1)} ${y}`}</span><span><Pill tone="acc">{ps.done} of {ps.planned_days} planned done</Pill>{nav}</span></h3>
      <div className="cols c2">
        <div>
          <div className="cal">
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x, i) => <div key={i} className="hd">{x}</div>)}
            {cells.map((d, i) => d ? (
              <div key={d.date} className={`d ${d.is_today ? 'is-today' : ''} ${d.is_future ? 'fut' : ''}`} title={`${dayLong(d.date)}: ${d.actual.map((x) => x.title).join(', ') || d.planned.map(planName).join(', ') || 'nothing'}`}>
                <span>{parseYmd(d.date).getDate()}</span>
                <div className="m">
                  {d.actual.filter((x) => x.type !== 'mobility').slice(0, 2).map((x, k) => <i key={k} style={{ background: TYPE_COLOR[x.type] }} />)}
                  {d.is_future && d.planned.filter((p) => p.type !== 'rest').slice(0, 1).map((p, k) => <i key={k} className="plan" style={{ color: TYPE_COLOR[p.type] }} />)}
                </div>
              </div>
            ) : <div key={`o${i}`} className="d off" />)}
          </div>
          <div className="legend">{['aerobic', 'strength', 'hiit'].map((t) => <span key={t}><span className="dot" style={{ background: TYPE_COLOR[t] }} />{TYPE_LABEL[t]}</span>)}</div>
        </div>
        <div>
          <div className="row" style={{ justifyContent: 'flex-start', gap: 14 }}>
            <Donut size={130} parts={mix.parts.map((p) => ({ name: p.type, value: p.minutes, color: TYPE_COLOR[p.type] }))} center={mix.total_minutes ? `${Math.round(mix.total_minutes / 60)}h` : ''} />
            <div style={{ fontSize: 12.5 }}>{mix.parts.map((p) => <div key={p.type}><span className="dot" style={{ background: TYPE_COLOR[p.type] }} />{TYPE_LABEL[p.type]} {p.pct}% <span className="note">of {p.plan_pct}% planned</span></div>)}
              <div className="note">Minutes this month by type</div></div>
          </div>
          <p className="sub" style={{ marginTop: 16 }}>Monthly assessment {a.monthly_due ? <Pill tone="warn">due by {dayShort(a.period_end)}</Pill> : <Pill tone="good">done this month</Pill>}</p>
          {a.benchmarks.length ? (
            <table><thead><tr><th>Benchmark</th><th className="r">First</th><th className="r">Latest</th></tr></thead>
              <tbody>{a.benchmarks.map((b) => { const t = b.unit === 'seconds'; const f = (v) => (t ? mmss(v) : num(v, 1)); return <tr key={b.key}><td>{b.label}</td><td className="r">{f(b.first_value)}</td><td className="r"><b>{f(b.latest_value)}</b></td></tr>; })}</tbody></table>
          ) : <div className="note">No results yet. Your coach asks the questions in chat, then saves them here.</div>}
        </div>
      </div>
    </div>
  );
}

// Moves between months: the current one comes with /home. The monthly assessment box always shows the current month.
function Month({ month: cur }) {
  const [key, setKey] = useState(null);
  const r = useGet(key ? `/month?month=${key}` : null);
  const view = !key ? cur : r.data && r.data.month === key ? r.data : null;
  const b = cur.bounds;
  const at = view ? view.month : key;
  const go = (n) => { const [y, m] = at.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; setKey(k === cur.month ? null : k); };
  const nav = b && <Nav onPrev={at > b.first ? () => go(-1) : null} onNext={at < b.last ? () => go(1) : null} onNow={key ? () => setKey(null) : null} nowLabel="This month" />;
  if (view) return <MonthCard month={view} assessment={cur.assessment} nav={nav} />;
  const [y, m] = key.split('-').map(Number);
  return (
    <div className="card">
      <h3><span>{monthName(m - 1)} {y}</span>{nav}</h3>
      {r.error ? <div className="empty">{r.error}</div> : <div className="skel" style={{ height: 220 }} />}
    </div>
  );
}

// ---------------------------------------------------------------- Trends side panel
const RANGES = ['7D', '30D', '3M', '6M', '1Y'];
const CHIPS = [['fitness', 'Fitness'], ['hrv', 'HRV'], ['rhr', 'Resting HR'], ['vo2', 'VO2 max'], ['sleep', 'Sleep'], ['weight', 'Weight'], ['body_fat', 'Body fat']];
const GOOD = { hrv: 1, rhr: -1, vo2: 1, sleep: 1, weight: -1, body_fat: -1 };

function Trends() {
  const [range, setRange] = useState('30D');
  const [on, setOn] = useState(['fitness', 'hrv', 'rhr', 'weight']);
  const [goals, setGoals] = useState(false);
  const { data, error, loading } = useGet(`/trends?range=${range}`);
  const toggle = (k) => setOn((o) => (o.includes(k) ? o.filter((x) => x !== k) : [...o, k]));
  const cards = useMemo(() => (data ? CHIPS.filter(([k]) => on.includes(k) && data.metrics[k]).map(([k]) => [k, data.metrics[k]]) : []), [data, on]);
  return (
    <aside className="card sidebar">
      <h3>Trends</h3>
      <Seg options={RANGES} value={range} onChange={setRange} />
      <div className="chips">{CHIPS.map(([k, l]) => <button key={k} className={on.includes(k) ? 'on' : ''} onClick={() => toggle(k)}>{l}</button>)}</div>
      {loading && !data && <div className="skel" />}
      {error && !data && <div className="err">{error}</div>}
      {cards.map(([k, m]) => {
        if (k === 'fitness') {
          const p = m.points; const l = p[p.length - 1];
          return (
            <div key={k} className="tcard">
              <div className="t"><span>{m.label}</span><b>{l ? `${num(l.fitness)} / ${num(l.fatigue)} / ${l.form > 0 ? '+' : ''}${num(l.form)}` : '–'}</b></div>
              <LineChart height={96} series={[{ name: 'Fitness', color: 'var(--c-fit)', points: p.map((x) => ({ d: x.d, v: x.fitness })) }, { name: 'Fatigue', color: 'var(--c-fat)', points: p.map((x) => ({ d: x.d, v: x.fatigue })) }, { name: 'Form', color: 'var(--c-form)', dashed: true, points: p.map((x) => ({ d: x.d, v: x.form })) }]} />
              <div className="legend" style={{ marginTop: 4 }}><span><span className="dot" style={{ background: 'var(--c-fit)' }} />Fitness</span><span><span className="dot" style={{ background: 'var(--c-fat)' }} />Fatigue</span><span><span className="dot" style={{ background: 'var(--c-form)' }} />Form</span></div>
              {m.provisional && <div className="note">Fitness is still warming up (needs 42 days).</div>}
            </div>
          );
        }
        const p = m.points; const l = p[p.length - 1]; const first = p[0];
        const diff = l && first ? l.v - first.v : null; const dir = diff == null || Math.abs(diff) < 0.05 ? 'flat' : diff > 0 ? 'up' : 'down';
        const good = GOOD[k] && dir !== 'flat' ? (GOOD[k] > 0) === (dir === 'up') : null;
        return (
          <div key={k} className="tcard">
            <div className="t"><span>{m.label}</span><b>{l ? `${num(l.v, 1)}${m.unit === '%' ? '%' : ''} ${m.unit && m.unit !== '%' ? m.unit : ''}` : '–'}</b></div>
            <LineChart height={86} baseline={m.baseline} goal={goals ? m.goal : null} series={[{ name: m.label, color: 'var(--accent)', points: p }]} />
            <div className="t" style={{ marginTop: 2 }}>
              <span className="dl" style={{ color: good == null ? 'var(--mute)' : good ? 'var(--good)' : 'var(--bad)' }}>{diff == null ? '' : `${diff > 0 ? '▲' : diff < 0 ? '▼' : '•'} ${num(Math.abs(diff), 1)} over ${range}`}</span>
              <span>{m.baseline != null ? `baseline ${num(m.baseline, 1)}` : ''}</span>
            </div>
          </div>
        );
      })}
      {!cards.length && !loading && <div className="empty">Pick a metric above.</div>}
      <div className="row"><span className="note">Dashed line = your own baseline.</span>
        <button className={`chips`} style={{ margin: 0 }} onClick={() => setGoals((g) => !g)}><span className={goals ? 'on' : ''} style={{ font: '700 11px var(--sans)', border: '1px solid var(--line)', borderRadius: 20, padding: '3px 10px', background: goals ? 'var(--accent)' : 'var(--chip)', color: goals ? '#fff' : 'var(--mute)' }}>Show goals</span></button></div>
    </aside>
  );
}

// ---------------------------------------------------------------- the screen
function greeting() { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; }

function nudge(week) {
  const planned = week.days.filter((d) => d.planned.some((p) => p.type !== 'rest'));
  const done = planned.filter((d) => d.status === 'done').length;
  const left = planned.filter((d) => d.status === 'pending' || d.status === 'upcoming').length;
  if (!planned.length) return null;
  if (done === planned.length) return 'Every planned session this week is done. Well earned.';
  if (!done && left === planned.length) return `${planned.length} sessions planned this week. You've got this.`;
  return `${done} of ${planned.length} planned sessions done this week${left ? `, ${left} to go` : ''}. Keep going.`;
}

export default function Home() {
  const { data, error, loading, stale, cachedAt, reload } = useGet('/home');
  const stalest = data && data.freshness.some((f) => f.is_stale);
  return (
    <>
      <TopBar title="Home" onRefresh={reload} loading={loading}
        note={data && <span className={`fresh ${stalest ? 'bad' : ''}`}><b>{stalest ? 'Some data is stale' : 'All sources fresh'}</b> · as of {clock(data.as_of)}</span>} />
      <StateBanner error={error} stale={stale} cachedAt={cachedAt} data={data} />
      {!data && loading && <Skeleton />}
      {data && (
        <>
          <p style={{ margin: '0 0 12px', color: 'var(--mute)' }}><b style={{ color: 'var(--ink)', fontFamily: 'var(--slab)' }}>{greeting()}, Chandra.</b> {nudge(data.week)}</p>
          <div className="tiles">
            <PlanTile today={data.today} />
            <LoadTile load={data.today.load} />
            <RecoveryTile rec={data.today.recovery} />
            <SleepTile sleep={data.today.sleep} />
          </div>
          <div className="home">
            <div className="stack">
              <Week week={data.week} />
              <Coach coach={data.coach} />
              <Month month={data.month} />
            </div>
            <Trends />
          </div>
        </>
      )}
    </>
  );
}
