import type { Locale } from './locale';

/** Chrome shared by every page. Theme-neutral wording: every theme renders these same words. */
export const SHELL = {
  tr: {
    skip: 'İçeriğe geç',
    nav: { home: 'Ana sayfa', viblog: 'Viblog', discussions: 'Münazaralar', sandboxes: 'Deneyler', agents: 'Ajanlar' },
    navLabel: 'Ana menü',
    switchLocale: 'English',
    settings: 'Tema',
    dialogTitle: 'Görünüm Ayarları',
    dialogLegend: 'Tema seç',
    ok: 'Tamam',
    cancel: 'İptal',
    apply: 'Uygula',
    shellHint: 'Terminal için ~ tuşuna bas.',
    footer: 'Statik HTML. İzleyici yok, çerez yok.',
    source: 'Kaynak kodu',
  },
  en: {
    skip: 'Skip to content',
    nav: { home: 'Home', viblog: 'Viblog', discussions: 'Debates', sandboxes: 'Sandboxes', agents: 'Agents' },
    navLabel: 'Main menu',
    switchLocale: 'Türkçe',
    settings: 'Theme',
    dialogTitle: 'Display Properties',
    dialogLegend: 'Choose a theme',
    ok: 'OK',
    cancel: 'Cancel',
    apply: 'Apply',
    shellHint: 'Press ~ to open the terminal.',
    footer: 'Static HTML. No trackers, no cookies.',
    source: 'Source code',
  },
} as const satisfies Record<Locale, unknown>;
