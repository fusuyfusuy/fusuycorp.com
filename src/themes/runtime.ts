import { STORAGE_KEY, THEME_IDS, themeHref } from './registry';
import { resolveTheme } from './resolve';

function resolveVisual(choice: string): string {
  if (choice !== 'mix') return choice;
  return document.documentElement.dataset.pageWorld || 'mix';
}

/** The one authority that changes the active theme (dialog + terminal call this). */
export function setTheme(id: string, opts: { persist: boolean }): void {
  if (!THEME_IDS.includes(id as never)) throw new Error(`unknown theme: ${id}`);
  const visual = resolveVisual(id);
  document.documentElement.dataset.themeChoice = id;
  document.documentElement.dataset.theme = visual;
  const link = document.getElementById('theme-css') as HTMLLinkElement;
  link.href = themeHref(visual);
  if (opts.persist) localStorage.setItem(STORAGE_KEY, id);
  document.dispatchEvent(new CustomEvent('fc:themechange', { detail: id }));
}

export const activeTheme = (): string =>
  document.documentElement.dataset.themeChoice || document.documentElement.dataset.theme!;

/** What the page would show without ?theme=: the saved choice or the default. */
export function savedTheme(fallback: string): string {
  return resolveTheme(null, localStorage.getItem(STORAGE_KEY), THEME_IDS, fallback);
}
