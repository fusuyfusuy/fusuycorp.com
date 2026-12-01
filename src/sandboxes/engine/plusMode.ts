/**
 * Greenroom Sandbox Engine — Plus Mode Storage & Action-Bar UI Helpers.
 */

import { warnOnce } from './diagnostics.ts';
import type { Locale } from './types.ts';

export function safeStorageGet(key: string, slug: string): string | null {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return null;
    return window.sessionStorage.getItem(key);
  } catch (err) {
    warnOnce(`storage-get-${slug}`, 'sessionStorage.getItem unavailable', err);
    return null;
  }
}

export function safeStorageSet(key: string, value: string, slug: string): void {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return;
    window.sessionStorage.setItem(key, value);
  } catch (err) {
    warnOnce(`storage-set-${slug}`, 'sessionStorage.setItem unavailable', err);
  }
}

export function syncPlusButtonUi(
  stageRoot: HTMLElement,
  locale: Locale,
  active: boolean
): void {
  const plusBtn = stageRoot.querySelector<HTMLButtonElement>('[data-greenroom-plus-btn]');
  if (!plusBtn) return;
  plusBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
  plusBtn.classList.toggle('bg-[#10b981]', active);
  plusBtn.classList.toggle('text-black', active);
  plusBtn.classList.toggle('bg-[#ff2a85]', !active);
  plusBtn.classList.toggle('text-white', !active);
  plusBtn.classList.toggle('plus-mode-pulse', !active);

  const indicator = plusBtn.querySelector<HTMLElement>('.plus-status-indicator');
  if (indicator) {
    indicator.textContent =
      locale === 'en'
        ? active
          ? '← STANDARD MODE'
          : 'ACTIVATE PLUS →'
        : active
          ? '← STANDART MODA DÖN'
          : 'PLUS MODA GEÇ →';
  }
}

export function revealPlusButton(
  plusBtn: HTMLButtonElement,
  plusToast: HTMLElement | null,
  animate: boolean,
  schedule: (fn: () => void, ms: number) => number
): void {
  plusBtn.classList.remove('hidden');
  plusBtn.style.display = '';
  if (!animate) return;
  plusBtn.classList.add('animate-bounce');
  schedule(() => plusBtn.classList.remove('animate-bounce'), 2500);
  if (plusToast) {
    plusToast.classList.remove('hidden');
    plusToast.style.display = '';
    schedule(() => {
      plusToast.classList.add('hidden');
      plusToast.style.display = 'none';
    }, 4000);
  }
}

export function showNoPlusNotice(
  noPlusToast: HTMLElement,
  schedule: (fn: () => void, ms: number) => number
): void {
  noPlusToast.classList.remove('hidden');
  noPlusToast.style.display = 'inline-flex';
  schedule(() => {
    noPlusToast.classList.add('hidden');
    noPlusToast.style.display = 'none';
  }, 5000);
}
