/**
 * Zero-Jank Cross-Browser Fullscreen & Plus Mode State Engine
 * Handles HTML5 Fullscreen API, Viewport CSS Fallback, Resize Dispatching, and Plus Mode Toggling.
 */

export function isElementFullscreen(el: HTMLElement): boolean {
  const doc = document as any;
  const fullscreenEl = doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement || doc.msFullscreenElement;
  return fullscreenEl === el || el.classList.contains('sandbox-fullscreen-fallback');
}

const activeToggleTimers = new Set<number>();

function scheduleTrackedTimeout(bucket: Set<number>, fn: () => void, ms: number): number {
  const id = window.setTimeout(() => {
    bucket.delete(id);
    fn();
  }, ms);
  bucket.add(id);
  return id;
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
    } catch {
      // Ignore native exit rejection when fallback CSS mode was active
    }
    container.classList.remove('sandbox-fullscreen-fallback');
    document.body.classList.remove('overflow-hidden');
  }

  // Trigger resize across all canvas listeners after layout paint
  scheduleTrackedTimeout(activeToggleTimers, () => {
    if (container.isConnected) {
      window.dispatchEvent(new Event('resize'));
    }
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
  let isAlreadyUnlocked = false;
  try {
    isAlreadyUnlocked = typeof window !== 'undefined' && sessionStorage.getItem(sessionKey) === 'true';
  } catch {
    isAlreadyUnlocked = false;
  }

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
      } catch {
        // Storage unavailable in private browsing or restricted iframe
      }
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
  const pendingTimers = new Set<number>();
  let isDisposed = false;

  // Surprise Plus Mode Unlock Engine (for sandboxes with plus mode)
  if (plusBtn && opts.sandboxId) {
    const sessionKey = `plus_unlocked_${opts.sandboxId}`;
    let alreadyUnlocked = false;
    try {
      alreadyUnlocked = typeof window !== 'undefined' && sessionStorage.getItem(sessionKey) === 'true';
    } catch {
      alreadyUnlocked = false;
    }

    if (alreadyUnlocked) {
      plusBtn.classList.remove('hidden');
      plusBtn.style.display = '';
    } else {
      plusBtn.classList.add('hidden');
      plusBtn.style.display = 'none';

      interactionCleanup = trackSandboxInteractions(container, opts.sandboxId, () => {
        if (isDisposed) return;
        plusBtn.classList.remove('hidden');
        plusBtn.style.display = '';
        plusBtn.classList.add('animate-bounce');
        scheduleTrackedTimeout(pendingTimers, () => plusBtn.classList.remove('animate-bounce'), 2500);

        if (plusToast) {
          plusToast.classList.remove('hidden');
          plusToast.style.display = '';
          scheduleTrackedTimeout(pendingTimers, () => {
            plusToast.classList.add('hidden');
            plusToast.style.display = 'none';
          }, 4000);
        }
      });
    }
  } else if (noPlusToast && opts.sandboxId) {
    // "Sorry, no plus mode" Easter egg for sandboxes without a plus mode
    const sessionKey = `no_plus_shown_${opts.sandboxId}`;
    let alreadyShown = false;
    try {
      alreadyShown = typeof window !== 'undefined' && sessionStorage.getItem(sessionKey) === 'true';
    } catch {
      alreadyShown = false;
    }

    if (!alreadyShown) {
      interactionCleanup = trackSandboxInteractions(
        container,
        opts.sandboxId,
        () => {
          if (isDisposed) return;
          noPlusToast.classList.remove('hidden');
          noPlusToast.style.display = 'inline-flex';
          scheduleTrackedTimeout(pendingTimers, () => {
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
    if (isDisposed) return;
    const full = isElementFullscreen(container);
    if (fsBtn) {
      fsBtn.setAttribute('aria-pressed', full ? 'true' : 'false');
      fsBtn.classList.toggle('bg-[#ffe600]', full);
      fsBtn.classList.toggle('text-black', full);
    }
    if (exitFsBtn) {
      exitFsBtn.classList.toggle('hidden', !full);
    }
    scheduleTrackedTimeout(pendingTimers, () => window.dispatchEvent(new Event('resize')), 30);
    scheduleTrackedTimeout(pendingTimers, () => window.dispatchEvent(new Event('resize')), 150);
  }

  const onFsClick = async () => {
    await toggleSandboxFullscreen(container);
    updateFsUI();
  };

  const onExitFsClick = async () => {
    if (isElementFullscreen(container)) {
      await toggleSandboxFullscreen(container);
      updateFsUI();
    }
  };

  fsBtn?.addEventListener('click', onFsClick);
  exitFsBtn?.addEventListener('click', onExitFsClick);

  document.addEventListener('fullscreenchange', updateFsUI);
  document.addEventListener('webkitfullscreenchange', updateFsUI);
  document.addEventListener('mozfullscreenchange', updateFsUI);
  document.addEventListener('MSFullscreenChange', updateFsUI);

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
  const onPlusClick = () => {
    const isPlus = container.getAttribute('data-plus-active') === 'true';
    const nextState = !isPlus;
    container.setAttribute('data-plus-active', nextState ? 'true' : 'false');
    plusBtn?.setAttribute('aria-pressed', nextState ? 'true' : 'false');

    const event = new CustomEvent('sandbox:plus-toggle', {
      detail: { active: nextState, slug: opts.sandboxId },
      bubbles: true
    });
    container.dispatchEvent(event);

    if (opts.onPlusToggle) opts.onPlusToggle(nextState);
  };

  if (plusBtn) {
    plusBtn.addEventListener('click', onPlusClick);
  }

  // Return teardown function for astro:before-swap
  return () => {
    isDisposed = true;
    pendingTimers.forEach((id) => window.clearTimeout(id));
    pendingTimers.clear();
    activeToggleTimers.forEach((id) => window.clearTimeout(id));
    activeToggleTimers.clear();

    const doc = document as any;
    const fsEl = doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement || doc.msFullscreenElement;
    if (fsEl === container) {
      try {
        if (doc.exitFullscreen) doc.exitFullscreen().catch(() => {});
        else if (doc.webkitExitFullscreen) doc.webkitExitFullscreen();
        else if (doc.mozCancelFullScreen) doc.mozCancelFullScreen();
        else if (doc.msExitFullscreen) doc.msExitFullscreen();
      } catch {
        // Ignore teardown exit failure
      }
    }

    container.classList.remove('sandbox-fullscreen-fallback');
    document.body.classList.remove('overflow-hidden');
    interactionCleanup();
    fsBtn?.removeEventListener('click', onFsClick);
    exitFsBtn?.removeEventListener('click', onExitFsClick);
    plusBtn?.removeEventListener('click', onPlusClick);
    document.removeEventListener('fullscreenchange', updateFsUI);
    document.removeEventListener('webkitfullscreenchange', updateFsUI);
    document.removeEventListener('mozfullscreenchange', updateFsUI);
    document.removeEventListener('MSFullscreenChange', updateFsUI);
    window.removeEventListener('keydown', keyHandler);
  };
}
