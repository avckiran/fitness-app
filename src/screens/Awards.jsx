import { Award, Dumbbell, Flame, Footprints, HeartPulse, Lock, Medal, Trophy, Waves, Zap } from 'lucide-react';
import { useGet } from '../api.js';
import TopBar from '../components/TopBar.jsx';
import Medallion, { PIECES } from '../components/Medallion.jsx';
import { RecordPlaque, WeekPlaque } from '../components/Plaque.jsx';
import { Pill, Skeleton, StateBanner } from '../components/Common.jsx';
import { dayShort, lb, mi, mmss, num, pace } from '../lib/format.js';

const BADGE_ICON = { first_session: Zap, strength_10: Dumbbell, strength_50: Dumbbell, zone2_week_100: HeartPulse, row_1000m: Waves, run_1_mile: Footprints, comeback: Flame };
const BADGE_COLOR = ['var(--b1)', 'var(--b2)', 'var(--b3)', 'var(--b4)', 'var(--b5)'];
const PIECE_VAR = { aerobic: 'var(--aer)', strength: 'var(--str)', hiit: 'var(--hiit)' };
const short = (n) => n.replace(/\s*\(.*\)\s*$/, '');

function MedalCard({ m }) {
  return (
    <div className="card">
      <h3><span><Medal size={18} /> {m.name} medal</span><Pill tone={m.complete ? 'good' : 'acc'}>{m.complete ? 'Complete' : `Week ${m.current_week} of ${m.weeks}`}</Pill></h3>
      <div className="medal-wrap">
        <Medallion medal={m} />
        <div>
          <p style={{ marginTop: 0 }} className="sm">Each piece lights up when you hit its goal in {m.weeks_needed} of {m.weeks} weeks. Fill the slice of a week by doing its workouts. All three pieces make the gold medal.</p>
          {m.pieces.map((p) => {
            const P = PIECES.find((x) => x.key === p.key); const Icon = P.Icon;
            return (
              <div key={p.key} className="pieceRow" style={{ opacity: p.earned ? 1 : 0.85 }}>
                <div className="row"><b><Icon size={15} style={{ verticalAlign: '-2px', color: p.earned ? PIECE_VAR[p.key] : 'var(--mute)' }} /> {p.label}</b><span className="note">{p.weeks_hit} of {p.weeks_needed} weeks{p.earned ? ' · earned' : ''}</span></div>
                <div className="note">{p.goal}</div>
                <div className="pbar">{p.weeks.map((w) => <i key={w.week} title={`Week ${w.week}: ${num(w.value)} of ${num(w.target)}`} className={w.hit ? 'hit' : w.open ? 'open' : ''} style={{ '--c': PIECE_VAR[p.key], '--f': `${Math.round(w.fill * 100)}%` }} />)}</div>
              </div>
            );
          })}
          {m.targets_are_defaults && <div className="note">Weekly targets are starting values. Ask your coach to set your own.</div>}
        </div>
      </div>
    </div>
  );
}

function Plaques({ list }) {
  return (
    <div className="card">
      <h3>Week plaques<small>Bronze 50% · Silver 80% · Gold 100% of planned sessions</small></h3>
      <div className="plaques">
        {list.map((w) => (
          <div key={w.week} className="plq">
            <WeekPlaque week={w.week} tier={w.tier} state={w.state} pct={w.pct} noPlan={w.no_plan} />
            Week {w.week}
            <small>{w.state === 'future' ? 'to come' : w.no_plan ? 'no plan' : `${w.done} of ${w.planned}${w.state === 'open' ? ' so far' : ''}`}</small>
          </div>
        ))}
      </div>
    </div>
  );
}

function ThisWeek({ list, streak }) {
  return (
    <div className="card">
      <h3><span><Trophy size={18} /> New records this week</span>{streak?.current_streak_weeks > 0 && <Pill tone="acc">{streak.current_streak_weeks} week streak</Pill>}</h3>
      {!list.length ? <div className="empty">No new records yet this week. Beat a previous best and a gold plaque appears here.</div> : (
        <div className="recs">
          {list.map((r) => {
            const beat = r.beat || []; const e = beat.includes('e1rm'); const w = beat.includes('weight') || beat.includes('top_weight');
            return <RecordPlaque key={r.exercise + r.on_date} exercise={r.exercise} text={e ? `${lb(r.new_e1rm_lb)} est. 1RM` : `${lb(r.new_top_weight_lb)} top`} delta={e && r.delta_e1rm_lb ? `+${num(r.delta_e1rm_lb, 1)} lb` : w ? `was ${lb(r.previous_top_weight_lb)}` : ''} />;
          })}
        </div>
      )}
    </div>
  );
}

