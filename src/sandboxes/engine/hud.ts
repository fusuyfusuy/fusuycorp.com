/**
 * Greenroom Sandbox Engine — Declarative Brutalist Responsive Docking HUD.
 * Renders ControlSpec[] directly into tactile Creative Brutalist controls:
 * - Mobile (< 768px): docks below canvas, starts collapsed
 * - Desktop (>= 768px): floats top-left over canvas, collapsible to compact pill
 * - Fullscreen: transitions to compact overlay pill via global.css .sandbox-hud rules
 * - Keyboard: Tab toggles HUD collapse (with input/textarea/select/contentEditable focus guard)
 * - Zero HUD HTML boilerplate in individual sandbox plugins
 */

import { clampFinite, warnOnce } from './diagnostics.ts';
import type {
  ControlSpec,
  ControlValue,
  Locale,
  LocalizedText,
  PresetControlSpec,
  ReadoutItemSpec,
  SelectControlSpec,
  SliderControlSpec,
} from './types.ts';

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

const TONE_CLASSES: Record<NonNullable<ReadoutItemSpec['tone']>, string> = {
  default: 'text-white',
  cyan: 'text-[#00f0ff]',
  yellow: 'text-[#ffe600]',
  pink: 'text-[#ff2a85]',
  lime: 'text-[#10b981]',
};

const STATUS_TONE_CLASSES: Record<'cyan' | 'yellow' | 'pink' | 'lime', string> = {
  cyan: 'bg-black text-[#00f0ff]',
  yellow: 'bg-[#ffe600] text-black',
  pink: 'bg-[#ff2a85] text-white',
  lime: 'bg-[#10b981] text-black',
};

function pickText(text: LocalizedText, locale: Locale): string {
  return locale === 'en' ? text.en : text.tr;
}

