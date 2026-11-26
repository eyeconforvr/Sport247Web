// Single source of truth for visual and motion tokens. Components use semantic
// Tailwind classes or these same tokens for SVG geometry/dynamic chart values.
import type { Config } from 'tailwindcss';
const fontSize: NonNullable<Config['theme']>['fontSize'] = {
  micro: ['0.625rem', '1rem'],
  xs: ['0.75rem', '1.1rem'],
  sm: ['0.875rem', '1.35rem'],
  base: ['1rem', '1.5rem'],
  lg: ['1.125rem', '1.6rem'],
  xl: ['1.5rem', '1.8rem'],
  '2xl': ['2rem', '2.3rem'],
  '3xl': ['2.75rem', '3rem'],
  '4xl': ['3.75rem', '3.9rem'],
  score: ['4.5rem', '1'],
};
export const tokens = {
  colors: {
    canvas: '#F4F5F2',
    surface: '#FFFFFF',
    ink: '#121511',
    muted: '#62685E',
    line: '#DDE1D7',
    soft: '#ECEFE7',
    dark: '#141A15',
    'dark-muted': '#AEB8A9',
    accent: '#CDFA69',
    'accent-ink': '#121511',
    brand: '#121511',
    'on-brand': '#CDFA69',
    green: '#167447',
    orange: '#B84217',
    'orange-bright': '#FFAD7B',
    danger: '#B73535',
    'green-soft': '#E9F4E9',
    'orange-soft': '#FFF0E5',
    'danger-soft': '#FCECEC',
    transparent: 'transparent',
  },
  fontFamily: {
    sans: ['Inter', 'Arial', 'sans-serif'],
    display: ['Arial Black', 'Arial', 'sans-serif'],
    mono: ['ui-monospace', 'monospace'],
  },
  fontSize,
  spacing: {
    0: '0',
    px: '1px',
    '0.5': '0.125rem',
    1: '0.25rem',
    '1.5': '0.375rem',
    2: '0.5rem',
    '2.5': '0.625rem',
    3: '0.75rem',
    '3.5': '0.875rem',
    4: '1rem',
    5: '1.25rem',
    6: '1.5rem',
    7: '1.75rem',
    8: '2rem',
    9: '2.25rem',
    10: '2.5rem',
    11: '2.75rem',
    12: '3rem',
    14: '3.5rem',
    16: '4rem',
    20: '5rem',
    24: '6rem',
    28: '7rem',
    32: '8rem',
    40: '10rem',
    48: '12rem',
    56: '14rem',
    64: '16rem',
    72: '18rem',
    80: '20rem',
    96: '24rem',
  },
  borderRadius: {
    none: '0',
    sm: '0.375rem',
    DEFAULT: '0.75rem',
    lg: '1rem',
    xl: '1.5rem',
    full: '9999px',
  },
  boxShadow: { card: '0 2px 3px rgb(18 21 17 / 0.025)', float: '0 16px 40px rgb(18 21 17 / 0.16)' },
  layout: { maxContent: '100rem', scoreboard: 'minmax(0, 1fr) auto minmax(0, 1fr)' },
  motion: {
    fast: 180,
    score: 1600,
    pulse: 2000,
    toast: 4500,
    reconnectBase: 1000,
    reconnectMax: 30000,
  },
  chart: { width: 600, height: 190, pad: 30, tickFont: 10, labelFont: 9 },
};
export type ThemeMode = 'light' | 'dark';
export const themeStorageKey = 'sport247-theme';
export const palettes = {
  light: tokens.colors,
  dark: {
    ...tokens.colors,
    canvas: '#101711',
    surface: '#18211B',
    ink: '#EDF3EB',
    muted: '#B2BFAF',
    line: '#354438',
    soft: '#253228',
    green: '#9DE077',
    orange: '#FFAD7B',
    danger: '#FFA3A3',
    'green-soft': '#243D2A',
    'orange-soft': '#3E2B20',
    'danger-soft': '#43272C',
    brand: '#CDFA69',
    'on-brand': '#121511',
  },
} satisfies Record<ThemeMode, typeof tokens.colors>;
export const themeColor = (name: keyof typeof tokens.colors) =>
  name === 'transparent' ? 'transparent' : `rgb(var(--color-${name}))`;
export const tailwindColors = Object.fromEntries(
  Object.keys(tokens.colors).map((name) => [
    name,
    name === 'transparent' ? 'transparent' : `rgb(var(--color-${name}) / <alpha-value>)`,
  ]),
);
let mode: ThemeMode = 'light';
const listeners = new Set<() => void>();
function applyTheme(next: ThemeMode) {
  mode = next;
  const root = document.documentElement;
  root.dataset.theme = next;
  root.style.colorScheme = next;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', palettes[next].canvas);
  for (const [name, value] of Object.entries(palettes[next])) {
    if (value === 'transparent') continue;
    const rgb = [1, 3, 5].map((index) => parseInt(value.slice(index, index + 2), 16)).join(' ');
    root.style.setProperty(`--color-${name}`, rgb);
  }
  for (const listener of listeners) listener();
}
export const getTheme = () => mode;
export function setTheme(next: ThemeMode) {
  applyTheme(next);
  try {
    localStorage.setItem(themeStorageKey, next);
  } catch {
    /* Storage can be unavailable in private contexts. */
  }
}
export function subscribeTheme(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === themeStorageKey && (event.newValue === 'light' || event.newValue === 'dark'))
      applyTheme(event.newValue);
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}
export function installTheme() {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(themeStorageKey);
  } catch {
    /* Use the system preference. */
  }
  const initial =
    saved === 'light' || saved === 'dark'
      ? saved
      : window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
  applyTheme(initial);
  for (const [name, value] of Object.entries(tokens.motion))
    document.documentElement.style.setProperty(`--motion-${name}`, `${value}ms`);
}
