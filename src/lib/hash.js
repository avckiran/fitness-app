import { useEffect, useState } from 'react';

// Five screens, so a tiny hash router is enough (also works on GitHub Pages with no server rules)
export const ROUTES = ['home', 'training', 'nutrition', 'awards', 'settings'];
const read = () => { const h = location.hash.replace(/^#\/?/, ''); return ROUTES.includes(h) ? h : 'home'; };

export function useRoute() {
  const [route, setRoute] = useState(read());
  useEffect(() => {
    const on = () => { setRoute(read()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return [route, (r) => { location.hash = `#/${r}`; }];
}
