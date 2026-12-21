import { useEffect, useState } from 'react';

const COLORS = { light: '#eef5f5', dark: '#0c171b' };
const resolve = (mode) => (mode === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : mode);

export function applyTheme(mode) {
  const t = resolve(mode);
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', COLORS[t]);
}

// mode is system, light or dark; the choice is kept on this device
export function useTheme() {
  const [mode, setMode] = useState(localStorage.getItem('hz_theme') || 'system');
  useEffect(() => {
    localStorage.setItem('hz_theme', mode);
    applyTheme(mode);
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const on = () => mode === 'system' && applyTheme(mode);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [mode]);
  return [mode, setMode, resolve(mode)];
}
