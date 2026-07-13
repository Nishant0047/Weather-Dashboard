import { getTheme, setTheme } from './storage.js';

export function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#0b1220' : '#eef2f8');
}

export function initTheme() {
  const theme = getTheme();
  applyTheme(theme);
  return theme;
}

export function toggleTheme() {
  const current = getTheme();
  const next = current === 'dark' ? 'light' : 'dark';
  setTheme(next);
  applyTheme(next);
  return next;
}
