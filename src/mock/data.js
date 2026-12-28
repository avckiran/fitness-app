// Sample data in the exact shape of the home server API, built around today's date so every screen has something to show.
// It is invented: nothing here comes from a real person. Used when VITE_API_URL is empty or with `npm run dev:mock`.
import { ymd, addDays, parseYmd } from '../lib/format.js';

let seed = 7;
const rand = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const between = (a, b) => a + rand() * (b - a);
const r1 = (v) => Math.round(v * 10) / 10;
const r2 = (v) => Math.round(v * 100) / 100;

const TODAY = ymd(new Date());
const dow = (s) => parseYmd(s).getDay();
const monday = (s) => addDays(s, -((dow(s) + 6) % 7));
const PROGRAM_START = addDays(monday(TODAY), -49); // today is in week 8 of 10
const HORIZON = { id: 'h1', name: 'Horizon 1', start: PROGRAM_START, weeks: 10, weeks_needed: 8, targets: { zone2_min_per_week: 90, strength_sessions_per_week: 3, hiit_sessions_per_week: 1 } };

// ---------------------------------------------------------------- the weekly pattern and what "happened"
const PATTERN = { 1: ['strength', 'Lower Body'], 2: ['walk', 'Zone 2 Walk'], 3: ['strength', 'Upper Body'], 4: ['hiit', 'HIIT Intervals'], 5: ['elliptical', 'Zone 2 Elliptical'], 6: ['strength', 'Full Body'], 0: ['rest', 'Rest and Recovery'] };
const TYPE_OF = { strength: 'strength', hiit: 'hiit', rest: 'rest', mobility: 'mobility' };
const typeOf = (c) => TYPE_OF[c] || 'aerobic';
const WORKOUT = { walk: 'Outdoor Walking', elliptical: 'Elliptical', run: 'Indoor Running', row: 'Rowing', cycle: 'Outdoor Cycling', hiit: 'HIIT', strength: 'Strength Training' };

function makeSession(date, cls, title) {
  const minutes = cls === 'strength' ? between(48, 62) : cls === 'hiit' ? between(26, 32) : cls === 'row' ? between(14, 24) : between(32, 55);
  const z = cls === 'strength' ? [20, 10, 4, 1, 0] : cls === 'hiit' ? [4, 5, 8, 9, 4] : cls === 'run' || cls === 'row' ? [3, 8, 12, 6, 2] : [3, 24, 8, 1, 0];
  const f = minutes / z.reduce((a, b) => a + b, 0);
  const zone_min = z.map((v) => r1(v * f * between(0.85, 1.15)));
  const hr_avg = cls === 'strength' ? between(108, 122) : cls === 'hiit' ? between(150, 166) : between(136, 152);
  return {
    date, activity_class: cls, title: title || WORKOUT[cls], minutes: r1(minutes), zone_min,
    hr_min: Math.round(hr_avg - between(28, 40)), hr_avg: Math.round(hr_avg), hr_max: Math.round(hr_avg + between(14, 30)),
    distance_mi: ['walk', 'run', 'cycle', 'elliptical'].includes(cls) ? r2(minutes / (cls === 'run' ? 10.5 : cls === 'cycle' ? 4 : 17)) : cls === 'row' ? r2(minutes * 0.045) : null,
    trimp: r1(minutes * (cls === 'hiit' ? 2.6 : cls === 'strength' ? 0.95 : 0.75) * between(0.9, 1.1)),
  };
}

