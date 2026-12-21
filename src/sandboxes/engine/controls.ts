/**
 * Greenroom Sandbox Engine — Declarative HUD Control Builders.
 * Internal helper module behind `createSandboxHud` (one shallow builder per ControlSpec kind).
 */

import { clampFinite, warnOnce } from './diagnostics.ts';
import type {
  ButtonControlSpec,
  ControlSpec,
  ControlValue,
  CustomSlotControlSpec,
  Locale,
  LocalizedText,
  PresetControlSpec,
  ReadoutControlSpec,
  ReadoutItemSpec,
  SelectControlSpec,
  SliderControlSpec,
  TextControlSpec,
  ToggleControlSpec,
} from './types.ts';
import type { HudCallbacks } from './hud.ts';

export const TONE_CLASSES: Record<NonNullable<ReadoutItemSpec['tone']>, string> = {
  default: 'text-white',
  cyan: 'text-[#00f0ff]',
  yellow: 'text-[#ffe600]',
  pink: 'text-[#ff2a85]',
  lime: 'text-[#10b981]',
};

export interface ControlBuildContext {
  readonly slug: string;
  readonly locale: Locale;
  readonly isEn: boolean;
  readonly callbacks: HudCallbacks;
  readonly values: Map<string, ControlValue>;
  readonly controlUpdaters: Map<string, (value: ControlValue) => void>;
  readonly presetUpdaters: Map<string, (presetId: string) => void>;
  readonly readoutValueEls: Map<string, HTMLElement>;
  readonly slotEls: Map<string, HTMLElement>;
  readonly plusOnlyNodes: HTMLElement[];
  readonly plusOnlySelectOptions: Array<{ option: HTMLOptionElement; select: HTMLSelectElement }>;
  readonly listen: <T extends EventTarget>(
    target: T,
    type: string,
    handler: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions
  ) => void;
}

export function pickText(text: LocalizedText, locale: Locale): string {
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

function buildSliderControl(spec: SliderControlSpec, wrapper: HTMLElement, ctx: ControlBuildContext): void {
  const initVal = clampFinite(spec.value, spec.min, spec.max, spec.min);
  ctx.values.set(spec.id, initVal);

  const row = document.createElement('div');
  row.className = 'flex items-center justify-between gap-2 text-[10px] font-bold uppercase';

  const lbl = document.createElement('label');
  lbl.htmlFor = `ctrl-${ctx.slug}-${spec.id}`;
  lbl.className = 'text-neutral-700 truncate';
  lbl.textContent = pickText(spec.label, ctx.locale);

  const valBadge = document.createElement('span');
  valBadge.className = 'px-1.5 py-0.5 bg-black text-[#ffe600] font-black tabular-nums shrink-0';
  valBadge.textContent = formatSliderValue(spec, initVal);

  row.append(lbl, valBadge);

  const input = document.createElement('input');
  input.type = 'range';
  input.id = `ctrl-${ctx.slug}-${spec.id}`;
  input.min = String(spec.min);
  input.max = String(spec.max);
  input.step = String(spec.step);
  input.value = String(initVal);
  input.className =
    'w-full h-2 bg-neutral-200 border border-black appearance-none cursor-pointer accent-black';

  ctx.listen(input, 'input', () => {
    const next = clampFinite(input.value, spec.min, spec.max, initVal);
    ctx.values.set(spec.id, next);
    valBadge.textContent = formatSliderValue(spec, next);
    ctx.callbacks.onControl(spec.id, next);
  });

  ctx.controlUpdaters.set(spec.id, (nextVal) => {
    const num = clampFinite(nextVal, spec.min, spec.max, initVal);
    ctx.values.set(spec.id, num);
    input.value = String(num);
    valBadge.textContent = formatSliderValue(spec, num);
  });

  wrapper.append(row, input);
}

function buildToggleControl(spec: ToggleControlSpec, wrapper: HTMLElement, ctx: ControlBuildContext): void {
  let current = Boolean(spec.value);
  ctx.values.set(spec.id, current);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.setAttribute('aria-pressed', current ? 'true' : 'false');
  btn.className =
    'w-full px-2.5 py-1.5 text-[10px] font-black uppercase border-2 border-black shadow-[2px_2px_0px_#000] flex items-center justify-between cursor-pointer transition-colors';

  const lbl = document.createElement('span');
  lbl.textContent = pickText(spec.label, ctx.locale);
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
    const onText = spec.onLabel ? pickText(spec.onLabel, ctx.locale) : ctx.isEn ? 'ON' : 'AÇIK';
    const offText = spec.offLabel ? pickText(spec.offLabel, ctx.locale) : ctx.isEn ? 'OFF' : 'KAPALI';
    pill.textContent = on ? onText : offText;
  };

  renderToggle(current);
  btn.append(lbl, pill);

  ctx.listen(btn, 'click', () => {
    const next = !current;
    ctx.values.set(spec.id, next);
    renderToggle(next);
    ctx.callbacks.onControl(spec.id, next);
  });

  ctx.controlUpdaters.set(spec.id, (nextVal) => {
    const next = Boolean(nextVal);
    ctx.values.set(spec.id, next);
    renderToggle(next);
  });

  wrapper.appendChild(btn);
}

