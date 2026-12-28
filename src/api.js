// All talking to the home server goes through here: login token, JSON calls, a copy of the last good answer
// (so the app still shows something when the server is unreachable) and the sample-data mode.
import { useCallback, useEffect, useRef, useState } from 'react';

const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
export const MOCK = import.meta.env.MODE === 'mock' || !BASE;
export const API_HOST = MOCK ? 'sample data' : BASE.replace(/^https?:\/\//, '').replace(/\/.*$/, '');

const TOKEN = 'hz_token';
const EXP = 'hz_token_exp';
export const hasToken = () => MOCK || (!!localStorage.getItem(TOKEN) && new Date(localStorage.getItem(EXP)) > new Date());
const authChanged = () => window.dispatchEvent(new Event('hz-auth'));

export function logout() {
  localStorage.removeItem(TOKEN);
  localStorage.removeItem(EXP);
  Object.keys(localStorage).filter((k) => k.startsWith('hz_c:')).forEach((k) => localStorage.removeItem(k));
  authChanged();
}

async function send(method, path, body) {
  const headers = { 'content-type': 'application/json' };
  const t = localStorage.getItem(TOKEN);
  if (t) headers.authorization = `Bearer ${t}`;
  const res = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  if (res.status === 401 && path !== '/login') { logout(); throw new Error('signed out'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data.error || `error ${res.status}`); e.status = res.status; throw e; }
  return data;
}

export async function login(password) {
  if (MOCK) return;
  const r = await send('POST', '/login', { password });
  localStorage.setItem(TOKEN, r.token);
  localStorage.setItem(EXP, r.expires_at);
  authChanged();
}

// returns { data, stale }: stale = the server could not be reached, so this is the last copy we saved
export async function get(path) {
  if (MOCK) return { data: await (await import('./mock/data.js')).mockGet(path), stale: false };
  try {
    const data = await send('GET', path);
    try { localStorage.setItem(`hz_c:${path}`, JSON.stringify({ at: Date.now(), data })); } catch { /* storage full: fine */ }
    return { data, stale: false };
  } catch (e) {
    if (e.status) throw e; // the server answered with an error: show it
    const c = localStorage.getItem(`hz_c:${path}`);
    if (c) { const { data, at } = JSON.parse(c); return { data, stale: true, cachedAt: at }; }
    throw new Error('Cannot reach the home server');
  }
}

export async function call(method, path, body) {
  if (MOCK) return (await import('./mock/data.js')).mockCall(method, path, body);
  return send(method, path, body);
}

// useGet('/home'): { data, error, loading, stale, reload } (an empty path loads nothing). Reloads when the app comes back to the front after 2 minutes.
export function useGet(path) {
  const [s, set] = useState({ data: null, error: null, loading: true, stale: false });
  const last = useRef(0);
  const load = useCallback(async () => {
    if (!path) return;
    try {
      const r = await get(path);
      last.current = Date.now();
      set({ data: r.data, error: null, loading: false, stale: r.stale, cachedAt: r.cachedAt });
    } catch (e) {
      set((p) => ({ ...p, error: e.message, loading: false }));
    }
  }, [path]);
  useEffect(() => { if (!path) { set({ data: null, error: null, loading: false, stale: false }); return; } set((p) => ({ ...p, loading: true })); load(); }, [load, path]);
  useEffect(() => {
    const on = () => { if (document.visibilityState === 'visible' && Date.now() - last.current > 120000) load(); };
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, [load]);
  return { ...s, reload: load };
}
