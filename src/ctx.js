import { createContext, useContext } from 'react';

// theme: [mode, setMode, resolved]; go(route) switches screen
export const AppCtx = createContext({ theme: ['system', () => {}, 'light'], go: () => {} });
export const useApp = () => useContext(AppCtx);
