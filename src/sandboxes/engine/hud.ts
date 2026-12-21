/**
 * Greenroom Sandbox Engine — Declarative Brutalist Responsive Docking HUD.
 * Coordinates header/transport/control composition, WCAG-safe Tab toggle,
 * 2-pass Plus Mode select reconciliation, and clean listener disposal.
 */

import { warnOnce } from './diagnostics.ts';
import {
  createHudHeader,
  createPlusBanner,
  createTransportBar,
  pickText,
  renderControlElement,
  TONE_CLASSES,
} from './controls.ts';
import type { ControlSpec, ControlValue, Locale, LocalizedText, ReadoutItemSpec } from './types.ts';

export interface HudCallbacks {
  onControl: (id: string, value: ControlValue) => void;
  onPreset: (controlId: string, presetId: string) => void;
  onAction: (id: string) => void;
  onTogglePause: () => void;
  onStepOnce: () => void;
  onReset: () => void;
  onToggleAudio: () => void;
}

export interface HudOptions {
  slug: string;
  locale: Locale;
  title: LocalizedText;
  tip?: LocalizedText;
  accentColor: string;
  controls: readonly ControlSpec[];
  showTransport: boolean;
  showAudioToggle: boolean;
  defaultCollapsedMobile?: boolean;
  callbacks: HudCallbacks;
}

export interface HudController {
  getValue: (id: string) => ControlValue | undefined;
  setValue: (id: string, value: ControlValue) => void;
  setActivePreset: (controlId: string, presetId: string) => void;
  setReadout: (id: string, value: string, tone?: ReadoutItemSpec['tone']) => void;
  setStatus: (text: string, tone?: 'cyan' | 'yellow' | 'pink' | 'lime') => void;
  setFps: (fps: number) => void;
  setPaused: (paused: boolean) => void;
  setAudioState: (unlocked: boolean, muted: boolean) => void;
  setPlusActive: (active: boolean) => void;
  setCollapsed: (collapsed: boolean) => void;
  isCollapsed: () => boolean;
  getSlot: (controlId: string) => HTMLElement | null;
  dispose: () => void;
}

const STATUS_TONE_CLASSES: Record<'cyan' | 'yellow' | 'pink' | 'lime', string> = {
  cyan: 'bg-black text-[#00f0ff]',
  yellow: 'bg-[#ffe600] text-black',
  pink: 'bg-[#ff2a85] text-white',
  lime: 'bg-[#10b981] text-black',
};

const INTERACTIVE_TAB_SELECTOR =
  'button, a, input, textarea, select, summary, [tabindex], [contenteditable]';

