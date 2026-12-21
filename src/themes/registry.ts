import type { Locale } from '../i18n/locale';

/**
 * Single source of selectable themes. A theme is one stylesheet at
 * `public/themes/<id>/theme.css`, scoped under `[data-theme="<id>"]`, carrying
 * its own @font-face rules (fonts sit next to it). Markup never changes per theme.
 * Add an entry only when its stylesheet styles every page type.
 */
export interface ThemeSpec {
  id: string;
  label: Record<Locale, string>;
}

export const THEMES = [
  { id: 'win95', label: { tr: 'Windows 95', en: 'Windows 95' } },
] as const satisfies readonly ThemeSpec[];

export type ThemeId = (typeof THEMES)[number]['id'];
export const DEFAULT_THEME: ThemeId = 'win95';
export const THEME_IDS: readonly ThemeId[] = THEMES.map((t) => t.id);
export const STORAGE_KEY = 'fc-theme';
export const themeHref = (id: string) => `/themes/${id}/theme.css`;