function Records({ rec }) {
  const a = rec.aerobic || {};
  const rowSec = a.row_1000m?.seconds ?? a.row_1000m?.time_s;
  const rows = [
    ['Longest Zone 2 session', a.longest_zone2 && `${a.longest_zone2.minutes ?? a.longest_zone2.zone2_min} min`, a.longest_zone2?.on_date],
    ['Longest run', a.longest_run && mi(a.longest_run.distance_mi), a.longest_run?.on_date],
    ['Fastest run pace', a.fastest_run_pace && `${pace(a.fastest_run_pace.pace_min_per_mi)}${a.fastest_run_pace.distance_mi ? ` over ${mi(a.fastest_run_pace.distance_mi)}` : ''}`, a.fastest_run_pace?.on_date],
    ['Best 1000 m row', rowSec && mmss(rowSec), a.row_1000m?.on_date],
  ];
  return (
    <div className="cols c2">
      <div className="card">
        <h3><span><Dumbbell size={18} /> Strength records</span></h3>
        {!rec.strength.length ? <div className="empty">Records appear after your first lifts.</div> : (
          <div className="scroll"><table><thead><tr><th>Lift</th><th className="r">Est. 1RM</th><th className="r">Top weight</th><th className="r">Last</th></tr></thead>
            <tbody>{rec.strength.map((s) => <tr key={s.exercise}><td>{short(s.exercise)}</td><td className="r"><b>{lb(s.e1rm_lb)}</b></td><td className="r">{lb(s.top_weight_lb)}</td><td className="r">{dayShort(s.on_date)}</td></tr>)}</tbody></table></div>
        )}
      </div>
      <div className="card">
        <h3><span><HeartPulse size={18} /> Aerobic records</span></h3>
        <table><thead><tr><th>Record</th><th className="r">Best</th><th className="r">When</th></tr></thead>
          <tbody>{rows.map(([n, v, d]) => <tr key={n}><td>{n}</td><td className="r"><b>{v || '–'}</b></td><td className="r">{v && d ? dayShort(d) : ''}</td></tr>)}</tbody></table>
        {rec.streak?.longest_streak_weeks > 0 && <div className="note" style={{ marginTop: 10 }}>Longest streak of weeks with a new record: {rec.streak.longest_streak_weeks}</div>}
      </div>
    </div>
  );
}

function Milestones({ list }) {
  return (
    <div className="card">
      <h3><span><Award size={18} /> Milestones</span><small>{list.filter((b) => b.earned).length} of {list.length}</small></h3>
      <div className="grid4 badges">
        {list.map((b, i) => {
          const Icon = BADGE_ICON[b.key] || Award;
          return (
            <div key={b.key} className={`badge ${b.earned ? '' : 'lock'}`} title={b.how}>
              <div className="b" style={{ background: b.earned ? BADGE_COLOR[i % BADGE_COLOR.length] : 'var(--rest)' }}>{b.earned ? <Icon size={22} /> : <Lock size={20} />}</div>
              {b.title}<small>{b.earned ? dayShort(b.earned_on) : b.how}</small>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Awards() {
  const { data, error, loading, stale, cachedAt, reload } = useGet('/awards');
  return (
    <>
      <TopBar title="Awards" onRefresh={reload} loading={loading} />
      <StateBanner error={error} stale={stale} cachedAt={cachedAt} data={data} />
      {!data && loading && <Skeleton />}
      {data && (
        <div className="stack">
          <MedalCard m={data.medallion} />
          <Plaques list={data.week_plaques} />
          <ThisWeek list={data.records.this_week} streak={data.records.streak} />
          <Records rec={data.records} />
          <Milestones list={data.badges} />
        </div>
      )}
    </>
  );
}