function formatSliderValue(spec: SliderControlSpec, val: number): string {
  if (spec.format) {
    try {
      return spec.format(val);
    } catch (err) {
      warnOnce(`hud-format-${spec.id}`, 'Slider formatter threw; using numeric fallback', err);
    }
  }
  const precision =
    spec.precision !== undefined
      ? spec.precision
      : spec.step < 0.01
        ? 3
        : spec.step < 0.1
          ? 2
          : spec.step < 1
            ? 1
            : 0;
  const formatted = val.toFixed(precision);
  return spec.unit ? `${formatted}${spec.unit}` : formatted;
}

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

  /* ── Header Bar ─────────────────────────────────────────────────────────── */
  const header = document.createElement('div');
  header.className =
    'flex items-center justify-between gap-2 cursor-pointer select-none border-black transition-all';

  const titleWrap = document.createElement('div');
  titleWrap.className = 'font-black text-xs sm:text-sm uppercase flex items-center gap-1.5 min-w-0';

  const swatch = document.createElement('span');
  swatch.className = 'w-2.5 h-2.5 inline-block border border-black shrink-0';
  swatch.style.backgroundColor = opts.accentColor;

  const titleSpan = document.createElement('span');
  titleSpan.className = 'truncate';
  titleSpan.textContent = pickText(opts.title, locale);

  titleWrap.append(swatch, titleSpan);

  const headerRight = document.createElement('div');
  headerRight.className = 'flex items-center gap-1.5 shrink-0';

  let audioBtn: HTMLButtonElement | null = null;
  if (opts.showAudioToggle) {
    audioBtn = document.createElement('button');
    audioBtn.type = 'button';
    audioBtn.className =
      'px-1.5 py-0.5 bg-[#ffe600] text-black font-black uppercase border-2 border-black text-[10px] hover:bg-[#ff2a85] hover:text-white cursor-pointer transition-colors';
    audioBtn.textContent = isEn ? '🔇 AUDIO' : '🔇 SES';
    audioBtn.setAttribute('aria-label', isEn ? 'Toggle Audio' : 'Sesi Aç/Kapat');
    listen(audioBtn, 'click', (e) => {
      e.stopPropagation();
      callbacks.onToggleAudio();
    });
    headerRight.appendChild(audioBtn);
  }

  const statusBadge = document.createElement('span');
  statusBadge.className =
    'px-1.5 py-0.5 bg-black text-[#00f0ff] font-bold text-[10px] uppercase border border-black hidden sm:inline-block';
  statusBadge.textContent = isEn ? 'LIVE' : 'CANLI';

  const fpsBadge = document.createElement('span');
  fpsBadge.className =
    'px-1.5 py-0.5 bg-neutral-100 text-black font-bold text-[10px] border border-black tabular-nums';
  fpsBadge.textContent = '-- FPS';

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className =
    'px-1.5 py-0.5 text-[10px] font-black bg-[#ffe600] text-black border-2 border-black shadow-[2px_2px_0px_#000] hover:bg-black hover:text-[#ffe600] cursor-pointer';
  toggleBtn.title = isEn ? 'Toggle HUD (Tab)' : 'Paneli Aç/Kapat (Tab)';
  toggleBtn.setAttribute('aria-label', isEn ? 'Toggle HUD' : 'Paneli Aç/Kapat');

  headerRight.append(statusBadge, fpsBadge, toggleBtn);
  header.append(titleWrap, headerRight);
  hudRoot.appendChild(header);

  /* ── Collapsible Body ───────────────────────────────────────────────────── */
  const body = document.createElement('div');
  body.className = 'space-y-3';
  hudRoot.appendChild(body);

  /* ── Built-in Transport Bar ─────────────────────────────────────────────── */
  let pauseBtn: HTMLButtonElement | null = null;
  if (opts.showTransport) {
    const transport = document.createElement('div');
    transport.className = 'grid grid-cols-3 gap-1.5';

    pauseBtn = document.createElement('button');
    pauseBtn.type = 'button';
    pauseBtn.className =
      'px-2 py-1 text-[10px] font-black uppercase bg-white text-black border-2 border-black shadow-[2px_2px_0px_#000] hover:bg-[#ffe600] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer';
    pauseBtn.textContent = isEn ? '⏸ PAUSE' : '⏸ DURAKLAT';
    listen(pauseBtn, 'click', () => callbacks.onTogglePause());

    const stepBtn = document.createElement('button');
    stepBtn.type = 'button';
    stepBtn.className =
      'px-2 py-1 text-[10px] font-black uppercase bg-white text-black border-2 border-black shadow-[2px_2px_0px_#000] hover:bg-[#00f0ff] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer';
    stepBtn.textContent = isEn ? '⏭ STEP' : '⏭ ADIM';
    listen(stepBtn, 'click', () => callbacks.onStepOnce());

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className =
      'px-2 py-1 text-[10px] font-black uppercase bg-white text-black border-2 border-black shadow-[2px_2px_0px_#000] hover:bg-[#ff2a85] hover:text-white active:translate-x-[1px] active:translate-y-[1px] cursor-pointer';
    resetBtn.textContent = isEn ? '↺ RESET' : '↺ SIFIRLA';
    listen(resetBtn, 'click', () => callbacks.onReset());

    transport.append(pauseBtn, stepBtn, resetBtn);
    body.appendChild(transport);
  }

  /* ── Plus Mode Indicator Banner (shown only when Plus is active) ────────── */
  const plusBanner = document.createElement('div');
  plusBanner.className =
    'hidden px-2 py-1 bg-black text-[#ff2a85] border-2 border-[#ff2a85] text-[10px] font-black uppercase tracking-wider flex items-center justify-between';
  plusBanner.innerHTML = isEn
    ? '<span>⚡ PLUS LAB ACTIVE</span><span class="text-[#ffe600]">UNLOCKED</span>'
    : '<span>⚡ PLUS LAB AKTİF</span><span class="text-[#ffe600]">AÇIK</span>';
  body.appendChild(plusBanner);

  /* ── Declarative Controls Rendering ─────────────────────────────────────── */
  for (const spec of opts.controls) {
    const wrapper = document.createElement('div');
    wrapper.dataset.controlId = spec.id;
    wrapper.className = spec.plusOnly
      ? 'hidden p-2 bg-[#ff2a85]/10 border-2 border-[#ff2a85] space-y-1.5'
      : 'space-y-1';

    if (spec.plusOnly) {
      plusOnlyNodes.push(wrapper);
    }

    switch (spec.kind) {
      case 'slider': {
        const initVal = clampFinite(spec.value, spec.min, spec.max, spec.min);
        values.set(spec.id, initVal);

        const row = document.createElement('div');
        row.className = 'flex items-center justify-between gap-2 text-[10px] font-bold uppercase';

        const lbl = document.createElement('label');
        lbl.htmlFor = `ctrl-${opts.slug}-${spec.id}`;
        lbl.className = 'text-neutral-700 truncate';
        lbl.textContent = pickText(spec.label, locale);

        const valBadge = document.createElement('span');
        valBadge.className = 'px-1.5 py-0.5 bg-black text-[#ffe600] font-black tabular-nums shrink-0';
        valBadge.textContent = formatSliderValue(spec, initVal);

        row.append(lbl, valBadge);

        const input = document.createElement('input');
        input.type = 'range';
        input.id = `ctrl-${opts.slug}-${spec.id}`;
        input.min = String(spec.min);
        input.max = String(spec.max);
        input.step = String(spec.step);
        input.value = String(initVal);
        input.className =
          'w-full h-2 bg-neutral-200 border border-black appearance-none cursor-pointer accent-black';

        listen(input, 'input', () => {
          const next = clampFinite(input.value, spec.min, spec.max, initVal);
          values.set(spec.id, next);
          valBadge.textContent = formatSliderValue(spec, next);
          callbacks.onControl(spec.id, next);
        });

        controlUpdaters.set(spec.id, (nextVal) => {
          const num = clampFinite(nextVal, spec.min, spec.max, initVal);
          values.set(spec.id, num);
          input.value = String(num);
          valBadge.textContent = formatSliderValue(spec, num);
        });

        wrapper.append(row, input);
        break;
      }

      case 'toggle': {
        let current = Boolean(spec.value);
        values.set(spec.id, current);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('aria-pressed', current ? 'true' : 'false');
        btn.className =
          'w-full px-2.5 py-1.5 text-[10px] font-black uppercase border-2 border-black shadow-[2px_2px_0px_#000] flex items-center justify-between cursor-pointer transition-colors';

        const lbl = document.createElement('span');
        lbl.textContent = pickText(spec.label, locale);
        const pill = document.createElement('span');
        pill.className = 'px-1.5 py-0.5 text-[9px] border border-black font-black';

        const renderToggle = (on: boolean) => {
          current = on;
          btn.setAttribute('aria-pressed', on ? 'true' : 'false');
          btn.classList.toggle('bg-[#10b981]', on);
          btn.classList.toggle('bg-white', !on);
          pill.className = on
            ? 'px-1.5 py-0.5 text-[9px] border border-black font-black bg-black text-[#ffe600]'
            : 'px-1.5 py-0.5 text-[9px] border border-black font-black bg-neutral-200 text-black';
          const onText = spec.onLabel ? pickText(spec.onLabel, locale) : isEn ? 'ON' : 'AÇIK';
          const offText = spec.offLabel ? pickText(spec.offLabel, locale) : isEn ? 'OFF' : 'KAPALI';
          pill.textContent = on ? onText : offText;
        };

        renderToggle(current);
        btn.append(lbl, pill);

        listen(btn, 'click', () => {
          const next = !current;
          values.set(spec.id, next);
          renderToggle(next);
          callbacks.onControl(spec.id, next);
        });

        controlUpdaters.set(spec.id, (nextVal) => {
          const next = Boolean(nextVal);
          values.set(spec.id, next);
          renderToggle(next);
        });

        wrapper.appendChild(btn);
        break;
      }

      case 'select': {
        const selectSpec: SelectControlSpec = spec;
        values.set(spec.id, selectSpec.value);

        const lbl = document.createElement('label');
        lbl.htmlFor = `ctrl-${opts.slug}-${spec.id}`;
        lbl.className = 'block font-bold uppercase text-[10px] text-neutral-700';
        lbl.textContent = `// ${pickText(selectSpec.label, locale)}`;

        const select = document.createElement('select');
        select.id = `ctrl-${opts.slug}-${spec.id}`;
        select.className =
          'w-full px-2 py-1.5 text-xs font-mono font-bold bg-white text-black border-2 border-black shadow-[2px_2px_0px_#000] cursor-pointer focus:outline-none focus:bg-[#ffe600]/20';

        for (const opt of selectSpec.options) {
          const optionEl = document.createElement('option');
          optionEl.value = opt.value;
          optionEl.textContent = pickText(opt.label, locale);
          if (opt.plusOnly) {
            optionEl.hidden = true;
            optionEl.disabled = true;
            plusOnlySelectOptions.push({ option: optionEl, select });
          }
          select.appendChild(optionEl);
        }
        select.value = selectSpec.value;

        listen(select, 'change', () => {
          values.set(spec.id, select.value);
          callbacks.onControl(spec.id, select.value);
        });

        controlUpdaters.set(spec.id, (nextVal) => {
          const str = String(nextVal);
          values.set(spec.id, str);
          select.value = str;
        });

        wrapper.append(lbl, select);
        break;
      }

      case 'preset': {
        const presetSpec: PresetControlSpec = spec;
        let activeId = presetSpec.activeId ?? presetSpec.options[0]?.id ?? '';
        values.set(spec.id, activeId);

        if (presetSpec.label) {
          const lbl = document.createElement('div');
          lbl.className = 'font-bold uppercase text-[10px] text-neutral-700';
          lbl.textContent = `// ${pickText(presetSpec.label, locale)}`;
          wrapper.appendChild(lbl);
        }

        const cols = presetSpec.columns ?? 2;
        const grid = document.createElement('div');
        grid.className =
          cols === 4
            ? 'grid grid-cols-4 gap-1'
            : cols === 3
              ? 'grid grid-cols-3 gap-1'
              : 'grid grid-cols-2 gap-1.5';

        const buttons = new Map<string, HTMLButtonElement>();

        const highlightActive = (targetId: string) => {
          activeId = targetId;
          values.set(spec.id, targetId);
          buttons.forEach((b, id) => {
            const active = id === targetId;
            b.setAttribute('aria-pressed', active ? 'true' : 'false');
            b.classList.toggle('bg-black', active);
            b.classList.toggle('text-[#ffe600]', active);
            b.classList.toggle('bg-white', !active);
            b.classList.toggle('text-black', !active);
          });
        };

        for (const opt of presetSpec.options) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.dataset.presetId = opt.id;
          btn.className =
            'px-2 py-1 text-[10px] font-black uppercase border-2 border-black shadow-[2px_2px_0px_#000] hover:bg-[#ffe600] hover:text-black cursor-pointer truncate transition-colors';
          btn.textContent = pickText(opt.label, locale);
          if (opt.plusOnly) {
            btn.classList.add('hidden', 'border-[#ff2a85]');
            plusOnlyNodes.push(btn);
          }

          listen(btn, 'click', () => {
            highlightActive(opt.id);
            callbacks.onPreset(spec.id, opt.id);
          });

          buttons.set(opt.id, btn);
          grid.appendChild(btn);
        }

        highlightActive(activeId);
        presetUpdaters.set(spec.id, highlightActive);
        controlUpdaters.set(spec.id, (nextVal) => highlightActive(String(nextVal)));

        wrapper.appendChild(grid);
        break;
      }

      case 'button': {
        const btn = document.createElement('button');
        btn.type = 'button';
        const variantClass =
          spec.variant === 'primary'
            ? 'bg-[#ffe600] text-black hover:bg-black hover:text-[#ffe600]'
            : spec.variant === 'danger'
              ? 'bg-[#ff2a85] text-white hover:bg-black hover:text-[#ff2a85]'
              : spec.variant === 'accent'
                ? 'bg-[#00f0ff] text-black hover:bg-black hover:text-[#00f0ff]'
                : 'bg-white text-black hover:bg-[#ffe600]';
        btn.className = `w-full px-2.5 py-1.5 text-[10px] font-black uppercase border-2 border-black shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer transition-colors ${variantClass}`;
        btn.textContent = pickText(spec.label, locale);
        listen(btn, 'click', () => callbacks.onAction(spec.id));
        wrapper.appendChild(btn);
        break;
      }

      case 'text': {
        values.set(spec.id, spec.value);
        const lbl = document.createElement('label');
        lbl.htmlFor = `ctrl-${opts.slug}-${spec.id}`;
        lbl.className = 'block font-bold uppercase text-[10px] text-neutral-700';
        lbl.textContent = `// ${pickText(spec.label, locale)}`;

        const field = spec.multiline
          ? document.createElement('textarea')
          : document.createElement('input');
        field.id = `ctrl-${opts.slug}-${spec.id}`;
        if (!spec.multiline) {
          (field as HTMLInputElement).type = 'text';
        } else {
          (field as HTMLTextAreaElement).rows = spec.rows ?? 3;
        }
        field.value = spec.value;
        if (spec.placeholder) {
          field.placeholder = pickText(spec.placeholder, locale);
        }
        field.className =
          'w-full px-2 py-1.5 text-xs bg-white text-black border-2 border-black shadow-[2px_2px_0px_#000] focus:outline-none focus:bg-[#ffe600]/15 ' +
          (spec.monospace !== false ? 'font-mono' : '');

        listen(field, 'input', () => {
          values.set(spec.id, field.value);
          callbacks.onControl(spec.id, field.value);
        });

        controlUpdaters.set(spec.id, (nextVal) => {
          const str = String(nextVal);
          values.set(spec.id, str);
          field.value = str;
        });

        wrapper.append(lbl, field);
        break;
      }

      case 'readout': {
        const cols = spec.columns ?? 2;
        const grid = document.createElement('div');
        grid.className =
          cols === 3
            ? 'grid grid-cols-3 gap-1.5 p-2 bg-black text-white border-2 border-black'
            : 'grid grid-cols-2 gap-1.5 p-2 bg-black text-white border-2 border-black';

        for (const item of spec.items) {
          const cell = document.createElement('div');
          cell.className = 'min-w-0';

          const itemLbl = document.createElement('div');
          itemLbl.className = 'text-[9px] uppercase text-neutral-400 truncate';
          itemLbl.textContent = pickText(item.label, locale);

          const itemVal = document.createElement('div');
          const toneClass = TONE_CLASSES[item.tone ?? 'default'];
          itemVal.className = `text-xs font-black tabular-nums truncate ${toneClass}`;
          itemVal.textContent = item.value;

          cell.append(itemLbl, itemVal);
          grid.appendChild(cell);
          readoutValueEls.set(item.id, itemVal);
        }

        wrapper.appendChild(grid);
        break;
      }

      case 'custom-slot': {
        if (spec.label) {
          const lbl = document.createElement('div');
          lbl.className = 'font-bold uppercase text-[10px] text-neutral-700';
          lbl.textContent = `// ${pickText(spec.label, locale)}`;
          wrapper.appendChild(lbl);
        }
        const slot = document.createElement('div');
        slot.dataset.sandboxSlot = spec.id;
        slot.className = 'w-full';
        if (spec.minHeightPx && spec.minHeightPx > 0) {
          slot.style.minHeight = `${spec.minHeightPx}px`;
        }
        slotEls.set(spec.id, slot);
        wrapper.appendChild(slot);
        break;
      }
    }

    body.appendChild(wrapper);
  }

  /* ── Optional Concise Tip Footer ────────────────────────────────────────── */
  if (opts.tip) {
    const tipEl = document.createElement('p');
    tipEl.className =
      'text-[10px] leading-snug text-neutral-600 border-t-2 border-black pt-2 font-mono';
    tipEl.textContent = pickText(opts.tip, locale);
    body.appendChild(tipEl);
  }

  /* ── Collapse / Expand State ────────────────────────────────────────────── */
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
    if (e.key !== 'Tab' || e.ctrlKey || e.altKey || e.metaKey) return;
    if (!hudRoot.isConnected || disposed) return;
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
    applyCollapsed(!collapsed);
  });

  return {
    getValue(id) {
      return values.get(id);
    },

    setValue(id, value) {
      const updater = controlUpdaters.get(id);
      if (updater) {
        updater(value);
      } else {
        values.set(id, value);
      }
    },

    setActivePreset(controlId, presetId) {
      presetUpdaters.get(controlId)?.(presetId);
    },

    setReadout(id, value, tone) {
      const el = readoutValueEls.get(id);
      if (!el) return;
      el.textContent = value;
      if (tone) {
        el.className = `text-xs font-black tabular-nums truncate ${TONE_CLASSES[tone]}`;
      }
    },

    setStatus(text, tone = 'cyan') {
      statusBadge.textContent = text;
      statusBadge.className = `px-1.5 py-0.5 font-bold text-[10px] uppercase border border-black hidden sm:inline-block ${STATUS_TONE_CLASSES[tone]}`;
    },

    setFps(fps) {
      if (!Number.isFinite(fps)) return;
      fpsBadge.textContent = `${Math.round(fps)} FPS`;
    },

    setPaused(paused) {
      if (!pauseBtn) return;
      pauseBtn.textContent = paused
        ? isEn
          ? '▶ PLAY'
          : '▶ DEVAM'
        : isEn
          ? '⏸ PAUSE'
          : '⏸ DURAKLAT';
      pauseBtn.classList.toggle('bg-[#ffe600]', paused);
      pauseBtn.classList.toggle('bg-white', !paused);
    },

    setAudioState(unlocked, muted) {
      if (!audioBtn) return;
      const active = unlocked && !muted;
      audioBtn.textContent = active
        ? isEn
          ? '🔊 ON'
          : '🔊 AÇIK'
        : isEn
          ? '🔇 OFF'
          : '🔇 KAPALI';
      audioBtn.classList.toggle('bg-[#10b981]', active);
      audioBtn.classList.toggle('bg-[#ffe600]', !active);
    },

    setPlusActive(active) {
      plusBanner.classList.toggle('hidden', !active);
      for (const node of plusOnlyNodes) {
        node.classList.toggle('hidden', !active);
      }
      for (const { option, select } of plusOnlySelectOptions) {
        option.hidden = !active;
        option.disabled = !active;
        if (!active && select.value === option.value) {
          const fallback = Array.from(select.options).find((o) => !o.disabled);
          if (fallback) {
            select.value = fallback.value;
            const ctrlId = select.closest('[data-control-id]')?.getAttribute('data-control-id');
            if (ctrlId) {
              values.set(ctrlId, fallback.value);
              callbacks.onControl(ctrlId, fallback.value);
            }
          }
        }
      }
    },

    setCollapsed(next) {
      applyCollapsed(next);
    },

    isCollapsed() {
      return collapsed;
    },

    getSlot(controlId) {
      return slotEls.get(controlId) ?? null;
    },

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