const sessions = []; // everything that "happened"
const plans = {};    // date -> planned items
for (let i = 200; i >= 0; i--) {
  const d = addDays(TODAY, -i);
  const inProgram = d >= PROGRAM_START;
  const [cls, title] = PATTERN[dow(d)];
  if (inProgram) plans[d] = [{ id: `p-${d}`, cls, title }];
  if (d > TODAY) continue;
  const skip = inProgram ? rand() < 0.1 : rand() < 0.55;
  if (!inProgram) { if (!skip && rand() < 0.7) sessions.push(makeSession(d, rand() < 0.75 ? 'walk' : 'elliptical')); continue; }
  if (cls === 'rest') { if (rand() < 0.25) sessions.push(makeSession(d, 'walk', 'Easy Walk')); continue; }
  if (d === TODAY) continue; // today is still to do
  if (skip) continue;
  const swap = rand() < 0.07 ? (cls === 'walk' ? 'elliptical' : 'walk') : null;
  const c = cls === 'elliptical' && rand() < 0.2 ? 'run' : cls === 'walk' && rand() < 0.15 ? 'row' : swap || cls;
  sessions.push(makeSession(d, c, c === cls ? title : undefined));
  if (c === 'strength') sessions.push(makeSession(d, 'mobility', 'Cooldown'));
}
for (let i = 0; i < 14; i++) plans[addDays(TODAY, i + 1)] = plans[addDays(TODAY, i + 1)] || ((d) => (dow(d) in PATTERN && d >= PROGRAM_START ? [{ id: `p-${d}`, cls: PATTERN[dow(d)][0], title: PATTERN[dow(d)][1] }] : []))(addDays(TODAY, i + 1));
sessions.forEach((s, i) => { s.key = `A:mock-${i}`; });
sessions.sort((a, b) => (a.date < b.date ? -1 : 1));

const actualOn = (d) => sessions.filter((s) => s.date === d).map((s) => ({ session_key: s.key, type: typeOf(s.activity_class), activity_class: s.activity_class, title: s.title, minutes: Math.round(s.minutes) }));
const plannedOn = (d) => (plans[d] || []).map((p) => ({ id: p.id, type: typeOf(p.cls), kind: p.cls === 'strength' ? 'strength' : p.cls === 'rest' ? 'rest' : 'cardio', title: p.title, status: 'approved', intent: null }));

function dayStatus(planned, actual, date) {
  const work = planned.filter((p) => p.type !== 'rest');
  const future = date > TODAY;
  if (!planned.length) return 'not_planned';
  if (!work.length) return future ? 'upcoming' : actual.some((a) => a.type === 'strength' || a.type === 'hiit') ? 'changed' : date === TODAY ? 'pending' : 'done';
  if (work.every((p) => actual.some((a) => a.type === p.type))) return 'done';
  if (actual.some((a) => a.minutes >= 10)) return 'changed';
  return future ? 'upcoming' : date === TODAY ? 'pending' : 'missed';
}

function dayObj(d) {
  const planned = plannedOn(d);
  const actual = actualOn(d);
  const rings = d <= TODAY ? { move_kcal: Math.round(between(380, 760)), exercise_min: Math.round(between(18, 62)), stand_hours: Math.round(between(8, 14)) } : null;
  if (rings) { rings.move_pct = r2(rings.move_kcal / 540); rings.exercise_pct = r2(rings.exercise_min / 30); rings.stand_pct = r2(rings.stand_hours / 12); }
  return {
    date: d, weekday: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dow(d)], is_today: d === TODAY, is_future: d > TODAY, planned, actual,
    status: dayStatus(planned, actual, d), checked: actual.some((a) => a.type === 'strength' || a.minutes >= 10), rings,
  };
}

// ---------------------------------------------------------------- load, recovery, body series
const dailyLoad = {};
sessions.forEach((s) => { dailyLoad[s.date] = (dailyLoad[s.date] || 0) + s.trimp; });
const loadSeries = (() => {
  let c = 12; let a = 12; const out = [];
  for (let i = 200; i >= 0; i--) {
    const d = addDays(TODAY, -i); const l = dailyLoad[d] || 0;
    c += (l - c) * (1 - Math.exp(-1 / 42)); a += (l - a) * (1 - Math.exp(-1 / 7));
    out.push({ d, load: r1(l), fitness: r1(c), fatigue: r1(a), form: r1(c - a) });
  }
  return out;
})();

