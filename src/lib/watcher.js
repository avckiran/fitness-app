// Looks at the awards when the app opens (and when it comes back to the front) and celebrates anything new:
// a toast and a burst of confetti. The first time on a device it only remembers what is already there.
import { useEffect, useState } from 'react';
import { get } from '../api.js';
import { useToast } from '../components/Toasts.jsx';
import { confetti } from './celebrate.js';

const KEY = 'hz_seen';

export function awardItems(a) {
  const out = [];
  a.medallion.pieces.filter((p) => p.earned).forEach((p) => out.push([`piece:${p.key}`, `${p.label} piece earned`]));
  if (a.medallion.complete) out.push(['medal', `${a.medallion.name} medal complete`]);
  a.week_plaques.filter((w) => w.earned && (w.state === 'final' || w.tier === 'gold')).forEach((w) => out.push([`week:${w.week}:${w.tier}`, `Week ${w.week}: ${w.tier} plaque`]));
  a.badges.filter((b) => b.earned).forEach((b) => out.push([`badge:${b.key}`, b.title]));
  a.records.this_week.forEach((r) => out.push([`rec:${r.exercise}:${r.on_date}`, `New record: ${r.exercise.replace(/\s*\(.*\)\s*$/, '')}`]));
  return out;
}

export function useAwardWatcher(route) {
  const toast = useToast();
  const [unseen, setUnseen] = useState(0);
  useEffect(() => {
    let dead = false;
    const check = async () => {
      try {
        const { data } = await get('/awards');
        if (dead) return;
        const items = awardItems(data);
        const raw = localStorage.getItem(KEY);
        const seen = raw ? new Set(JSON.parse(raw)) : null;
        if (seen) {
          const fresh = items.filter(([k]) => !seen.has(k));
          if (fresh.length) {
            fresh.slice(0, 2).forEach(([, label], i) => setTimeout(() => toast(label, 'award'), i * 900));
            if (fresh.length > 2) setTimeout(() => toast(`and ${fresh.length - 2} more in Awards`, 'award'), 1800);
            confetti(fresh.length > 2 ? 200 : 120);
          }
        }
        localStorage.setItem(KEY, JSON.stringify(items.map(([k]) => k)));
        setUnseen(0);
      } catch { /* offline: try again next time */ }
    };
    check();
    const on = () => document.visibilityState === 'visible' && check();
    document.addEventListener('visibilitychange', on);
    return () => { dead = true; document.removeEventListener('visibilitychange', on); };
  }, [toast]);
  return unseen;
}
