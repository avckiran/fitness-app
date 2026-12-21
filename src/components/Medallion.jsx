import { useId } from 'react';
import { Dumbbell, Flame, HeartPulse, Lock, Medal } from 'lucide-react';

const PIECES = [
  { key: 'aerobic', color: '#12b5a6', hi: '#6ff0e0', Icon: HeartPulse },
  { key: 'strength', color: '#7c5cd6', hi: '#b9a3ff', Icon: Dumbbell },
  { key: 'hiit', color: '#ff7043', hi: '#ffb18f', Icon: Flame },
];
const R1 = 76; const R2 = 118; const C = 150;
const pt = (r, deg) => [C + r * Math.cos((deg * Math.PI) / 180), C + r * Math.sin((deg * Math.PI) / 180)];
function sector(a0, a1, r0, r1) {
  const [x0, y0] = pt(r1, a0); const [x1, y1] = pt(r1, a1); const [x2, y2] = pt(r0, a1); const [x3, y3] = pt(r0, a0);
  return `M${x0} ${y0} A${r1} ${r1} 0 0 1 ${x1} ${y1} L${x2} ${y2} A${r0} ${r0} 0 0 0 ${x3} ${y3} Z`;
}

// The Horizon medal: three pieces of ten week-wedges. A wedge fills as that week's workouts are done;
// a piece stays grey until it is earned (8 of 10 weeks), then lights up. All three earned = the gold medal.
export default function Medallion({ medal }) {
  const id = useId().replace(/:/g, '');
  const complete = medal.complete;
  const byKey = Object.fromEntries(medal.pieces.map((p) => [p.key, p]));
  return (
    <svg viewBox="0 0 300 300" width="100%" style={{ maxWidth: 300, margin: 'auto' }} role="img" aria-label={`${medal.name} medal, week ${medal.current_week} of ${medal.weeks}`}>
      <defs>
        <linearGradient id={`rim${id}`} x1="0" y1="0" x2="1" y2="1">
          {complete ? <><stop offset="0" stopColor="#fff3b0" /><stop offset=".35" stopColor="#e9b730" /><stop offset=".7" stopColor="#b9801a" /><stop offset="1" stopColor="#f7d36b" /></>
            : <><stop offset="0" stopColor="#d5dde1" /><stop offset=".4" stopColor="#8e9ca3" /><stop offset=".75" stopColor="#6b7a82" /><stop offset="1" stopColor="#c4ced3" /></>}
        </linearGradient>
        <radialGradient id={`face${id}`} cx=".35" cy=".3" r=".9"><stop offset="0" stopColor="#24383f" /><stop offset="1" stopColor="#0e1a1f" /></radialGradient>
        <linearGradient id={`shine${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".28" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        {PIECES.map((p) => <linearGradient key={p.key} id={`g${p.key}${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={p.hi} /><stop offset="1" stopColor={p.color} /></linearGradient>)}
        <clipPath id={`clip${id}`}><circle cx={C} cy={C} r="132" /></clipPath>
      </defs>
      <circle cx={C} cy={C} r="144" fill={`url(#rim${id})`} />
      <circle cx={C} cy={C} r="134" fill="none" stroke="#000" strokeOpacity=".25" strokeWidth="2" />
      <circle cx={C} cy={C} r="130" fill={`url(#face${id})`} />
      {PIECES.map((P, i) => {
        const piece = byKey[P.key]; if (!piece) return null;
        const start = -90 + i * 120 + 3; const step = 114 / 10;
        return (
          <g key={P.key} style={{ filter: piece.earned ? `drop-shadow(0 0 6px ${P.color})` : 'grayscale(.92) brightness(.9)', transition: 'filter .6s' }}>
            {piece.weeks.map((w, n) => {
              const a0 = start + n * step + 0.6; const a1 = start + (n + 1) * step - 0.6;
              const f = piece.earned ? 1 : w.fill;
              return (
                <g key={n}>
                  <path d={sector(a0, a1, R1, R2)} fill="#fff" fillOpacity=".08" />
                  {f > 0 && <path d={sector(a0, a1, R1, R1 + (R2 - R1) * f)} fill={`url(#g${P.key}${id})`} opacity={w.open && !piece.earned ? 0.95 : 1} />}
                  {w.open && !piece.earned && <path d={sector(a0, a1, R1, R2)} fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1.2" strokeDasharray="2 2" />}
                </g>
              );
            })}
          </g>
        );
      })}
      <circle cx={C} cy={C} r={R1 - 6} fill={`url(#face${id})`} stroke={complete ? '#f2c14b' : '#53666e'} strokeWidth="2" />
      {PIECES.map((P, i) => {
        const piece = byKey[P.key]; const a = -90 + i * 120 + 60; const [x, y] = pt(46, a);
        return (
          <g key={P.key} opacity={piece && piece.earned ? 1 : 0.5}>
            <circle cx={x} cy={y} r="14" fill={piece && piece.earned ? P.color : '#3b4d54'} />
            <P.Icon x={x - 8} y={y - 8} width="16" height="16" color="#fff" strokeWidth={2.2} />
          </g>
        );
      })}
      <text x={C} y={C - 4} textAnchor="middle" fontFamily="var(--slab)" fontWeight="700" fontSize="11" fill="#9db0b7" letterSpacing="2">WEEK</text>
      <text x={C} y={C + 18} textAnchor="middle" fontFamily="var(--slab)" fontWeight="700" fontSize="30" fill={complete ? '#f7d36b' : '#fff'}>{medal.current_week}<tspan fontSize="13" fill="#9db0b7"> / {medal.weeks}</tspan></text>
      {complete && <g clipPath={`url(#clip${id})`}><rect x="-60" y="0" width="120" height="300" fill={`url(#shine${id})`} transform="rotate(25 150 150)"><animate attributeName="x" from="-120" to="360" dur="3.2s" repeatCount="indefinite" /></rect></g>}
    </svg>
  );
}

export { PIECES };
export const MedalIcon = Medal;
export const LockIcon = Lock;
