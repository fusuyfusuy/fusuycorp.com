import type { Locale } from '../i18n/locale';

/**
 * Single source of selectable themes.
 * Every theme has one stylesheet at `public/themes/<id>/theme.css`, scoped under
 * `[data-theme="<id>"]`, carrying its own @font-face rules. Markup never changes per theme.
 */
export interface ThemeSpec {
  id: string;
  label: Record<Locale, string>;
}

export const THEMES = [
  { id: 'win95', label: { tr: 'Windows 95 (Varsayılan)', en: 'Windows 95 (Default)' } },
  { id: 'punk-zine', label: { tr: 'Punk Fanzin (1977)', en: 'Punk Zine (1977)' } },
  { id: 'y2k-chrome', label: { tr: 'Y2K Sıvı Krom (1999)', en: 'Y2K Liquid Chrome (1999)' } },
  { id: 'bauhaus', label: { tr: 'Bauhaus (1923)', en: 'Bauhaus (1923)' } },
  { id: 'baroque', label: { tr: 'Barok Kabine (1640)', en: 'Baroque Cabinet (1640)' } },
  { id: 'crt-teletext', label: { tr: 'CRT Teletext (1984)', en: 'CRT Teletext (1984)' } },
  { id: 'risograph', label: { tr: 'Risograph (2 Mürekkep)', en: 'Risograph (2-Ink)' } },
  { id: 'receipt-vault', label: { tr: 'Termal Makbuz', en: 'Thermal Receipt' } },
  { id: 'arcade-vapor', label: { tr: 'Arcade Kabini (1986)', en: 'Arcade Cabinet (1986)' } },
  { id: 'constructivist-pit', label: { tr: 'Konstrüktivist Tutanak', en: 'Constructivist Docket' } },
  { id: 'win95-baroque', label: { tr: 'Win95 Altın Sunak', en: 'Win95 Gilded Altar' } },
  { id: 'mix', label: { tr: 'Karma (Her Sayfa Kendi Dünyasında)', en: 'Mix (Curated World per Page)' } },
] as const satisfies readonly ThemeSpec[];

export type ThemeId = (typeof THEMES)[number]['id'];
export const DEFAULT_THEME: ThemeId = 'win95';
export const THEME_IDS: readonly ThemeId[] = THEMES.map((t) => t.id);
export const STORAGE_KEY = 'fc-theme';
export const themeHref = (id: string) => `/themes/${id}/theme.css`;

/** Assigned world for each page type when the user chooses `mix`. */
export const PAGE_WORLD: Record<string, ThemeId> = {
  home: 'mix',
  'viblog-index': 'risograph',
  'viblog-essay': 'risograph',
  'discussions-index': 'constructivist-pit',
  'discussion-detail': 'constructivist-pit',
  agents: 'baroque',
  'sandboxes-index': 'arcade-vapor',
  'sandbox-stage': 'arcade-vapor',
  'not-found': 'win95-baroque',
};