const hrvAll = []; const rhrAll = []; const sleepAll = []; const weightAll = []; const fatAll = []; const vo2All = [];
for (let i = 400; i >= 0; i--) {
  const d = addDays(TODAY, -i); const w = 400 - i;
  if (rand() > 0.07) hrvAll.push({ d, v: r1(44 + 8 * Math.sin(w / 9) + w * 0.012 + between(-5, 5)) });
  if (rand() > 0.05) rhrAll.push({ d, v: Math.round(62 - w * 0.012 + 3 * Math.sin(w / 11) + between(-2, 2)) });
  if (rand() > 0.06) sleepAll.push({ d, v: r1(Math.min(98, 90 + 3 * Math.sin(w / 7) + between(-4, 4))) });
  if (i < 120 && rand() > 0.15) weightAll.push({ d, v: r1(204 - (120 - i) * 0.07 + between(-0.8, 0.8)) });
  if (i < 120 && i % 3 === 0) fatAll.push({ d, v: r1(26.5 - (120 - i) * 0.018 + between(-0.3, 0.3)) });
  if (i % 6 === 0) vo2All.push({ d, v: r1(33 + w * 0.012 + between(-0.5, 0.5)) });
}
const mean = (a) => a.reduce((s, x) => s + x.v, 0) / (a.length || 1);
const last = (a) => a[a.length - 1];

// ---------------------------------------------------------------- lifts
const WORKOUTS = { Lower: ['Squat (Barbell)', 'Romanian Deadlift (Barbell)', 'Leg Press (Machine)', 'Walking Lunge (Dumbbell)', 'Standing Calf Raise (Machine)'],
  Upper: ['Bench Press (Barbell)', 'Seated Cable Row - V Grip (Cable)', 'Seated Shoulder Press (Machine)', 'Lat Pulldown (Cable)', 'Triceps Pushdown', 'Bicep Curl (Dumbbell)'],
  Full: ['Deadlift (Barbell)', 'Incline Bench Press (Dumbbell)', 'Goblet Squat'] };
const BASE_W = { 'Squat (Barbell)': 85, 'Romanian Deadlift (Barbell)': 95, 'Leg Press (Machine)': 140, 'Walking Lunge (Dumbbell)': 25, 'Standing Calf Raise (Machine)': 90, 'Bench Press (Barbell)': 75, 'Seated Cable Row - V Grip (Cable)': 90,
  'Seated Shoulder Press (Machine)': 70, 'Lat Pulldown (Cable)': 85, 'Triceps Pushdown': 35, 'Bicep Curl (Dumbbell)': 20, 'Deadlift (Barbell)': 115, 'Incline Bench Press (Dumbbell)': 30, 'Goblet Squat': 40 };
const lifts = {};
Object.entries(WORKOUTS).forEach(([kind, names]) => {
  const days = sessions.filter((s) => s.activity_class === 'strength' && s.title === `${kind} Body`).map((s) => s.date);
  names.forEach((n) => {
    let w = BASE_W[n];
    lifts[n] = days.map((date, i) => {
      if (i && i % 2 === 0) w += n.includes('Dumbbell') || n.includes('Triceps') ? 2.5 : 5;
      const reps = 10 - (i % 2); const e = w * (1 + reps / 30);
      return { date, top_weight_lb: w, e1rm_lb: r1(e), volume_lb: Math.round(w * reps * 3), working_sets: 3 };
    });
  });
});
function liftPoints(name) {
  const rows = lifts[name] || [];
  let bestE = null; let bestW = null;
  return rows.map((r) => {
    const rec = (bestE != null && r.e1rm_lb > bestE) || (bestW != null && r.top_weight_lb > bestW);
    bestE = Math.max(bestE ?? 0, r.e1rm_lb); bestW = Math.max(bestW ?? 0, r.top_weight_lb);
    return { ...r, is_record: rec };
  });
}
const liftList = Object.keys(lifts).map((n) => { const p = lifts[n]; return { exercise: n, sessions: p.length, last_date: last(p)?.date, best_e1rm_lb: Math.max(...p.map((x) => x.e1rm_lb)), best_weight_lb: Math.max(...p.map((x) => x.top_weight_lb)) }; })
  .filter((l) => l.sessions).sort((a, b) => (a.last_date < b.last_date ? 1 : a.last_date > b.last_date ? -1 : b.sessions - a.sessions));

// ---------------------------------------------------------------- the API
const wkStart = monday;
const AEROBIC = ['walk', 'run', 'row', 'hike', 'cycle', 'elliptical', 'swim', 'stairs'];

