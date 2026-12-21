export const LOCALES = ['tr', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'tr';

/** Route params for `[...locale]` pages: TR lives at the root, EN under /en. */
export const localeStaticPaths = () =>
  LOCALES.map((locale) => ({
    params: { locale: locale === DEFAULT_LOCALE ? undefined : locale },
    props: { locale },
  }));

/** `localePath('en', '/viblog')` -> '/en/viblog'; `localePath('tr', '/')` -> '/'. */
export function localePath(locale: Locale, path: string): string {
  if (locale === DEFAULT_LOCALE) return path;
  return path === '/' ? `/${locale}` : `/${locale}${path}`;
}

export const otherLocale = (locale: Locale): Locale => (locale === 'tr' ? 'en' : 'tr');
