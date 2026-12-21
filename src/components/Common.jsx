import { WifiOff } from 'lucide-react';
import { ago } from '../lib/format.js';

export const Skeleton = ({ n = 3 }) => <div className="stack">{Array.from({ length: n }, (_, i) => <div key={i} className="skel" />)}</div>;

// shown on top of a screen when the answer is the saved copy, or when nothing could be loaded
export function StateBanner({ error, stale, cachedAt, data }) {
  if (stale) return <div className="banner"><WifiOff size={14} style={{ verticalAlign: '-2px' }} /> The home server cannot be reached. Showing what was saved {ago(cachedAt && new Date(cachedAt).toISOString())}.</div>;
  if (error && !data) return <div className="card err">{error}</div>;
  return null;
}

export const Pill = ({ tone = '', children }) => <span className={`pill ${tone}`}>{children}</span>;
export const Seg = ({ options, value, onChange }) => <div className="seg">{options.map((o) => <button key={o} className={o === value ? 'on' : ''} onClick={() => onChange(o)}>{o}</button>)}</div>;
