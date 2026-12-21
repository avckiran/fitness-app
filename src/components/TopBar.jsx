import { Bell, Moon, RefreshCw, Sun } from 'lucide-react';
import { MOCK } from '../api.js';
import { useApp } from '../ctx.js';

// Title row on every screen: freshness note, refresh, theme, bell (opens Settings) and the avatar
export default function TopBar({ title, note, onRefresh, loading, children }) {
  const { theme: [mode, setMode, resolved], go } = useApp();
  return (
    <div className="top">
      <h2>{title}</h2>
      <div className="r">
        {children}
        {MOCK && <span className="fresh bad"><b>Sample data</b></span>}
        {note}
        {onRefresh && <button className={`iconbtn ${loading ? 'spin' : ''}`} onClick={onRefresh} aria-label="Refresh"><RefreshCw size={17} /></button>}
        <button className="iconbtn" onClick={() => setMode(resolved === 'dark' ? 'light' : 'dark')} aria-label="Switch between light and dark">{resolved === 'dark' ? <Sun size={17} /> : <Moon size={17} />}</button>
        <button className="iconbtn" onClick={() => go('settings')} aria-label="Notifications and settings"><Bell size={17} /></button>
        <span className="avatar">CK</span>
      </div>
    </div>
  );
}
