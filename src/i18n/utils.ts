import { ui, defaultLocale, type Locale, type UIKey } from './ui';

export type { Locale, UIKey };

export function useTranslations(lang: Locale = defaultLocale) {
  return function t(key: UIKey): string {
    return ui[lang]?.[key] || ui[defaultLocale][key] || key;
  };
}

export function getLocalizedPath(currentPath: string, targetLang: Locale): string {
  // Clean path
  let path = currentPath.trim();
  if (!path.startsWith('/')) path = '/' + path;

  // Remove trailing slash if not root
  if (path.length > 1 && path.endsWith('/')) {
    path = path.slice(0, -1);
  }

  const isEnglish = path === '/en' || path.startsWith('/en/');

  if (targetLang === 'en') {
    if (isEnglish) return path;
    if (path === '/') return '/en';
    return `/en${path}`;
  } else {
    // Target is Turkish (root)
    if (!isEnglish) return path;
    if (path === '/en') return '/';
    return path.replace(/^\/en/, '') || '/';
  }
}

export function getLocaleFromPath(path: string): Locale {
  if (path === '/en' || path.startsWith('/en/')) {
    return 'en';
  }
  return 'tr';
}