export function createSandboxHud(hudRoot: HTMLElement, opts: HudOptions): HudController {
  const { locale, callbacks } = opts;
  const isEn = locale === 'en';
  const cleanups: Array<() => void> = [];

  const values = new Map<string, ControlValue>();
  const controlUpdaters = new Map<string, (value: ControlValue) => void>();
  const presetUpdaters = new Map<string, (presetId: string) => void>();
  const readoutValueEls = new Map<string, HTMLElement>();
  const slotEls = new Map<string, HTMLElement>();
  const plusOnlyNodes: HTMLElement[] = [];
  const plusOnlySelectOptions: Array<{ option: HTMLOptionElement; select: HTMLSelectElement }> = [];

  hudRoot.innerHTML = '';

  const isMobile =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(max-width: 767px)').matches;

  let collapsed = opts.defaultCollapsedMobile !== undefined ? opts.defaultCollapsedMobile && isMobile : isMobile;
  let disposed = false;

  const listen = <T extends EventTarget>(
    target: T,
    type: string,
    handler: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions
  ) => {
    target.addEventListener(type, handler, options);
    cleanups.push(() => target.removeEventListener(type, handler, options));
  };

  const { header, audioBtn, statusBadge, fpsBadge, toggleBtn } = createHudHeader(
    {
      locale,
      isEn,
      title: opts.title,
      accentColor: opts.accentColor,
      showAudioToggle: opts.showAudioToggle,
      callbacks,
    },
    listen
  );
  hudRoot.appendChild(header);

  const body = document.createElement('div');
  body.className = 'space-y-3';
  hudRoot.appendChild(body);

  let pauseBtn: HTMLButtonElement | null = null;
  if (opts.showTransport) {
    const transport = createTransportBar(isEn, callbacks, listen);
    pauseBtn = transport.pauseBtn;
    body.appendChild(transport.element);
  }

  const plusBanner = createPlusBanner(isEn);
  body.appendChild(plusBanner);

  const buildCtx = {
    slug: opts.slug,
    locale,
    isEn,
    callbacks,
    values,
    controlUpdaters,
    presetUpdaters,
    readoutValueEls,
    slotEls,
    plusOnlyNodes,
    plusOnlySelectOptions,
    listen,
  };
  for (const spec of opts.controls) {
    body.appendChild(renderControlElement(spec, buildCtx));
  }

  if (opts.tip) {
    const tipEl = document.createElement('p');
    tipEl.className =
      'text-[10px] leading-snug text-neutral-600 border-t-2 border-black pt-2 font-mono';
    tipEl.textContent = pickText(opts.tip, locale);
    body.appendChild(tipEl);
  }

  function applyCollapsed(next: boolean): void {
    collapsed = next;
    body.classList.toggle('hidden', collapsed);
    toggleBtn.textContent = collapsed ? '[ ＋ ]' : '[ − ]';
    toggleBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    header.classList.toggle('mb-3', !collapsed);
    header.classList.toggle('pb-2', !collapsed);
    header.classList.toggle('border-b-2', !collapsed);
  }

  applyCollapsed(collapsed);

  listen(toggleBtn, 'click', (e) => {
    e.stopPropagation();
    applyCollapsed(!collapsed);
  });

  listen(header, 'click', (e) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, input, select, textarea, a')) return;
    applyCollapsed(!collapsed);
  });

  listen(window, 'keydown', (ev) => {
    const e = ev as KeyboardEvent;
    if (e.key !== 'Tab' || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
    if (!hudRoot.isConnected || disposed) return;
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'BUTTON' ||
        target.isContentEditable ||
        Boolean(target.closest(INTERACTIVE_TAB_SELECTOR)))
    ) {
      return;
    }
    e.preventDefault();
    applyCollapsed(!collapsed);
  });

  return {
    getValue: (id) => values.get(id),
    setValue(id, value) {
      const updater = controlUpdaters.get(id);
      if (updater) updater(value);
      else values.set(id, value);
    },
    setActivePreset(controlId, presetId) {
      presetUpdaters.get(controlId)?.(presetId);
    },
    setReadout(id, value, tone) {
      const el = readoutValueEls.get(id);
      if (!el) return;
      el.textContent = value;
      if (tone) el.className = `text-xs font-black tabular-nums truncate ${TONE_CLASSES[tone]}`;
    },
    setStatus(text, tone = 'cyan') {
      statusBadge.textContent = text;
      statusBadge.className = `px-1.5 py-0.5 font-bold text-[10px] uppercase border border-black hidden sm:inline-block ${STATUS_TONE_CLASSES[tone]}`;
    },
    setFps(fps) {
      if (Number.isFinite(fps)) fpsBadge.textContent = `${Math.round(fps)} FPS`;
    },
    setPaused(paused) {
      if (!pauseBtn) return;
      pauseBtn.textContent = paused
        ? isEn ? '▶ PLAY' : '▶ DEVAM'
        : isEn ? '⏸ PAUSE' : '⏸ DURAKLAT';
      pauseBtn.classList.toggle('bg-[#ffe600]', paused);
      pauseBtn.classList.toggle('bg-white', !paused);
    },
    setAudioState(unlocked, muted) {
      if (!audioBtn) return;
      const active = unlocked && !muted;
      audioBtn.textContent = active
        ? isEn ? '🔊 ON' : '🔊 AÇIK'
        : isEn ? '🔇 OFF' : '🔇 KAPALI';
      audioBtn.classList.toggle('bg-[#10b981]', active);
      audioBtn.classList.toggle('bg-[#ffe600]', !active);
    },
    setPlusActive(active) {
      plusBanner.classList.toggle('hidden', !active);
      for (const node of plusOnlyNodes) {
        node.classList.toggle('hidden', !active);
      }
      for (const { option } of plusOnlySelectOptions) {
        option.hidden = !active;
        option.disabled = !active;
      }
      if (!active) {
        const reconciled = new Set<HTMLSelectElement>();
        for (const { option, select } of plusOnlySelectOptions) {
          if (reconciled.has(select) || select.value !== option.value) continue;
          reconciled.add(select);
          const fallback = Array.from(select.options).find((o) => !o.disabled);
          if (!fallback) continue;
          select.value = fallback.value;
          const ctrlId = select.closest('[data-control-id]')?.getAttribute('data-control-id');
          if (ctrlId) {
            values.set(ctrlId, fallback.value);
            callbacks.onControl(ctrlId, fallback.value);
          }
        }
      }
    },
    setCollapsed(next) {
      applyCollapsed(next);
    },
    isCollapsed: () => collapsed,
    getSlot: (controlId) => slotEls.get(controlId) ?? null,
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const fn of cleanups) {
        try {
          fn();
        } catch (err) {
          warnOnce(`hud-cleanup-${opts.slug}`, 'HUD cleanup threw during dispose', err);
        }
      }
      cleanups.length = 0;
      hudRoot.innerHTML = '';
    },
  };
}
