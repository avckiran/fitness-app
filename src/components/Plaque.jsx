import { useId } from 'react';
import { Check, Dumbbell, Lock } from 'lucide-react';

const TIERS = {
  gold: ['#fff1b0', '#e9b730', '#a9740f', '#5a3a00'],
  silver: ['#f4f7f9', '#aeb9c1', '#76858f', '#2e3b42'],
  bronze: ['#f0be93', '#c47f45', '#8a4f23', '#3f200b'],
};
const SHIELD = 'M32 2 L58 10 V40 C58 58 44 70 32 76 C20 70 6 58 6 40 V10 Z';

// A week plaque. tier: gold | silver | bronze | none. state: final | open | future.
export function WeekPlaque({ week, tier, state, pct, noPlan }) {
  const id = useId().replace(/:/g, '');
  const t = TIERS[tier];
  const locked = state === 'future' || (!t && state !== 'open');
  return (
    <svg viewBox="0 0 64 80" width="100%" style={{ maxWidth: 64 }} role="img" aria-label={`Week ${week}: ${tier === 'none' ? (state === 'future' ? 'locked' : 'no plaque') : `${tier} plaque`}`}>
      <defs>
        {t && <linearGradient id={`p${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={t[0]} /><stop offset=".45" stopColor={t[1]} /><stop offset="1" stopColor={t[2]} /></linearGradient>}
      </defs>
      <path d={SHIELD} fill={t ? `url(#p${id})` : 'var(--track)'} stroke={t ? t[3] : 'var(--line)'} strokeOpacity={t ? 0.45 : 1} strokeWidth="1.5" strokeDasharray={state === 'open' ? '4 3' : undefined} style={t && state === 'final' ? { filter: `drop-shadow(0 2px 3px ${t[3]}55)` } : undefined} />
      {t && <path d="M32 9 L53 15.5 V40 C53 54 42 64 32 69 C22 64 11 54 11 40 V15.5 Z" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="1" />}
      {locked && state === 'future' && <Lock x="22" y="24" width="20" height="20" color="var(--mute)" strokeWidth={2} />}
      {locked && state !== 'future' && <text x="32" y="45" textAnchor="middle" fontSize="20" fill="var(--mute)" fontFamily="var(--slab)" fontWeight="700">–</text>}
      {!locked && <>
        <text x="32" y="25" textAnchor="middle" fontSize="7.5" fontWeight="800" fill={t ? t[3] : 'var(--mute)'} opacity=".8" letterSpacing="1.2">WEEK</text>
        <text x="32" y="48" textAnchor="middle" fontSize="23" fontWeight="700" fill={t ? t[3] : 'var(--mute)'} fontFamily="var(--slab)">{week}</text>
        {t && state === 'final' && <Check x="24" y="52" width="16" height="12" color={t[3]} strokeWidth={3} />}
      </>}
      {noPlan && <text x="32" y="60" textAnchor="middle" fontSize="6" fill="var(--mute)">no plan</text>}
    </svg>
  );
}

// A record plaque: one per lift whose best was beaten this week
export function RecordPlaque({ exercise, text, delta }) {
  const name = exercise.replace(/\s*\(.*\)\s*$/, '');
  return (
    <div className="rec">
      <div className="rec-ic"><Dumbbell size={20} /></div>
      <div className="rec-name">{name}</div>
      <div className="rec-val">{text}</div>
      {delta && <div className="rec-d">{delta}</div>}
    </div>
  );
}
