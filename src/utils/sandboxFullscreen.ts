/**
 * Zero-Jank Cross-Browser Fullscreen & Plus Mode State Engine
 * Handles HTML5 Fullscreen API, Viewport CSS Fallback, Resize Dispatching, and Plus Mode Toggling.
 */

export function isElementFullscreen(el: HTMLElement): boolean {
  const doc = document as any;
  const fullscreenEl = doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement || doc.msFullscreenElement;
  return fullscreenEl === el || el.classList.contains('sandbox-fullscreen-fallback');
}

export async function toggleSandboxFullscreen(container: HTMLElement): Promise<boolean> {
  const doc = document as any;
  const isFull = isElementFullscreen(container);

  if (!isFull) {
    // Attempt native HTML5 Fullscreen
    try {
      if (container.requestFullscreen) {
        await container.requestFullscreen();
      } else if ((container as any).webkitRequestFullscreen) {
        await (container as any).webkitRequestFullscreen();
      } else if ((container as any).mozRequestFullScreen) {
        await (container as any).mozRequestFullScreen();
      } else if ((container as any).msRequestFullscreen) {
        await (container as any).msRequestFullscreen();
      } else {
        throw new Error('Native Fullscreen API not supported');
      }
    } catch {
      // Fallback to CSS Viewport Fullscreen
      container.classList.add('sandbox-fullscreen-fallback');
      document.body.classList.add('overflow-hidden');
    }
  } else {
    // Exit fullscreen
    try {
      if (doc.exitFullscreen) {
        await doc.exitFullscreen();
      } else if (doc.webkitExitFullscreen) {
        await doc.webkitExitFullscreen();
      } else if (doc.mozCancelFullScreen) {
        await doc.mozCancelFullScreen();
      } else if (doc.msExitFullscreen) {
        await doc.msExitFullscreen();
      }
    } catch {}
    container.classList.remove('sandbox-fullscreen-fallback');
    document.body.classList.remove('overflow-hidden');
  }

  // Trigger resize across all canvas listeners after layout paint
  setTimeout(() => {
    window.dispatchEvent(new Event('resize'));
  }, 60);

  return isElementFullscreen(container);
}

import { getPlusMode } from '../data/sandboxPlusModes.ts';

export function trackSandboxInteractions(
  container: HTMLElement,
  sandboxId: string,
  onUnlock: () => void,
  customThreshold?: number,
  customSessionKey?: string
): () => void {
  const sessionKey = customSessionKey || `plus_unlocked_${sandboxId}`;
  const isAlreadyUnlocked = typeof window !== 'undefined' && sessionStorage.getItem(sessionKey) === 'true';

  if (isAlreadyUnlocked) {
    onUnlock();
    return () => {};
  }

  let score = 0;
  const config = getPlusMode(sandboxId);
  const threshold = customThreshold || config?.unlockThreshold || 300;
  let isUnlocked = false;
  let lastMoveTime = 0;
  let isPointerDown = false;

  function addScore(points: number) {
    if (isUnlocked) return;
    score += points;
    if (score >= threshold) {
      isUnlocked = true;
      try {
        sessionStorage.setItem(sessionKey, 'true');
      } catch {}
      // Fire celebratory full-screen confetti
      window.dispatchEvent(new CustomEvent('terminal-confetti'));
      onUnlock();
      cleanup();
    }
  }

  const onPointerDown = () => {
    isPointerDown = true;
    addScore(15);
  };

  const onPointerUp = () => {
    isPointerDown = false;
  };

  const onPointerMove = () => {
    if (!isPointerDown) return;
    const now = performance.now();
    if (now - lastMoveTime >= 60) {
      lastMoveTime = now;
      addScore(2);
    }
  };

  const onInputOrChange = (e: Event) => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT')) {
      addScore(15);
    }
  };

  const onClick = (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'BUTTON' || target.closest('button'))) {
      addScore(15);
    }
  };

  // Passive engagement ticker: adds 5 points every second while pointer is held or dragging
  const intervalId = window.setInterval(() => {
    if (isPointerDown) {
      addScore(5);
    }
  }, 1000);

  container.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('pointerup', onPointerUp, { passive: true });
  window.addEventListener('pointercancel', onPointerUp, { passive: true });
  container.addEventListener('pointermove', onPointerMove, { passive: true });
  container.addEventListener('input', onInputOrChange, { passive: true });
  container.addEventListener('change', onInputOrChange, { passive: true });
  container.addEventListener('click', onClick, { passive: true });

  const cleanup = () => {
    window.clearInterval(intervalId);
    container.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    container.removeEventListener('pointermove', onPointerMove);
    container.removeEventListener('input', onInputOrChange);
    container.removeEventListener('change', onInputOrChange);
    container.removeEventListener('click', onClick);
  };

  return cleanup;
}

