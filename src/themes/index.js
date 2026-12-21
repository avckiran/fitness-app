// The list of looks. Each one has a CSS file next to this one (classic.css is the base; the others override it).
// To add a theme: copy sporty.css, rename its [data-style='sporty'] selectors, add a line here and import the file in main.jsx.
export const STYLES = [
  { id: 'classic', label: 'Classic', note: 'Soft colour and gradients', bar: { light: '#eef5f5', dark: '#0c171b' }, swatch: ['#12b5a6', '#7c5cd6', '#ff7043'] },
  { id: 'sporty', label: 'Sporty', note: 'Navy and orange, condensed type', bar: { light: '#f2f4f8', dark: '#0a1020' }, swatch: ['#0a1020', '#ff5a1f', '#2aa8e0'] },
];
export const DEFAULT_STYLE = 'classic';
export const styleById = (id) => STYLES.find((s) => s.id === id) || STYLES[0];
