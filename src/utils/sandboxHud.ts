/**
 * Standardized Zero-Jank Sandbox HUD Engine (Option A: Responsive Docking)
 * - Mobile (< 768px): Docks below canvas in normal document flow, starts collapsed by default.
 * - Desktop (>= 768px): Floats top-left over canvas, collapsible to a persistent compact pill.
 * - Fullscreen: Transitions to compact overlay pill across all screen sizes.
 * - Keyboard: Tab key toggles HUD (with input/textarea focus guards).
 */

export interface SandboxHudOptions {
  hudId: string;
  headerId?: string;
  bodyId?: string;
  toggleBtnId?: string;
  defaultCollapsedMobile?: boolean; // Defaults to true
  onToggle?: (isCollapsed: boolean) => void;
}

export function initSandboxHud(opts: SandboxHudOptions): () => void {
  const hud = document.getElementById(opts.hudId);
  if (!hud) return () => {};

  const prevCleanup = (hud as unknown as { __hudCleanup?: () => void }).__hudCleanup;
  if (typeof prevCleanup === 'function') {
    prevCleanup();
  }

  const header = opts.headerId ? document.getElementById(opts.headerId) : hud.querySelector('[id$="-hud-header"]');
  const body = opts.bodyId ? document.getElementById(opts.bodyId) : hud.querySelector('[id$="-hud-body"]');
  const toggleBtn = opts.toggleBtnId ? document.getElementById(opts.toggleBtnId) : hud.querySelector('button[id*="toggle-hud"]');

  const isMobile = typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 767px)').matches;
  let isCollapsed = opts.defaultCollapsedMobile !== undefined ? opts.defaultCollapsedMobile : isMobile;

  function updateUI(collapsed: boolean) {
    isCollapsed = collapsed;

    if (body) {
      body.classList.toggle('hidden', isCollapsed);
    }

    if (toggleBtn) {
      toggleBtn.textContent = isCollapsed ? '[ ＋ ]' : '[ − ]';
      toggleBtn.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
    }

    if (header) {
      // Streamline pill padding when collapsed
      header.classList.toggle('mb-3', !isCollapsed);
      header.classList.toggle('pb-2', !isCollapsed);
      header.classList.toggle('border-b-2', !isCollapsed);
    }

    if (opts.onToggle) {
      opts.onToggle(isCollapsed);
    }
  }

  // Set initial state
  updateUI(isCollapsed);

  function toggle(forceState?: boolean) {
    const nextState = forceState !== undefined ? forceState : !isCollapsed;
    updateUI(nextState);
  }

  const onBtnClick = (e: MouseEvent) => {
    e.stopPropagation();
    toggle();
  };

  const onHeaderClick = (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, input, select, textarea, a')) return;
    toggle();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Tab' && !e.ctrlKey && !e.altKey && !e.metaKey) {
      if (!hud.isConnected) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      toggle();
    }
  };

  toggleBtn?.addEventListener('click', onBtnClick as EventListener);
  header?.addEventListener('click', onHeaderClick as EventListener);
  window.addEventListener('keydown', onKeyDown);

  let tornDown = false;
  const teardown = () => {
    if (tornDown) return;
    tornDown = true;
    toggleBtn?.removeEventListener('click', onBtnClick as EventListener);
    header?.removeEventListener('click', onHeaderClick as EventListener);
    window.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('astro:before-swap', teardown);
    delete (hud as unknown as { __hudCleanup?: () => void }).__hudCleanup;
  };

  (hud as unknown as { __hudCleanup?: () => void }).__hudCleanup = teardown;
  document.addEventListener('astro:before-swap', teardown, { once: true });

  return teardown;
}
