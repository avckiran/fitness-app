import { useEffect, useState } from 'react';
import { Bell, CheckCircle2, CircleSlash, Database, Loader2, LogOut, Moon, RefreshCw, Server, Sun, SunMoon, UserRound, XCircle } from 'lucide-react';
import { API_HOST, MOCK, call, get, logout, useGet } from '../api.js';
import { useApp } from '../ctx.js';
import { STYLES } from '../themes/index.js';
import TopBar from '../components/TopBar.jsx';
import { Pill, Skeleton, StateBanner } from '../components/Common.jsx';
import { useToast } from '../components/Toasts.jsx';
import { ago, dateTime, inFuture, num } from '../lib/format.js';

const time12 = (t) => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}`; };
const SWITCHES = [['morning_plan', 'Morning plan', "Today's session, each morning"], ['evening_unlogged', 'Evening nudge', 'If a planned session is not logged by evening'], ['new_award', 'New awards', 'Plaques, pieces and records'], ['stale_data', 'Stale data', 'When a source has not synced for 14 hours'], ['weekly_review', 'Weekly review', 'Sunday evening']];
const SOURCE_NAME = { hevy_api: 'Hevy (strength)', healthfit_workouts: 'Apple Watch workouts', healthfit_health: 'Apple Watch health' };

function b64(key) {
  const p = '='.repeat((4 - (key.length % 4)) % 4); const s = atob((key + p).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...s].map((c) => c.charCodeAt(0)));
}

function Appearance() {
  const { theme: [mode, setMode, , style, setStyle] } = useApp();
  return (
    <div className="card"><h3>Appearance</h3>
      <p className="sub">Style</p>
      <div className="styles">
        {STYLES.map((s) => (
          <button key={s.id} className={`stylecard ${style === s.id ? 'on' : ''}`} onClick={() => setStyle(s.id)} aria-pressed={style === s.id}>
            <span className="sw3">{s.swatch.map((c) => <i key={c} style={{ background: c }} />)}</span>
            <b>{s.label}</b><small>{s.note}</small>
          </button>
        ))}
      </div>
      <p className="sub" style={{ marginTop: 14 }}>Light or dark</p>
      <div className="seg">{[['system', 'Match device', SunMoon], ['light', 'Light', Sun], ['dark', 'Dark', Moon]].map(([k, l, I]) => <button key={k} className={mode === k ? 'on' : ''} onClick={() => setMode(k)}><I size={13} style={{ verticalAlign: '-2px' }} /> {l}</button>)}</div>
    </div>
  );
}

function Notifications({ s, reload }) {
  const toast = useToast();
  const [prefs, setPrefs] = useState(s.notifications);
  const [state, setState] = useState('checking');
  const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  useEffect(() => {
    if (!supported || MOCK) { setState(MOCK ? 'mock' : 'unsupported'); return; }
    navigator.serviceWorker.ready.then((r) => r.pushManager.getSubscription()).then((sub) => setState(sub ? 'on' : Notification.permission === 'denied' ? 'denied' : 'off')).catch(() => setState('unsupported'));
  }, [supported]);

  const flip = async (k) => {
    const next = { ...prefs, [k]: !prefs[k] }; setPrefs(next);
    try { await call('PUT', '/settings/notifications', { [k]: next[k] }); } catch { setPrefs(prefs); toast('Could not save that switch'); }
  };
  const enable = async () => {
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { setState('denied'); return; }
      const { data: k } = await get('/push/key');
      if (!k.public_key) { toast('Push is not set up on the server yet'); return; }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(k.public_key) });
      await call('POST', '/push/subscribe', sub.toJSON());
      setState('on'); toast('Notifications are on', 'award'); reload();
    } catch (e) { toast('Could not turn on notifications'); }
  };
  const disable = async () => {
    try {
      const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
      if (sub) { await call('POST', '/push/unsubscribe', { endpoint: sub.endpoint }); await sub.unsubscribe(); }
      setState('off'); reload();
    } catch { toast('Could not turn off notifications'); }
  };
  const test = async () => { try { await call('POST', '/push/test'); toast('Test sent. It should arrive in a few seconds.'); } catch { toast('Test failed'); } };

  return (
    <div className="card"><h3><span><Bell size={18} /> Notifications</span>{state === 'on' && <Pill tone="good">On for this device</Pill>}</h3>
      {state === 'unsupported' && <div className="banner">This browser cannot show notifications. On iPhone, open the app from the Home Screen icon (Share, then Add to Home Screen) first.</div>}
      {state === 'denied' && <div className="banner">Notifications are blocked for this site. Allow them in the browser or phone settings.</div>}
      {state === 'mock' && <div className="note">Notifications need the real server. Not available with sample data.</div>}
      <div className="row" style={{ gap: 8, justifyContent: 'flex-start', margin: '4px 0 8px', flexWrap: 'wrap' }}>
        {state === 'off' && <button className="btn pri" onClick={enable}>Turn on notifications</button>}
        {state === 'on' && <><button className="btn" onClick={test}>Send a test</button><button className="btn" onClick={disable}>Turn off here</button></>}
      </div>
      {SWITCHES.map(([k, l, d]) => <div key={k} className="toggle"><div><b>{l}</b><div className="note">{d}</div></div><button className={`sw ${prefs[k] ? 'on' : ''}`} role="switch" aria-checked={!!prefs[k]} aria-label={l} onClick={() => flip(k)} /></div>)}
    </div>
  );
}

function Sync({ s, reload }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const log = useGet('/sync-log?limit=15');
  const [open, setOpen] = useState(null);
  const sync = s.sync; const last = sync.last_sync;
  // After "Sync now": look at the log every 4 seconds until that run is finished, then say how it went
  const run = async () => {
    setBusy(true);
    try { await call('POST', '/sync'); toast('Sync started'); }
    catch (e) { toast(e.status === 409 ? 'A sync is already running' : 'Could not start a sync'); setBusy(false); return; }
    for (let i = 0; i < 30; i += 1) {
      await new Promise((r) => setTimeout(r, 4000));
      try {
        const { data: { runs } } = await get('/sync-log?limit=15');
        const top = runs.find((x) => x.kind === 'sync');
        log.reload();
        if (top && !top.running) { toast(top.ok ? 'Sync finished' : 'Sync finished with errors. Tap the run to see why.', 'info'); break; }
      } catch { /* try again */ }
    }
    setBusy(false); reload();
  };
  // A run with no end time that started over 15 minutes ago was cut off (for example by a restart)
  const state = (r) => (r.running ? (Date.now() - new Date(r.started_at) > 15 * 60000 ? 'stuck' : 'running') : r.ok ? 'ok' : 'failed');
  return (
    <div className="card"><h3><span><RefreshCw size={18} /> Sync</span><button className="btn pri" disabled={busy} onClick={run}>{busy ? 'Syncing…' : 'Sync now'}</button></h3>
      <div className="kv"><span>Automatic sync</span><b>{sync.enabled_on_this_server ? (sync.sync_times ? `daily at ${sync.sync_times.map(time12).join(' and ')}` : 'on a schedule') : 'off on this server'}</b></div>
      <div className="kv"><span>Next run</span><b>{sync.next_run_at ? inFuture(sync.next_run_at) : '–'}</b></div>
      <div className="kv"><span>Last run</span><b>{last ? `${ago(last.finished_at || last.started_at)} · ${last.ok ? 'ok' : 'had errors'}` : '–'}</b></div>
      <div className="kv"><span>Last backup</span><b>{s.last_backup ? `${ago(s.last_backup.at)}${s.last_backup.ok ? '' : ' · failed'}` : '–'}</b></div>
      <p className="sub" style={{ marginTop: 14 }}>Recent runs</p>
      {log.loading && !log.data && <div className="skel" style={{ height: 80 }} />}
      {log.data?.runs.map((r) => (
        <div key={r.id} className="logrow" onClick={() => setOpen(open === r.id ? null : r.id)}>
          <div className="row">{{ ok: <CheckCircle2 size={16} color="var(--good)" />, failed: <XCircle size={16} color="var(--bad)" />, running: <Loader2 size={16} color="var(--accent)" className="spinning" />, stuck: <CircleSlash size={16} color="var(--mute)" /> }[state(r)]}<span style={{ flex: 1 }}>{dateTime(r.started_at)}{state(r) === 'running' ? ' · running…' : state(r) === 'stuck' ? ' · interrupted' : ''}</span><span className="note">{r.trigger} · {r.host}</span></div>
          {open === r.id && <ul className="bul" style={{ marginTop: 6 }}>{r.lines.length ? r.lines.map((l, i) => <li key={i} className={/ failed: /.test(l) ? 'flag' : ''}>{l}</li>) : <li>{state(r) === 'running' ? 'Still running. Nothing to report yet.' : state(r) === 'stuck' ? 'This run never finished, most likely because the server restarted while it ran.' : 'No details were recorded.'}</li>}</ul>}
        </div>
      ))}
    </div>
  );
}

export default function Settings() {
  const { data, error, loading, stale, cachedAt, reload } = useGet('/settings');
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <TopBar title="Settings" onRefresh={reload} loading={loading} />
      <StateBanner error={error} stale={stale} cachedAt={cachedAt} data={data} />
      {!data && loading && <Skeleton />}
      <div className="stack">
        <Appearance />
        {data && (
          <>
            <Notifications s={data} reload={reload} />
            <Sync s={data} reload={reload} />
            <div className="cols c2">
              <div className="card"><h3><span><Database size={18} /> Data sources</span></h3>
                {data.sources.map((x) => (
                  <div key={x.source} className="kv"><span>{SOURCE_NAME[x.source] || x.source}</span>
                    <b style={{ color: x.is_stale ? 'var(--bad)' : undefined }}>{x.last_success_at ? ago(x.last_success_at) : 'never'}{x.is_stale ? ' · stale' : ''}</b></div>
                ))}
                <div className="note">A source counts as stale after {data.sources[0]?.stale_after_hours ?? 14} hours without a successful sync (Sync now counts).</div>
              </div>
              <div className="card"><h3><span><UserRound size={18} /> Profile and goals</span></h3>
                <div className="kv"><span>Time zone</span><b>{data.profile.timezone}</b></div>
                <div className="kv"><span>Max heart rate</span><b>{data.profile.hr_max_bpm} bpm</b></div>
                <div className="kv"><span>Rings</span><b>{data.ring_goals.move_kcal} kcal · {data.ring_goals.exercise_min} min · {data.ring_goals.stand_hours} h</b></div>
                <div className="kv"><span>Training mix</span><b>{data.mix_targets.aerobic}% aerobic · {data.mix_targets.strength}% strength · {data.mix_targets.hiit}% HIIT</b></div>
                <p className="sub" style={{ marginTop: 12 }}>Heart-rate zones (Apple Watch)</p>
                {data.profile.hr_zones.map((z) => <div key={z.zone} className="kv"><span>Zone {z.zone}</span><b>{z.from == null ? `up to ${z.to}` : z.to == null ? `${z.from} and up` : `${z.from} to ${z.to}`} bpm</b></div>)}
              </div>
            </div>
          </>
        )}
        <div className="card"><h3><span><Server size={18} /> This app</span></h3>
          <div className="kv"><span>Server</span><b>{API_HOST}</b></div>
          <div className="kv"><span>Units</span><b>lb · mi · °F</b></div>
          {!MOCK && <div style={{ marginTop: 12 }}>{confirm ? <><span className="note">Sign out of this device? </span><button className="btn pri" onClick={logout}>Yes, sign out</button> <button className="btn" onClick={() => setConfirm(false)}>Cancel</button></> : <button className="btn" onClick={() => setConfirm(true)}><LogOut size={13} style={{ verticalAlign: '-2px' }} /> Sign out</button>}</div>}
        </div>
      </div>
    </>
  );
}