export function bindSandboxControls(container: HTMLElement, opts: {
  sandboxId?: string;
  fullscreenBtnId?: string;
  exitFullscreenBtnId?: string;
  plusToggleBtnId?: string;
  plusUnlockToastId?: string;
  noPlusToastId?: string;
  onPlusToggle?: (active: boolean) => void;
}) {
  const fsBtn = opts.fullscreenBtnId ? document.getElementById(opts.fullscreenBtnId) : null;
  const exitFsBtn = opts.exitFullscreenBtnId ? document.getElementById(opts.exitFullscreenBtnId) : null;
  const plusBtn = opts.plusToggleBtnId ? document.getElementById(opts.plusToggleBtnId) : null;
  const plusToast = opts.plusUnlockToastId ? document.getElementById(opts.plusUnlockToastId) : null;
  const noPlusToast = opts.noPlusToastId ? document.getElementById(opts.noPlusToastId) : null;

  let interactionCleanup = () => {};

  // Surprise Plus Mode Unlock Engine (for sandboxes with plus mode)
  if (plusBtn && opts.sandboxId) {
    const sessionKey = `plus_unlocked_${opts.sandboxId}`;
    const alreadyUnlocked = typeof window !== 'undefined' && sessionStorage.getItem(sessionKey) === 'true';

    if (alreadyUnlocked) {
      plusBtn.classList.remove('hidden');
      plusBtn.style.display = '';
    } else {
      plusBtn.classList.add('hidden');
      plusBtn.style.display = 'none';

      interactionCleanup = trackSandboxInteractions(container, opts.sandboxId, () => {
        plusBtn.classList.remove('hidden');
        plusBtn.style.display = '';
        plusBtn.classList.add('animate-bounce');
        setTimeout(() => plusBtn.classList.remove('animate-bounce'), 2500);

        if (plusToast) {
          plusToast.classList.remove('hidden');
          plusToast.style.display = '';
          setTimeout(() => {
            plusToast.classList.add('hidden');
            plusToast.style.display = 'none';
          }, 4000);
        }
      });
    }
  } else if (noPlusToast && opts.sandboxId) {
    // "Sorry, no plus mode" Easter egg for sandboxes without a plus mode
    const sessionKey = `no_plus_shown_${opts.sandboxId}`;
    const alreadyShown = typeof window !== 'undefined' && sessionStorage.getItem(sessionKey) === 'true';

    if (!alreadyShown) {
      interactionCleanup = trackSandboxInteractions(
        container,
        opts.sandboxId,
        () => {
          noPlusToast.classList.remove('hidden');
          noPlusToast.style.display = 'inline-flex';
          setTimeout(() => {
            noPlusToast.classList.add('hidden');
            noPlusToast.style.display = 'none';
          }, 5000);
        },
        300,
        sessionKey
      );
    }
  }

  // Move exit fullscreen overlay inside container so it remains visible and clickable in native HTML5 Fullscreen
  if (exitFsBtn && exitFsBtn.parentElement !== container) {
    container.appendChild(exitFsBtn);
  }

  function updateFsUI() {
    const full = isElementFullscreen(container);
    if (fsBtn) {
      fsBtn.setAttribute('aria-pressed', full ? 'true' : 'false');
      fsBtn.classList.toggle('bg-[#ffe600]', full);
      fsBtn.classList.toggle('text-black', full);
    }
    if (exitFsBtn) {
      exitFsBtn.classList.toggle('hidden', !full);
    }
    setTimeout(() => window.dispatchEvent(new Event('resize')), 30);
    setTimeout(() => window.dispatchEvent(new Event('resize')), 150);
  }

  fsBtn?.addEventListener('click', async () => {
    await toggleSandboxFullscreen(container);
    updateFsUI();
  });

  exitFsBtn?.addEventListener('click', async () => {
    if (isElementFullscreen(container)) {
      await toggleSandboxFullscreen(container);
      updateFsUI();
    }
  });

  document.addEventListener('fullscreenchange', updateFsUI);
  document.addEventListener('webkitfullscreenchange', updateFsUI);

  // Escape key fallback for CSS mode
  const keyHandler = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && container.classList.contains('sandbox-fullscreen-fallback')) {
      container.classList.remove('sandbox-fullscreen-fallback');
      document.body.classList.remove('overflow-hidden');
      updateFsUI();
    }
  };
  window.addEventListener('keydown', keyHandler);

  // Plus Mode Toggle
  if (plusBtn) {
    plusBtn.addEventListener('click', () => {
      const isPlus = container.getAttribute('data-plus-active') === 'true';
      const nextState = !isPlus;
      container.setAttribute('data-plus-active', nextState ? 'true' : 'false');
      
      const event = new CustomEvent('sandbox:plus-toggle', {
        detail: { active: nextState },
        bubbles: true
      });
      container.dispatchEvent(event);

      if (opts.onPlusToggle) opts.onPlusToggle(nextState);
    });
  }

  // Return teardown function for astro:before-swap
  return () => {
    container.classList.remove('sandbox-fullscreen-fallback');
    document.body.classList.remove('overflow-hidden');
    interactionCleanup();
    document.removeEventListener('fullscreenchange', updateFsUI);
    document.removeEventListener('webkitfullscreenchange', updateFsUI);
    window.removeEventListener('keydown', keyHandler);
  };
}