function monthObj(key) {
  const first = `${key}-01`;
  const monthDays = []; for (let d = first; d.slice(0, 7) === key; d = addDays(d, 1)) monthDays.push(dayObj(d));
  const cnt = monthDays.filter((d) => !d.is_future && d.planned.some((p) => p.type !== 'rest'));
  const mins = { aerobic: 0, strength: 0, hiit: 0 };
  sessions.filter((s) => s.date.slice(0, 7) === key && s.activity_class !== 'mobility').forEach((s) => { mins[typeOf(s.activity_class)] += s.minutes; });
  const total = Object.values(mins).reduce((a, b) => a + b, 0);
  const plan = { aerobic: 50, strength: 35, hiit: 15 };
  const bench = (key, label, unit, dir, first_v, latest_v, st) => ({ key, label, unit, direction: dir, hyrox_station: st, first_on: addDays(TODAY, -63), first_value: first_v, latest_on: addDays(TODAY, -32), latest_value: latest_v, change: r1(latest_v - first_v), improvement: dir === 'lower_better' ? r1(first_v - latest_v) : r1(latest_v - first_v), results: 2 });
  return {
    month: key, is_current: key === TODAY.slice(0, 7), bounds: { first: PROGRAM_START.slice(0, 7), last: TODAY.slice(0, 7) },
    first_weekday: (dow(first) + 6) % 7, days: monthDays,
      plan_summary: { planned_days: cnt.length, done: cnt.filter((d) => d.status === 'done').length, changed: cnt.filter((d) => d.status === 'changed').length, missed: cnt.filter((d) => d.status === 'missed').length },
      mix: { total_minutes: Math.round(total), parts: Object.keys(mins).map((k) => ({ type: k, minutes: Math.round(mins[k]), pct: total ? Math.round((100 * mins[k]) / total) : 0, plan_pct: plan[k] })), targets_are_placeholders: true },
      assessment: { monthly_due: false, period_end: addDays(first, 30), benchmarks: [bench('row_1000m_s', '1000 m row time', 'seconds', 'lower_better', 292, 276, 'rowing'), bench('run_2km_s', '2 km run time', 'seconds', 'lower_better', 1005, 948, 'running'), bench('wall_ball_unbroken', 'Wall balls unbroken', 'reps', 'higher_better', 14, 22, 'wall_balls')] } 
  };
}

function weekObj(start) {
  const s = monday(start);
  return { start: s, end: addDays(s, 6), is_current: s === monday(TODAY), bounds: { first: monday(PROGRAM_START), last: monday(TODAY) },
    ring_goals: { move_kcal: 540, exercise_min: 30, stand_hours: 12 }, days: Array.from({ length: 7 }, (_, i) => dayObj(addDays(s, i))) };
}

