// Small formatting helpers. The API already sends lb and miles; everything here is just display.
export const pad = (n) => String(n).padStart(2, '0');

export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseYmd = (s) => new Date(`${s}T12:00:00`);
export const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const monthName = (i) => ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][i];
export const dayShort = (s) => `${MONTHS[parseYmd(s).getMonth()]} ${parseYmd(s).getDate()}`;
export const dayLong = (s) => `${DAYS[parseYmd(s).getDay()]} ${dayShort(s)}`;
export const weekday = (s) => DAYS[parseYmd(s).getDay()];

export const num = (v, d = 0) => (v == null || Number.isNaN(Number(v)) ? '–' : Number(v).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }));
export const lb = (v, d = 1) => (v == null ? '–' : `${num(v, v >= 100 ? 0 : d)} lb`);
export const mi = (v, d = 2) => (v == null ? '–' : `${num(v, d)} mi`);

export const hm = (min) => {
  if (min == null) return '–';
  const m = Math.round(min);
  return m >= 60 ? `${Math.floor(m / 60)}h ${pad(m % 60)}m` : `${m} min`;
};
export const mmss = (sec) => {
  if (sec == null) return '–';
  const s = Math.round(Number(sec));
  return `${Math.floor(s / 60)}:${pad(s % 60)}`;
};
export const pace = (minPerMi) => (minPerMi == null ? '–' : `${mmss(minPerMi * 60)} /mi`);

export const clock = (iso) => (iso ? new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '–');
export const dateTime = (iso) => {
  if (!iso) return '–';
  const d = new Date(iso);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
};
export const ago = (iso) => {
  if (!iso) return 'never';
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  if (mins < 48 * 60) return `${Math.round(mins / 60)} h ago`;
  return `${Math.round(mins / 1440)} days ago`;
};
export const inFuture = (iso) => {
  if (!iso) return '–';
  const mins = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
  if (mins <= 0) return 'any minute';
  return mins < 60 ? `in ${mins} min` : `in ${Math.floor(mins / 60)} h ${mins % 60} min`;
};

// One emoji per activity. Only the week row uses emoji; everything else uses line icons.
export const EMOJI = {
  strength: '🏋️', run: '🏃', walk: '🚶', row: '🚣', hiit: '🔥', cycle: '🚴', hike: '🥾', swim: '🏊',
  elliptical: '⛷️', stairs: '🪜', mobility: '🧘', rest: '😴', aerobic: '🏃', other: '💪',
};
export const emojiFor = (item) => EMOJI[item.activity_class] || EMOJI[item.type] || EMOJI[item.kind] || EMOJI.other;

export const TYPE_LABEL = { aerobic: 'Aerobic', strength: 'Strength', hiit: 'HIIT', mobility: 'Mobility', rest: 'Rest' };
