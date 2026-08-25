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

export function bindSandboxControls(container: HTMLElement, opts: {
  fullscreenBtnId?: string;
  exitFullscreenBtnId?: string;
  plusToggleBtnId?: string;
  onPlusToggle?: (active: boolean) => void;
}) {
  const fsBtn = opts.fullscreenBtnId ? document.getElementById(opts.fullscreenBtnId) : null;
  const exitFsBtn = opts.exitFullscreenBtnId ? document.getElementById(opts.exitFullscreenBtnId) : null;
  const plusBtn = opts.plusToggleBtnId ? document.getElementById(opts.plusToggleBtnId) : null;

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
    setTimeout(() => window.dispatchEvent(new Event('resize')), 50);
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
    document.removeEventListener('fullscreenchange', updateFsUI);
    document.removeEventListener('webkitfullscreenchange', updateFsUI);
    window.removeEventListener('keydown', keyHandler);
  };
}