function home() {
  const t = dayObj(TODAY);
  const ll = last(loadSeries); const ratio = r2(ll.fatigue / ll.fitness);
  const verdict = ratio < 0.8 ? ['under', 'Under-training'] : ratio < 1.2 ? ['building', 'Building'] : ratio < 1.5 ? ['pushing', 'Pushing'] : ['over', 'Overreaching'];
  const wake = new Date(); wake.setHours(6, 41, 0, 0); const bed = new Date(wake.getTime() - 7.6 * 3600000);
  const hrv = last(hrvAll); const hb = mean(hrvAll.slice(-28));
  return {
    as_of: new Date().toISOString(), date: TODAY,
    today: { plan: t.planned, actual: t.actual, status: t.status,
      sleep: { available: true, date: TODAY, night_of: addDays(TODAY, -1), is_today: true, score: 91, efficiency_pct: 91.4, asleep_min: 459, in_bed_min: 502, stages_min: { rem: 104, core: 262, deep: 93, awake: 43 }, bed_at: bed.toISOString(), wake_at: wake.toISOString(), wake_count: 3 },
      load: { available: true, date: TODAY, fitness: ll.fitness, fatigue: ll.fatigue, form: ll.form, today_load: ll.load, ratio, verdict_key: verdict[0], verdict: verdict[1], provisional: false, days_of_data: 200, note: null },
      recovery: { available: true, date: TODAY, hrv_ms: hrv.v, hrv_baseline_ms: r1(hb), hrv_delta_ms: r1(hrv.v - hb), resting_hr: last(rhrAll).v, resting_hr_baseline: r1(mean(rhrAll.slice(-28))), spark_hrv: hrvAll.slice(-10).map((x) => x.v) } },
    week: weekObj(TODAY),
    month: monthObj(TODAY.slice(0, 7)),
    coach: { notes: [
      { id: 'n1', note_type: 'milestone', subject_date: addDays(TODAY, -1), title: 'Strength sessions on target for three weeks running', summary: 'Squat, bench and rows all moved up. Good steady progress.', next_step: null, approved_at: new Date().toISOString() },
      { id: 'n2', note_type: 'weekly_review', subject_date: addDays(TODAY, -2), title: 'Keep Sunday easy after Thursday HIIT', summary: 'Resting heart rate was a little high Friday. Slept well since.', next_step: 'Walk only on Sunday, add a few minutes to Tuesday Zone 2.', approved_at: new Date().toISOString() },
      { id: 'n3', note_type: 'plan_change', subject_date: addDays(TODAY, -4), title: 'Upper body: 10 lb jump on rows next time', summary: 'Both sets hit the top of the range with good form.', next_step: null, approved_at: new Date().toISOString() },
      { id: 'n4', note_type: 'preference', subject_date: addDays(TODAY, -9), title: 'Prefers morning sessions, HIIT before 6 pm', summary: '', next_step: null, approved_at: new Date().toISOString() }],
      flags: [{ id: 'f1', title: 'Left knee twinge on stairs', summary: 'Mild. Keep lunges light.', body_area: 'left knee', severity: 2, opened_on: addDays(TODAY, -6), days_open: 6 }] },
    freshness: [{ source: 'healthfit_health', hours_since_sync: 1, is_stale: false, last_error: null }, { source: 'healthfit_workouts', hours_since_sync: 1, is_stale: false, last_error: null }, { source: 'hevy_api', hours_since_sync: 1, is_stale: false, last_error: null }],
  };
}

function trends(range) {
  const days = { '7D': 7, '30D': 30, '3M': 90, '6M': 180, '1Y': 365 }[range] || 30;
  const from = addDays(TODAY, -days + 1);
  const cut = (a) => a.filter((x) => x.d >= from);
  const m = {
    fitness: { label: 'Fitness, Fatigue, Form', unit: 'load', provisional: false, points: cut(loadSeries) },
    hrv: { label: 'HRV', unit: 'ms', points: cut(hrvAll), baseline: r1(mean(hrvAll.slice(-90))) },
    rhr: { label: 'Resting heart rate', unit: 'bpm', points: cut(rhrAll), baseline: r1(mean(rhrAll.slice(-90))) },
    vo2: { label: 'VO2 max', unit: '', points: cut(vo2All), baseline: r1(mean(vo2All.slice(-15))) },
    sleep: { label: 'Sleep efficiency', unit: '%', points: cut(sleepAll), baseline: r1(mean(sleepAll.slice(-90))) },
    weight: { label: 'Weight', unit: 'lb', points: cut(weightAll), baseline: weightAll[0].v, goal: 190, baseline_is: 'start of tracking' },
    body_fat: { label: 'Body fat', unit: '%', points: cut(fatAll), baseline: fatAll[0].v, goal: 20, baseline_is: 'start of tracking' },
  };
  return { range, days, metrics: m, unavailable: ['muscle_mass'] };
}

