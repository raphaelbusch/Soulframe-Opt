export type ThemeId = 'soulframe' | 'dark' | 'light';

export const THEMES: ThemeId[] = ['soulframe', 'dark', 'light'];
export const DEFAULT_THEME: ThemeId = 'soulframe';
export const THEME_STORAGE_KEY = 'sf_theme_v2';

export function parseTheme(v: unknown): ThemeId {
  return THEMES.includes(v as ThemeId) ? (v as ThemeId) : DEFAULT_THEME;
}

/** Applies the theme classes to <html>. Soulframe builds on the dark variant. */
export function applyTheme(theme: ThemeId, root: HTMLElement = document.documentElement) {
  root.classList.toggle('dark', theme !== 'light');
  root.classList.toggle('theme-soulframe', theme === 'soulframe');
  root.dataset.theme = theme;
}
