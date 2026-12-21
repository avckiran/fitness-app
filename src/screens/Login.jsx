import { useState } from 'react';
import { Activity } from 'lucide-react';
import { API_HOST, login } from '../api.js';

export default function Login() {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try { await login(pw); } catch (x) { setErr(x.status === 429 ? 'Too many tries. Wait a few minutes.' : x.status === 401 ? 'Wrong password.' : 'Cannot reach the home server.'); }
    setBusy(false);
  };
  return (
    <div className="login">
      <form onSubmit={submit}>
        <div className="brand"><i><Activity size={24} /></i>Horizon</div>
        <div className="note">Signs in to {API_HOST}</div>
        <input type="password" autoComplete="current-password" placeholder="Password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus aria-label="Password" />
        {err && <div className="err" style={{ marginBottom: 10 }}>{err}</div>}
        <button className="btn pri" disabled={busy || !pw}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
  );
}