function training(days = 90) {
  const wk = []; for (let i = 11; i >= 0; i--) {
    const s = addDays(monday(TODAY), -7 * i); const e = addDays(s, 6);
    const rows = sessions.filter((x) => x.date >= s && x.date <= e && x.activity_class !== 'mobility');
    const sum = (f) => Math.round(rows.filter(f).reduce((a, x) => a + x.minutes, 0));
    wk.push({ week_start: s, aerobic_min: sum((x) => typeOf(x.activity_class) === 'aerobic'), hiit_min: sum((x) => x.activity_class === 'hiit'), strength_min: sum((x) => x.activity_class === 'strength'),
      load: Math.round(rows.reduce((a, x) => a + x.trimp, 0)), zone2_min: Math.round(rows.reduce((a, x) => a + x.zone_min[1], 0)) });
  }
  const aer = sessions.filter((s) => AEROBIC.includes(s.activity_class) && s.date >= addDays(TODAY, -days));
  const z2 = aer.reduce((b, s) => (s.zone_min[1] > (b?.zone_min[1] || 0) ? s : b), null);
  const runs = sessions.filter((s) => s.activity_class === 'run');
  const longRun = runs.reduce((b, s) => (s.distance_mi > (b?.distance_mi || 0) ? s : b), null);
  const rows = sessions.filter((s) => s.activity_class === 'row');
  const bestRow = rows.reduce((b, s) => (s.minutes > (b?.minutes || 0) ? s : b), null);
  const recent = liftList.slice(0, 5).map((l) => ({ exercise: l.exercise, points: liftPoints(l.exercise) }));
  return {
    weekly_load: wk,
    strength: { recent, exercises: liftList },
    aerobic: { days, classes: [...new Set(aer.map((s) => s.activity_class))], no_zone_classes: ['run', 'row'],
      sessions: aer.map((s) => ({ session_key: s.key, date: s.date, started_at: `${s.date}T07:30:00-05:00`, activity_class: s.activity_class, title: s.title, minutes: s.minutes, hr_min: s.hr_min, hr_avg: s.hr_avg, hr_max: s.hr_max, distance_mi: s.distance_mi, trimp: s.trimp, zone_min: s.zone_min, show_zones: !['run', 'row'].includes(s.activity_class) })),
      capacity: {
        longest_zone2: z2 ? { date: z2.date, activity_class: z2.activity_class, title: z2.title, zone2_min: Math.round(z2.zone_min[1]), total_min: Math.round(z2.minutes) } : null,
        longest_run: longRun ? { date: longRun.date, title: longRun.title, distance_mi: longRun.distance_mi, minutes: Math.round(longRun.minutes) } : null,
        row_1000m: bestRow ? { kind: 'time', date: addDays(TODAY, -32), distance_m: 1000, time_s: 276, source: 'assessment' } : { kind: 'none' },
      } },
    recent_sessions: [...sessions].filter((s) => s.activity_class !== 'mobility').reverse().slice(0, 15).map((s) => ({
      session_key: s.key, date: s.date, kind: s.activity_class === 'strength' ? 'strength' : 'cardio', activity_class: s.activity_class, title: s.title, minutes: Math.round(s.minutes), hr_avg: s.hr_avg, load: s.trimp,
      zone2_min: Math.round(s.zone_min[1]), volume_lb: s.activity_class === 'strength' ? Math.round(between(8500, 12500)) : null, working_sets: null, distance_mi: s.distance_mi, hevy_missing: false })),
  };
}

