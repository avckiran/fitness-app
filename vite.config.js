import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' so the same build works under any GitHub Pages path (hash routing, relative files)
export default defineConfig({ base: './', plugins: [react()] });