function buildSelectControl(spec: SelectControlSpec, wrapper: HTMLElement, ctx: ControlBuildContext): void {
  ctx.values.set(spec.id, spec.value);

  const lbl = document.createElement('label');
  lbl.htmlFor = `ctrl-${ctx.slug}-${spec.id}`;
  lbl.className = 'block font-bold uppercase text-[10px] text-neutral-700';
  lbl.textContent = `// ${pickText(spec.label, ctx.locale)}`;

  const select = document.createElement('select');
  select.id = `ctrl-${ctx.slug}-${spec.id}`;
  select.className =
    'w-full px-2 py-1.5 text-xs font-mono font-bold bg-white text-black border-2 border-black shadow-[2px_2px_0px_#000] cursor-pointer focus:outline-none focus:bg-[#ffe600]/20';

  for (const opt of spec.options) {
    const optionEl = document.createElement('option');
    optionEl.value = opt.value;
    optionEl.textContent = pickText(opt.label, ctx.locale);
    if (opt.plusOnly) {
      optionEl.hidden = true;
      optionEl.disabled = true;
      ctx.plusOnlySelectOptions.push({ option: optionEl, select });
    }
    select.appendChild(optionEl);
  }
  select.value = spec.value;

  ctx.listen(select, 'change', () => {
    ctx.values.set(spec.id, select.value);
    ctx.callbacks.onControl(spec.id, select.value);
  });

  ctx.controlUpdaters.set(spec.id, (nextVal) => {
    const str = String(nextVal);
    ctx.values.set(spec.id, str);
    select.value = str;
  });

  wrapper.append(lbl, select);
}

function buildPresetControl(spec: PresetControlSpec, wrapper: HTMLElement, ctx: ControlBuildContext): void {
  const initialActive = spec.activeId ?? spec.options[0]?.id ?? '';
  ctx.values.set(spec.id, initialActive);

  if (spec.label) {
    const lbl = document.createElement('div');
    lbl.className = 'font-bold uppercase text-[10px] text-neutral-700';
    lbl.textContent = `// ${pickText(spec.label, ctx.locale)}`;
    wrapper.appendChild(lbl);
  }

  const cols = spec.columns ?? 2;
  const grid = document.createElement('div');
  grid.className =
    cols === 4
      ? 'grid grid-cols-4 gap-1'
      : cols === 3
        ? 'grid grid-cols-3 gap-1'
        : 'grid grid-cols-2 gap-1.5';

  const buttons = new Map<string, HTMLButtonElement>();

  const highlightActive = (targetId: string) => {
    ctx.values.set(spec.id, targetId);
    buttons.forEach((b, id) => {
      const active = id === targetId;
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
      b.classList.toggle('bg-black', active);
      b.classList.toggle('text-[#ffe600]', active);
      b.classList.toggle('bg-white', !active);
      b.classList.toggle('text-black', !active);
    });
  };

  for (const opt of spec.options) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.presetId = opt.id;
    btn.className =
      'px-2 py-1 text-[10px] font-black uppercase border-2 border-black shadow-[2px_2px_0px_#000] hover:bg-[#ffe600] hover:text-black cursor-pointer truncate transition-colors';
    btn.textContent = pickText(opt.label, ctx.locale);
    if (opt.accent) {
      btn.style.borderLeftWidth = '4px';
      btn.style.borderLeftColor = opt.accent;
    }
    if (opt.plusOnly) {
      btn.classList.add('hidden', 'border-[#ff2a85]');
      ctx.plusOnlyNodes.push(btn);
    }

    ctx.listen(btn, 'click', () => {
      highlightActive(opt.id);
      ctx.callbacks.onPreset(spec.id, opt.id);
    });

    buttons.set(opt.id, btn);
    grid.appendChild(btn);
  }

  highlightActive(initialActive);
  ctx.presetUpdaters.set(spec.id, highlightActive);
  ctx.controlUpdaters.set(spec.id, (nextVal) => highlightActive(String(nextVal)));

  wrapper.appendChild(grid);
}