function awards() {
  const t = TODAY; const wkNow = Math.floor((parseYmd(monday(t)) - parseYmd(PROGRAM_START)) / 604800000) + 1;
  const strict = (n) => [true, true, true, false, true, true, true, true, false, false][n]; // which weeks hit the strength target
  const hiitHit = (n) => [true, false, true, true, false, true, false, true, false, false][n];
  const pieceDef = [
    { key: 'aerobic', label: 'Aerobic', goal: 'Zone 2 of 90 min or more in a week', target: 90, val: (n) => (n < wkNow - 1 ? (n === 2 ? 74 : 98 + n * 3) : n === wkNow - 1 ? 91 : 0) },
    { key: 'strength', label: 'Strength', goal: '3 strength sessions in a week', target: 3, val: (n) => (n < wkNow - 1 ? (strict(n) ? 3 : 2) : n === wkNow - 1 ? 2 : 0) },
    { key: 'hiit', label: 'HIIT', goal: '1 HIIT session in a week', target: 1, val: (n) => (n < wkNow - 1 ? (hiitHit(n) ? 1 : 0) : n === wkNow - 1 ? 0 : 0) },
  ];
  const pieces = pieceDef.map((p) => {
    let hits = 0;
    const weeks = Array.from({ length: 10 }, (_, n) => { const v = p.val(n); const hit = v >= p.target; if (hit) hits += 1; return { week: n + 1, start: addDays(PROGRAM_START, n * 7), value: v, target: p.target, fill: r2(Math.min(1, v / p.target)), hit, open: n === wkNow - 1 }; });
    const earned = hits >= 8;
    return { key: p.key, label: p.label, goal: p.goal, weeks_hit: hits, weeks_needed: 8, earned, earned_on: earned ? t : null, weeks };
  });
  const tiers = ['gold', 'silver', 'gold', 'bronze', 'silver', 'gold', 'gold', null, null, null];
  const pct = [1, 0.83, 1, 0.5, 0.8, 1, 1, 0.67, null, null];
  const planned = [6, 6, 6, 6, 5, 6, 6, 6, 0, 0];
  const plaques = Array.from({ length: 10 }, (_, n) => {
    const start = addDays(PROGRAM_START, n * 7); const state = n + 1 < wkNow ? 'final' : n + 1 === wkNow ? 'open' : 'future';
    const tier = state === 'future' ? 'none' : n + 1 === wkNow ? 'silver' : tiers[n] || 'none';
    return { week: n + 1, start, end: addDays(start, 6), state, planned: planned[n], done: pct[n] == null ? 0 : Math.round(planned[n] * pct[n]), pct: state === 'future' ? null : pct[n], tier, earned: tier !== 'none', no_plan: false, earned_on: state === 'final' ? addDays(start, 6) : null };
  });
  const badgeDefs = [['first_session', 'First session', 'Log your first session of the block', addDays(PROGRAM_START, 0)], ['strength_10', '10 strength sessions', 'Log 10 strength sessions', addDays(PROGRAM_START, 28)],
    ['strength_50', '50 strength sessions', 'Log 50 strength sessions', null], ['zone2_week_100', '100 Zone 2 minutes in a week', 'Spend 100 minutes in Zone 2 in one week', addDays(PROGRAM_START, 20)],
    ['row_1000m', 'First 1000 m row', 'Row at least 1000 m in one workout', addDays(PROGRAM_START, 35)], ['run_1_mile', 'First 1 mile run', 'Run at least one mile in one workout', addDays(PROGRAM_START, 14)],
    ['comeback', 'Back after a break', 'Train again after 10 or more days off', null]];
  const thisWeek = ['Bench Press (Barbell)', 'Seated Cable Row - V Grip (Cable)', 'Squat (Barbell)'].map((n, i) => {
    const p = liftPoints(n); const l = last(p); const prev = p[p.length - 2] || l;
    return { exercise: n, on_date: addDays(monday(t), i), beat: ['e1rm'], new_e1rm_lb: l.e1rm_lb, previous_e1rm_lb: prev.e1rm_lb, delta_e1rm_lb: r1(l.e1rm_lb - prev.e1rm_lb), new_top_weight_lb: l.top_weight_lb, previous_top_weight_lb: prev.top_weight_lb };
  });
  return {
    medallion: { id: 'h1', name: 'Horizon 1', start: PROGRAM_START, weeks: 10, current_week: wkNow, weeks_needed: 8, complete: false, earned_on: null, pieces, targets_are_defaults: true },
    week_plaques: plaques,
    badges: badgeDefs.map(([key, title, how, on]) => ({ key, title, how, earned: !!on, earned_on: on })),
    records: {
      strength: liftList.slice(0, 8).map((l) => ({ exercise: l.exercise, on_date: l.last_date, e1rm_lb: l.best_e1rm_lb, top_weight_lb: l.best_weight_lb, sessions: l.sessions })),
      this_week: thisWeek, history: [], streak: { current_streak_weeks: 3, longest_streak_weeks: 4 },
      aerobic: { longest_zone2: { on_date: addDays(t, -9), minutes: 48 }, longest_run: { on_date: addDays(t, -16), distance_mi: 1.6 }, fastest_run_pace: { on_date: addDays(t, -16), pace_min_per_mi: 10.2, distance_mi: 1.6 }, row_1000m: { seconds: 276 } },
    },
    moments: [],
  };
}

