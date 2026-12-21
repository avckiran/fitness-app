import { Component, useEffect, useState } from 'react';
import { Activity, Dumbbell, House, Medal, Settings as Cog, Utensils } from 'lucide-react';
import { hasToken } from './api.js';
import { AppCtx } from './ctx.js';
import { useRoute } from './lib/hash.js';
import { useTheme } from './lib/theme.js';
import { ToastProvider } from './components/Toasts.jsx';
import { useAwardWatcher } from './lib/watcher.js';
import Login from './screens/Login.jsx';
import Home from './screens/Home.jsx';
import Training from './screens/Training.jsx';
import Awards from './screens/Awards.jsx';
import Settings from './screens/Settings.jsx';
import Nutrition from './screens/Nutrition.jsx';

// A screen that throws shows a message here instead of a blank page
class Guard extends Component {
  state = { err: null };
  static getDerivedStateFromError(err) { return { err }; }
  componentDidUpdate(prev) { if (prev.route !== this.props.route && this.state.err) this.setState({ err: null }); }
  render() {
    if (!this.state.err) return this.props.children;
    return <div className="card"><h3>Something went wrong on this screen</h3><div className="err">{String(this.state.err.message || this.state.err)}</div><button className="btn" onClick={() => location.reload()}>Reload</button></div>;
  }
}

const NAV = [['home', 'Home', House], ['training', 'Training', Dumbbell], ['nutrition', 'Nutrition', Utensils], ['awards', 'Awards', Medal], ['settings', 'Settings', Cog]];
const SCREENS = { home: Home, training: Training, nutrition: Nutrition, awards: Awards, settings: Settings };

function Shell() {
  const [route, go] = useRoute();
  const theme = useTheme();
  const unseen = useAwardWatcher(route);
  const Screen = SCREENS[route];
  return (
    <AppCtx.Provider value={{ theme, go, unseen }}>
      <div className="app">
        <nav className="side" aria-label="Main">
          <div className="brand"><i><Activity size={18} /></i>Horizon</div>
          {NAV.map(([key, label, Icon]) => (
            <button key={key} className={route === key ? 'on' : ''} onClick={() => go(key)} aria-current={route === key ? 'page' : undefined}><Icon size={19} />{label}</button>
          ))}
        </nav>
        <main><Guard route={route}><Screen /></Guard></main>
      </div>
    </AppCtx.Provider>
  );
}

export default function App() {
  const [authed, setAuthed] = useState(hasToken());
  useEffect(() => {
    const on = () => setAuthed(hasToken());
    window.addEventListener('hz-auth', on);
    return () => window.removeEventListener('hz-auth', on);
  }, []);
  return <ToastProvider>{authed ? <Shell /> : <Login />}</ToastProvider>;
}
