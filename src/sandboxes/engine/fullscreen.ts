/**
 * Greenroom Sandbox Engine — Fullscreen Utilities & Fallback Teardown.
 */

import { warnOnce } from './diagnostics.ts';

type VendorDocument = Document & {
  webkitFullscreenElement?: Element | null;
  mozFullScreenElement?: Element | null;
  msFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

export type VendorFullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

export function getFullscreenElement(): Element | null {
  const doc = document as VendorDocument;
  return (
    doc.fullscreenElement ??
    doc.webkitFullscreenElement ??
    doc.mozFullScreenElement ??
    doc.msFullscreenElement ??
    null
  );
}

export function isContainerFullscreen(container: HTMLElement): boolean {
  return (
    getFullscreenElement() === container ||
    container.classList.contains('sandbox-fullscreen-fallback')
  );
}

export function applyFallbackFullscreen(container: HTMLElement): void {
  container.classList.add('sandbox-fullscreen-fallback');
  document.body.classList.add('overflow-hidden');
}

export function clearFallbackFullscreen(container: HTMLElement): void {
  container.classList.remove('sandbox-fullscreen-fallback');
  document.body.classList.remove('overflow-hidden');
}

export function exitNativeFullscreenSafe(container: HTMLElement, slug: string): void {
  if (getFullscreenElement() !== container) return;
  const doc = document as VendorDocument;
  try {
    if (typeof doc.exitFullscreen === 'function') {
      doc.exitFullscreen().catch((err) => {
        warnOnce(`fs-teardown-${slug}`, 'exitFullscreen failed during teardown', err);
      });
    } else if (typeof doc.webkitExitFullscreen === 'function') {
      doc.webkitExitFullscreen();
    }
  } catch (err) {
    warnOnce(`fs-teardown-sync-${slug}`, 'Fullscreen teardown threw', err);
  }
}

export async function exitNativeFullscreenAsync(container: HTMLElement, slug: string): Promise<void> {
  if (getFullscreenElement() !== container) return;
  const doc = document as VendorDocument;
  try {
    if (typeof doc.exitFullscreen === 'function') {
      await doc.exitFullscreen();
    } else if (typeof doc.webkitExitFullscreen === 'function') {
      await doc.webkitExitFullscreen();
    }
  } catch (err) {
    warnOnce(`fullscreen-exit-${slug}`, 'Native exitFullscreen rejected', err);
  }
}

export function syncFullscreenButtons(
  container: HTMLElement,
  fsBtn: HTMLButtonElement | null,
  exitFsBtn: HTMLButtonElement | null
): void {
  const full = isContainerFullscreen(container);
  if (fsBtn) {
    fsBtn.setAttribute('aria-pressed', full ? 'true' : 'false');
    fsBtn.classList.toggle('bg-[#ffe600]', full);
    fsBtn.classList.toggle('bg-white', !full);
  }
  if (exitFsBtn) {
    exitFsBtn.classList.toggle('hidden', !full);
  }
}
