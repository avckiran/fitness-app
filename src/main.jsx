import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/roboto-slab/600.css';
import '@fontsource/roboto-slab/700.css';
import '@fontsource/manrope/500.css';
import '@fontsource/manrope/600.css';
import '@fontsource/manrope/700.css';
import '@fontsource/manrope/800.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import './themes/classic.css';
import './styles.css';
import './themes/sporty.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(<App />);

// the service worker caches the app itself (so it opens offline) and shows push notifications
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