const BUTTON_VARIANTS: Record<NonNullable<ButtonControlSpec['variant']>, string> = {
  primary: 'bg-[#ffe600] text-black hover:bg-black hover:text-[#ffe600]',
  danger: 'bg-[#ff2a85] text-white hover:bg-black hover:text-[#ff2a85]',
  accent: 'bg-[#00f0ff] text-black hover:bg-black hover:text-[#00f0ff]',
  default: 'bg-white text-black hover:bg-[#ffe600]',
};

function buildButtonControl(spec: ButtonControlSpec, wrapper: HTMLElement, ctx: ControlBuildContext): void {
  const btn = document.createElement('button');
  btn.type = 'button';
  const variantClass = BUTTON_VARIANTS[spec.variant ?? 'default'];
  btn.className = `w-full px-2.5 py-1.5 text-[10px] font-black uppercase border-2 border-black shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer transition-colors ${variantClass}`;
  btn.textContent = pickText(spec.label, ctx.locale);
  ctx.listen(btn, 'click', () => ctx.callbacks.onAction(spec.id));
  wrapper.appendChild(btn);
}

function buildTextControl(spec: TextControlSpec, wrapper: HTMLElement, ctx: ControlBuildContext): void {
  ctx.values.set(spec.id, spec.value);
  const lbl = document.createElement('label');
  lbl.htmlFor = `ctrl-${ctx.slug}-${spec.id}`;
  lbl.className = 'block font-bold uppercase text-[10px] text-neutral-700';
  lbl.textContent = `// ${pickText(spec.label, ctx.locale)}`;

  const field = spec.multiline
    ? document.createElement('textarea')
    : document.createElement('input');
  field.id = `ctrl-${ctx.slug}-${spec.id}`;
  if (!spec.multiline) {
    (field as HTMLInputElement).type = 'text';
  } else {
    (field as HTMLTextAreaElement).rows = spec.rows ?? 3;
  }
  field.value = spec.value;
  if (spec.placeholder) {
    field.placeholder = pickText(spec.placeholder, ctx.locale);
  }
  field.className =
    'w-full px-2 py-1.5 text-xs bg-white text-black border-2 border-black shadow-[2px_2px_0px_#000] focus:outline-none focus:bg-[#ffe600]/15 ' +
    (spec.monospace !== false ? 'font-mono' : '');

  ctx.listen(field, 'input', () => {
    ctx.values.set(spec.id, field.value);
    ctx.callbacks.onControl(spec.id, field.value);
  });

  ctx.controlUpdaters.set(spec.id, (nextVal) => {
    const str = String(nextVal);
    ctx.values.set(spec.id, str);
    field.value = str;
  });

  wrapper.append(lbl, field);
}

function buildReadoutControl(spec: ReadoutControlSpec, wrapper: HTMLElement, ctx: ControlBuildContext): void {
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
    itemLbl.textContent = pickText(item.label, ctx.locale);

    const itemVal = document.createElement('div');
    const toneClass = TONE_CLASSES[item.tone ?? 'default'];
    itemVal.className = `text-xs font-black tabular-nums truncate ${toneClass}`;
    itemVal.textContent = item.value;

    cell.append(itemLbl, itemVal);
    grid.appendChild(cell);
    ctx.readoutValueEls.set(item.id, itemVal);
  }

  wrapper.appendChild(grid);
}

function buildCustomSlotControl(
  spec: CustomSlotControlSpec,
  wrapper: HTMLElement,
  ctx: ControlBuildContext
): void {
  if (spec.label) {
    const lbl = document.createElement('div');
    lbl.className = 'font-bold uppercase text-[10px] text-neutral-700';
    lbl.textContent = `// ${pickText(spec.label, ctx.locale)}`;
    wrapper.appendChild(lbl);
  }
  const slot = document.createElement('div');
  slot.dataset.sandboxSlot = spec.id;
  slot.className = 'w-full';
  if (spec.minHeightPx && spec.minHeightPx > 0) {
    slot.style.minHeight = `${spec.minHeightPx}px`;
  }
  ctx.slotEls.set(spec.id, slot);
  wrapper.appendChild(slot);
}

export function createPlusBanner(isEn: boolean): HTMLElement {
  const banner = document.createElement('div');
  banner.className =
    'hidden px-2 py-1 bg-black text-[#ff2a85] border-2 border-[#ff2a85] text-[10px] font-black uppercase tracking-wider flex items-center justify-between';

  const left = document.createElement('span');
  left.textContent = isEn ? '⚡ PLUS LAB ACTIVE' : '⚡ PLUS LAB AKTİF';

  const right = document.createElement('span');
  right.className = 'text-[#ffe600]';
  right.textContent = isEn ? 'UNLOCKED' : 'AÇIK';

  banner.append(left, right);
  return banner;
}

