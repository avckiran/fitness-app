import { useEffect, useState } from 'react';
import { DEFAULT_STYLE, styleById } from '../themes/index.js';

// Two independent choices, both kept on this device: style (the look) and mode (light, dark or follow the device)
const resolve = (mode) => (mode === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : mode);

export function applyTheme(mode, style) {
  const t = resolve(mode);
  const st = styleById(style);
  document.documentElement.dataset.theme = t;
  document.documentElement.dataset.style = st.id;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', st.bar[t]);
}

// returns [mode, setMode, resolvedMode, style, setStyle]
export function useTheme() {
  const [mode, setMode] = useState(localStorage.getItem('hz_theme') || 'system');
  const [style, setStyle] = useState(styleById(localStorage.getItem('hz_style') || DEFAULT_STYLE).id);
  useEffect(() => {
    localStorage.setItem('hz_theme', mode);
    localStorage.setItem('hz_style', style);
    applyTheme(mode, style);
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const on = () => mode === 'system' && applyTheme(mode, style);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [mode, style]);
  return [mode, setMode, resolve(mode), style, setStyle];
}