function settings() {
  const now = Date.now(); const nextRun = (() => { const d = new Date(now); d.setSeconds(0, 0); for (const [h, m] of [[10, 30], [21, 0], [34, 30]]) { const t = new Date(d); t.setHours(h, m); if (t > now) return t.toISOString(); } })();
  return {
    profile: { timezone: 'America/New_York', hr_max_bpm: 185, hr_zones: [{ zone: 1, from: null, to: 145 }, { zone: 2, from: 146, to: 154 }, { zone: 3, from: 155, to: 163 }, { zone: 4, from: 164, to: 171 }, { zone: 5, from: 172, to: null }], display_units: { weight: 'lb', distance: 'mi', temperature: 'f' } },
    ring_goals: { move_kcal: 540, exercise_min: 30, stand_hours: 12 }, mix_targets: { aerobic: 50, strength: 35, hiit: 15 }, horizon: HORIZON,
    notifications: { morning_plan: true, evening_unlogged: true, new_award: true, stale_data: false, weekly_review: true },
    sources: [['hevy_api', 1], ['healthfit_workouts', 2], ['healthfit_health', 2]].map(([source, h]) => ({ source, last_success_at: new Date(now - h * 3600000).toISOString(), newest_event_at: new Date(now - (h + 3) * 3600000).toISOString(), hours_since_sync: h, stale_after_hours: 12, is_stale: false, last_error: null })),
    last_backup: { ok: true, at: new Date(now - 2 * 86400000).toISOString(), bytes: 75000 },
    sync: { enabled_on_this_server: true, sync_times: ['10:30', '21:00'], next_run_at: nextRun, last_sync: { kind: 'sync', trigger: 'schedule', host: 'chandra-server', started_at: new Date(now - 3600000).toISOString(), finished_at: new Date(now - 3590000).toISOString(), ok: true }, last_backup_run: null, server_started_at: new Date(now - 86400000).toISOString() },
    push: { configured: false, subscriptions: 0, public_key: null },
  };
}

function syncLog() {
  const mk = (id, hoursAgo, trigger, host, ok, lines) => ({ id, kind: 'sync', trigger, host, started_at: new Date(Date.now() - hoursAgo * 3600000).toISOString(), finished_at: new Date(Date.now() - hoursAgo * 3600000 + 14000).toISOString(), ok, summary: {}, errors: ok ? {} : { workouts: 'Connection reset' }, seconds: 14, running: false, lines });
  return { runs: [
    mk(5, 1, 'schedule', 'chandra-server', true, ['Hevy: 1 workouts pulled, 0 deleted, 4 routines', 'Workouts sheet: 402 rows read, 1 new or changed', 'Health sheet: 736 days read, 1 new or changed', '1 strength session(s) newly linked to Watch workouts']),
    mk(4, 4, 'schedule', 'chandra-server', true, ['Hevy: 0 workouts pulled, 0 deleted, 4 routines', 'Workouts sheet: 401 rows read, 0 new or changed', 'Health sheet: 736 days read, 0 new or changed']),
    mk(3, 6.5, 'manual', 'chandras-laptop', true, ['Hevy: 0 workouts pulled, 0 deleted, 4 routines', 'Workouts sheet: 401 rows read, 3 new or changed', 'Health sheet: 735 days read, 2 new or changed']),
    mk(2, 7, 'schedule', 'chandra-server', false, ['Hevy: 0 workouts pulled, 0 deleted, 4 routines', 'Workouts sheet failed: Connection reset']) ] };
}

export async function mockGet(path) {
  await new Promise((r) => setTimeout(r, 120));
  const u = new URL(path, 'http://x'); const p = u.pathname; const q = u.searchParams;
  if (p === '/home') return home();
  if (p === '/week') return weekObj(q.get('start') || TODAY);
  if (p === '/month') return { ...monthObj(q.get('month') || TODAY.slice(0, 7)), assessment: home().month.assessment };
  if (p === '/trends') return trends(q.get('range'));
  if (p === '/training') return training(Number(q.get('aerobic_days')) || 90);
  if (p === '/training/lift') return { exercise: q.get('exercise'), points: liftPoints(q.get('exercise')) };
  if (p === '/awards') return awards();
  if (p === '/settings') return settings();
  if (p === '/sync-log') return syncLog();
  if (p === '/push/key') return { configured: false, public_key: null };
  throw new Error(`no sample data for ${p}`);
}

export async function mockCall(method, path, body) {
  await new Promise((r) => setTimeout(r, 200));
  if (path === '/sync') return { started: true };
  if (path === '/settings/notifications') return { notifications: { ...settings().notifications, ...body } };
  return { ok: true };
}
