// Tema terang/gelap: tersimpan di localStorage, default gelap.
const KEY = 'bs-theme';

export function initTheme() {
  const saved = localStorage.getItem(KEY);
  applyTheme(saved ?? 'dark');
}

export function currentTheme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

export function toggleTheme() {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  localStorage.setItem(KEY, next);
  applyTheme(next);
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  window.dispatchEvent(new CustomEvent('themechange', { detail: theme }));
}

/** Membaca nilai CSS variable (dipakai grafik agar warnanya ikut tema). */
export function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}