export function createTransportBar(
  isEn: boolean,
  callbacks: HudCallbacks,
  listen: ControlBuildContext['listen']
): { element: HTMLElement; pauseBtn: HTMLButtonElement } {
  const transport = document.createElement('div');
  transport.className = 'grid grid-cols-3 gap-1.5';

  const pauseBtn = document.createElement('button');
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
  return { element: transport, pauseBtn };
}

export interface HudHeaderRefs {
  header: HTMLElement;
  audioBtn: HTMLButtonElement | null;
  statusBadge: HTMLElement;
  fpsBadge: HTMLElement;
  toggleBtn: HTMLButtonElement;
}

export function createHudHeader(
  opts: {
    locale: Locale;
    isEn: boolean;
    title: LocalizedText;
    accentColor: string;
    showAudioToggle: boolean;
    callbacks: HudCallbacks;
  },
  listen: ControlBuildContext['listen']
): HudHeaderRefs {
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
  titleSpan.textContent = pickText(opts.title, opts.locale);
  titleWrap.append(swatch, titleSpan);

  const headerRight = document.createElement('div');
  headerRight.className = 'flex items-center gap-1.5 shrink-0';

  let audioBtn: HTMLButtonElement | null = null;
  if (opts.showAudioToggle) {
    audioBtn = document.createElement('button');
    audioBtn.type = 'button';
    audioBtn.className =
      'px-1.5 py-0.5 bg-[#ffe600] text-black font-black uppercase border-2 border-black text-[10px] hover:bg-[#ff2a85] hover:text-white cursor-pointer transition-colors';
    audioBtn.textContent = opts.isEn ? '🔇 AUDIO' : '🔇 SES';
    audioBtn.setAttribute('aria-label', opts.isEn ? 'Toggle Audio' : 'Sesi Aç/Kapat');
    listen(audioBtn, 'click', (e) => {
      e.stopPropagation();
      opts.callbacks.onToggleAudio();
    });
    headerRight.appendChild(audioBtn);
  }

  const statusBadge = document.createElement('span');
  statusBadge.className =
    'px-1.5 py-0.5 bg-black text-[#00f0ff] font-bold text-[10px] uppercase border border-black hidden sm:inline-block';
  statusBadge.textContent = opts.isEn ? 'LIVE' : 'CANLI';

  const fpsBadge = document.createElement('span');
  fpsBadge.className =
    'px-1.5 py-0.5 bg-neutral-100 text-black font-bold text-[10px] border border-black tabular-nums';
  fpsBadge.textContent = '-- FPS';

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className =
    'px-1.5 py-0.5 text-[10px] font-black bg-[#ffe600] text-black border-2 border-black shadow-[2px_2px_0px_#000] hover:bg-black hover:text-[#ffe600] cursor-pointer';
  toggleBtn.title = opts.isEn ? 'Toggle HUD (Tab)' : 'Paneli Aç/Kapat (Tab)';
  toggleBtn.setAttribute('aria-label', opts.isEn ? 'Toggle HUD' : 'Paneli Aç/Kapat');

  headerRight.append(statusBadge, fpsBadge, toggleBtn);
  header.append(titleWrap, headerRight);
  return { header, audioBtn, statusBadge, fpsBadge, toggleBtn };
}

export function renderControlElement(spec: ControlSpec, ctx: ControlBuildContext): HTMLElement {
  const wrapper = document.createElement('div');
  wrapper.dataset.controlId = spec.id;
  wrapper.className = spec.plusOnly
    ? 'hidden p-2 bg-[#ff2a85]/10 border-2 border-[#ff2a85] space-y-1.5'
    : 'space-y-1';

  if (spec.hint) {
    wrapper.title = pickText(spec.hint, ctx.locale);
  }
  if (spec.plusOnly) {
    ctx.plusOnlyNodes.push(wrapper);
  }

  switch (spec.kind) {
    case 'slider':
      buildSliderControl(spec, wrapper, ctx);
      break;
    case 'toggle':
      buildToggleControl(spec, wrapper, ctx);
      break;
    case 'select':
      buildSelectControl(spec, wrapper, ctx);
      break;
    case 'preset':
      buildPresetControl(spec, wrapper, ctx);
      break;
    case 'button':
      buildButtonControl(spec, wrapper, ctx);
      break;
    case 'text':
      buildTextControl(spec, wrapper, ctx);
      break;
    case 'readout':
      buildReadoutControl(spec, wrapper, ctx);
      break;
    case 'custom-slot':
      buildCustomSlotControl(spec, wrapper, ctx);
      break;
  }

  return wrapper;
}
