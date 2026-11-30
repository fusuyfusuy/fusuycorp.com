/**
 * Greenroom Sandbox Engine — Unified Runtime Host (`mountSandbox`).
 * Owns:
 * - DPR-aware Canvas2D / WebGL2 / WebGL1 / DOM lifecycle + ResizeObserver
 * - Clamped or fixed-step rAF loop with pause / resume / single-step / EMA FPS
 * - Unified Pointer / Touch / Wheel / Keyboard input (with text-input focus guards)
 * - Self-contained Fullscreen (native + CSS fallback) & Plus Mode unlock/toggle bridge
 * - MediaStream, AuxCanvas, Timer, Listener, and WebAudio AudioKit tracking
 * - Guaranteed idempotent teardown on `astro:before-swap`
 * - Zero silent catch blocks (all runtime faults flow through `warnOnce`)
 */

import { createAudioKit } from './audio.ts';
import { clampFinite, warnOnce } from './diagnostics.ts';
import { createSandboxHud, type HudController } from './hud.ts';
import type {
  AuxCanvasHandle,
  CanvasSize,
  ControlValue,
  KeyInput,
  MountedSandboxHandle,
  MountSandboxOptions,
  PointerInput,
  SandboxHostApi,
  SandboxPlugin,
  SandboxPluginInstance,
  WheelInput,
} from './types.ts';

interface StageElementWithHandle extends HTMLElement {
  __greenroomHandle?: MountedSandboxHandle;
}

const DEFAULT_MAX_DPR = 2;
const DEFAULT_MAX_DT = 0.05;
const MAX_FIXED_SUBSTEPS = 4;

function isTextInputElement(el: EventTarget | null): boolean {
  if (!el || !(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

function safeStorageGet(key: string, slug: string): string | null {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return null;
    return window.sessionStorage.getItem(key);
  } catch (err) {
    warnOnce(`storage-get-${slug}`, 'sessionStorage.getItem unavailable', err);
    return null;
  }
}

function safeStorageSet(key: string, value: string, slug: string): void {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return;
    window.sessionStorage.setItem(key, value);
  } catch (err) {
    warnOnce(`storage-set-${slug}`, 'sessionStorage.setItem unavailable', err);
  }
}

function getFullscreenElement(): Element | null {
  const doc = document as Document & {
    webkitFullscreenElement?: Element | null;
    mozFullScreenElement?: Element | null;
    msFullscreenElement?: Element | null;
  };
  return (
    doc.fullscreenElement ??
    doc.webkitFullscreenElement ??
    doc.mozFullScreenElement ??
    doc.msFullscreenElement ??
    null
  );
}

export function mountSandbox(
  stageRoot: HTMLElement,
  plugin: SandboxPlugin,
  options: MountSandboxOptions
): MountedSandboxHandle {
  const hostEl = stageRoot as StageElementWithHandle;

  // Idempotent remount safety: dispose previous instance on same DOM node
  if (hostEl.__greenroomHandle && !hostEl.__greenroomHandle.isDisposed()) {
    hostEl.__greenroomHandle.dispose();
  }

  const slug = plugin.slug;
  const locale = options.locale;
  const manifest = options.manifest;

  const container =
    (stageRoot.querySelector<HTMLElement>('[data-sandbox-container]') ??
      (stageRoot.hasAttribute('data-sandbox-container') ? stageRoot : stageRoot)) as HTMLElement;
  const canvasWrapper = stageRoot.querySelector<HTMLElement>('.sandbox-canvas-wrapper');
  let canvas = stageRoot.querySelector<HTMLCanvasElement>('canvas[data-greenroom-canvas]');
  const hudRoot = stageRoot.querySelector<HTMLElement>('[data-greenroom-hud]');
  let stageSlot = stageRoot.querySelector<HTMLElement>('[data-greenroom-stage-slot]');

  if (!stageSlot) {
    stageSlot = document.createElement('div');
    stageSlot.dataset.greenroomStageSlot = 'true';
    stageSlot.className = 'hidden';
    (canvasWrapper ?? container).appendChild(stageSlot);
  }

  // Configure stage slot placement & canvas visibility by backend / stageSlotMode
  const slotMode = plugin.stageSlotMode ?? (plugin.backend === 'dom' ? 'full' : 'hidden');
  if (plugin.backend === 'dom') {
    if (canvas) canvas.classList.add('hidden');
    if (canvasWrapper) {
      canvasWrapper.classList.remove('overflow-hidden');
      if (stageSlot.parentElement !== canvasWrapper) canvasWrapper.appendChild(stageSlot);
    }
    stageSlot.className = 'w-full h-full overflow-y-auto p-4 sm:p-6';
  } else {
    if (canvas) {
      canvas.classList.remove('hidden');
      const cursorClass =
        plugin.cursor === 'grab'
          ? 'cursor-grab active:cursor-grabbing'
          : plugin.cursor === 'pointer'
            ? 'cursor-pointer'
            : plugin.cursor === 'default'
              ? 'cursor-default'
              : 'cursor-crosshair';
      canvas.className = `w-full h-full block touch-none ${cursorClass}`;
    }
    if (slotMode === 'overlay') {
      if (canvasWrapper && stageSlot.parentElement !== canvasWrapper) {
        canvasWrapper.appendChild(stageSlot);
      }
      stageSlot.className = 'absolute inset-0 pointer-events-none z-10';
    } else if (slotMode === 'bottom') {
      // Mount as direct child of container after .sandbox-canvas-wrapper so overflow-hidden never clips it
      if (canvasWrapper && canvasWrapper.parentElement === container) {
        canvasWrapper.after(stageSlot);
      } else if (stageSlot.parentElement !== container) {
        container.appendChild(stageSlot);
      }
      stageSlot.className = 'w-full border-t-2 border-black bg-[#0b0d12] text-white p-3 font-mono text-xs';
    } else if (slotMode === 'full') {
      if (canvasWrapper && stageSlot.parentElement !== canvasWrapper) {
        canvasWrapper.appendChild(stageSlot);
      }
      stageSlot.className = 'w-full h-full overflow-y-auto';
    } else {
      stageSlot.className = 'hidden';
    }
  }

  /* ── Graphics Context Initialization ────────────────────────────────────── */
  let ctx2d: CanvasRenderingContext2D | null = null;
  let gl: WebGL2RenderingContext | WebGLRenderingContext | null = null;
  let glVersion: 0 | 1 | 2 = 0;

  if (canvas && plugin.backend === 'canvas2d') {
    ctx2d = canvas.getContext('2d', plugin.context2dOptions);
    if (!ctx2d) {
      warnOnce(`ctx2d-init-${slug}`, 'Failed to acquire 2D canvas context');
    }
  } else if (canvas && (plugin.backend === 'webgl2' || plugin.backend === 'webgl')) {
    if (plugin.backend === 'webgl2') {
      gl = canvas.getContext('webgl2', plugin.webglOptions);
      if (gl) {
        glVersion = 2;
      }
    }
    if (!gl) {
      gl = canvas.getContext('webgl', plugin.webglOptions);
      if (gl) {
        glVersion = 1;
      } else {
        warnOnce(`webgl-init-${slug}`, 'WebGL2 and WebGL1 unavailable; plugin may request 2D fallback');
      }
    }
  }

  /* ── Resource Tracking ──────────────────────────────────────────────────── */
  let disposed = false;
  let rafId = 0;
  let paused = false;
  let plusActive = container.getAttribute('data-plus-active') === 'true';
  let fpsEma = 60;
  let elapsedSec = 0;
  let lastFrameMs = 0;
  let accumulatorSec = 0;
  let lastFpsHudUpdateMs = 0;

  const timeouts = new Set<number>();
  const intervals = new Set<number>();
  const mediaStreams = new Set<MediaStream>();
  const auxCanvases = new Set<HTMLCanvasElement>();
  const cleanups: Array<() => void> = [];
  const audio = createAudioKit(slug);

  const maxDpr = clampFinite(plugin.maxDpr ?? DEFAULT_MAX_DPR, 1, 4, DEFAULT_MAX_DPR);
  const maxDt = clampFinite(plugin.maxDt ?? DEFAULT_MAX_DT, 0.005, 0.25, DEFAULT_MAX_DT);
  const fixedDt =
    plugin.fixedStepHz && Number.isFinite(plugin.fixedStepHz) && plugin.fixedStepHz > 0
      ? 1 / clampFinite(plugin.fixedStepHz, 1, 240, 60)
      : null;

  let size: CanvasSize = {
    width: 0,
    height: 0,
    dpr: 1,
    pixelWidth: 0,
    pixelHeight: 0,
  };

  const pointer: PointerInput = {
    x: 0,
    y: 0,
    u: 0.5,
    v: 0.5,
    dx: 0,
    dy: 0,
    down: false,
    button: 0,
    pointerId: -1,
    pointerType: 'mouse',
    inside: false,
    shiftKey: false,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
  };

  let hud: HudController | null = null;
  let instance: SandboxPluginInstance | null = null;
  let rebindStageInput: (() => void) | null = null;

  function addTrackedListener(
    target: EventTarget,
    type: string,
    listener: EventListenerOrEventListenerObject,
    opts?: boolean | AddEventListenerOptions
  ): () => void {
    if (disposed) return () => {};
    target.addEventListener(type, listener, opts);
    let removed = false;
    const remove = () => {
      if (removed) return;
      removed = true;
      target.removeEventListener(type, listener, opts);
    };
    cleanups.push(remove);
    return remove;
  }

  function trackedTimeout(fn: () => void, ms: number): number {
    if (disposed) return 0;
    const delay = clampFinite(ms, 0, 86_400_000, 0);
    const id = window.setTimeout(() => {
      timeouts.delete(id);
      if (!disposed) fn();
    }, delay);
    timeouts.add(id);
    return id;
  }

  function trackedInterval(fn: () => void, ms: number): number {
    if (disposed) return 0;
    const period = clampFinite(ms, 4, 86_400_000, 1000);
    const id = window.setInterval(() => {
      if (!disposed) fn();
    }, period);
    intervals.add(id);
    return id;
  }

  /* ── Plus Mode Synchronization ──────────────────────────────────────────── */
  function applyPlusState(nextActive: boolean, emitEvent = true): void {
    const normalized = Boolean(nextActive);
    plusActive = normalized;
    container.setAttribute('data-plus-active', normalized ? 'true' : 'false');
    hud?.setPlusActive(normalized);

    const plusBtn = stageRoot.querySelector<HTMLButtonElement>('[data-greenroom-plus-btn]');
    if (plusBtn) {
      plusBtn.setAttribute('aria-pressed', normalized ? 'true' : 'false');
      plusBtn.classList.toggle('bg-[#10b981]', normalized);
      plusBtn.classList.toggle('text-black', normalized);
      plusBtn.classList.toggle('bg-[#ff2a85]', !normalized);
      plusBtn.classList.toggle('text-white', !normalized);
      plusBtn.classList.toggle('plus-mode-pulse', !normalized);

      const indicator = plusBtn.querySelector<HTMLElement>('.plus-status-indicator');
      if (indicator) {
        indicator.textContent =
          locale === 'en'
            ? normalized
              ? '← STANDARD MODE'
              : 'ACTIVATE PLUS →'
            : normalized
              ? '← STANDART MODA DÖN'
              : 'PLUS MODA GEÇ →';
      }
    }

    if (emitEvent) {
      container.dispatchEvent(
        new CustomEvent('sandbox:plus-toggle', {
          detail: { slug, active: normalized },
          bubbles: true,
        })
      );
    }

    try {
      instance?.onPlusChange?.(normalized);
    } catch (err) {
      warnOnce(`plugin-plus-${slug}`, 'Plugin onPlusChange threw', err);
    }
  }

  /* ── Host API ───────────────────────────────────────────────────────────── */
  const host: SandboxHostApi = {
    slug,
    locale,
    container,
    get canvas() {
      return canvas;
    },
    get ctx2d() {
      return ctx2d;
    },
    get gl() {
      return gl;
    },
    get glVersion() {
      return glVersion;
    },
    stageSlot,
    audio,

    requestFallback2d(): CanvasRenderingContext2D | null {
      if (ctx2d) return ctx2d;
      if (!canvas) return null;
      // Replacing canvas guarantees clean 2D context even if WebGL failed after partial init
      gl = null;
      glVersion = 0;
      const fresh = canvas.cloneNode(false) as HTMLCanvasElement;
      canvas.replaceWith(fresh);
      canvas = fresh;
      ctx2d = canvas.getContext('2d', plugin.context2dOptions);
      if (ctx2d && size.width > 0 && size.height > 0) {
        canvas.width = size.pixelWidth;
        canvas.height = size.pixelHeight;
        ctx2d.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
      }
      // Rebind pointer/wheel listeners onto the replacement canvas element
      rebindStageInput?.();
      return ctx2d;
    },

    createAuxCanvas(width: number, height: number): AuxCanvasHandle | null {
      const w = Math.max(1, Math.floor(clampFinite(width, 1, 4096, 256)));
      const h = Math.max(1, Math.floor(clampFinite(height, 1, 4096, 256)));
      const aux = document.createElement('canvas');
      aux.width = w;
      aux.height = h;
      const auxCtx = aux.getContext('2d');
      if (!auxCtx) {
        warnOnce(`aux-canvas-${slug}`, 'Unable to create 2D context for auxiliary canvas');
        return null;
      }
      auxCanvases.add(aux);
      return {
        canvas: aux,
        ctx: auxCtx,
        resize(nextW: number, nextH: number) {
          aux.width = Math.max(1, Math.floor(clampFinite(nextW, 1, 4096, aux.width)));
          aux.height = Math.max(1, Math.floor(clampFinite(nextH, 1, 4096, aux.height)));
        },
      };
    },

    getSize() {
      return { ...size };
    },

    getFps() {
      return fpsEma;
    },

    isPaused() {
      return paused;
    },

    setPaused(nextPaused: boolean) {
      paused = Boolean(nextPaused);
      hud?.setPaused(paused);
      if (!paused) {
        lastFrameMs = performance.now();
      }
    },

    stepOnce() {
      if (disposed) return;
      const stepDt = fixedDt ?? 1 / 60;
      elapsedSec += stepDt;
      try {
        instance?.update?.(stepDt, elapsedSec);
        if (plugin.backend === 'dom' || (size.width > 0 && size.height > 0)) {
          instance?.render?.(elapsedSec);
        }
      } catch (err) {
        warnOnce(`plugin-step-${slug}`, 'Plugin error during single-step', err);
      }
    },

    isPlus() {
      return plusActive;
    },

    setPlus(active: boolean) {
      applyPlusState(active, true);
    },

    getPointer() {
      return pointer;
    },

    getParam<T extends ControlValue = ControlValue>(id: string): T | undefined {
      return hud?.getValue(id) as T | undefined;
    },

    setParam(id: string, value: ControlValue) {
      hud?.setValue(id, value);
    },

    setReadout(id, value, tone) {
      hud?.setReadout(id, value, tone);
    },

    setStatus(text, tone) {
      hud?.setStatus(text, tone);
    },

    setActivePreset(controlId, presetId) {
      hud?.setActivePreset(controlId, presetId);
    },

    getSlot(controlId) {
      return hud?.getSlot(controlId) ?? null;
    },

    trackMediaStream(stream: MediaStream): MediaStream {
      if (disposed) {
        stream.getTracks().forEach((t) => t.stop());
        return stream;
      }
      mediaStreams.add(stream);
      return stream;
    },

    setTimeout: trackedTimeout,
    setInterval: trackedInterval,
    clearTimeout(id: number) {
      timeouts.delete(id);
      window.clearTimeout(id);
    },
    clearInterval(id: number) {
      intervals.delete(id);
      window.clearInterval(id);
    },

    addListener(target, type, listener, opts) {
      return addTrackedListener(target, type, listener as EventListener, opts);
    },

    addElementListener: addTrackedListener,

    onCleanup(fn: () => void) {
      if (disposed) {
        fn();
        return () => {};
      }
      cleanups.push(fn);
      return () => {
        const idx = cleanups.indexOf(fn);
        if (idx >= 0) cleanups.splice(idx, 1);
      };
    },
  };

  /* ── Declarative Brutalist HUD Mount ────────────────────────────────────── */
  const showTransport = plugin.showTransport ?? plugin.backend !== 'dom';
  const showAudioToggle = plugin.showAudioToggle ?? Boolean(manifest?.capabilities.audio);
  const accentColor = plugin.accentColor ?? manifest?.accentColor ?? '#ffe600';

  if (hudRoot) {
    hud = createSandboxHud(hudRoot, {
      slug,
      locale,
      title: plugin.hudTitle,
      tip: plugin.tip,
      accentColor,
      controls: plugin.controls,
      showTransport,
      showAudioToggle,
      defaultCollapsedMobile: options.defaultCollapsedMobile,
      callbacks: {
        onControl(id, value) {
          try {
            instance?.onControl?.(id, value);
          } catch (err) {
            warnOnce(`plugin-ctrl-${slug}-${id}`, 'Plugin onControl threw', err);
          }
        },
        onPreset(controlId, presetId) {
          try {
            instance?.onPreset?.(controlId, presetId);
          } catch (err) {
            warnOnce(`plugin-preset-${slug}-${controlId}`, 'Plugin onPreset threw', err);
          }
        },
        onAction(id) {
          try {
            instance?.onAction?.(id);
          } catch (err) {
            warnOnce(`plugin-action-${slug}-${id}`, 'Plugin onAction threw', err);
          }
        },
        onTogglePause() {
          host.setPaused(!paused);
        },
        onStepOnce() {
          if (!paused) host.setPaused(true);
          host.stepOnce();
        },
        onReset() {
          try {
            instance?.onReset?.();
          } catch (err) {
            warnOnce(`plugin-reset-${slug}`, 'Plugin onReset threw', err);
          }
        },
        onToggleAudio() {
          if (!audio.isUnlocked) {
            audio.setMuted(false);
            void audio.unlock().then((unlockedCtx) => {
              hud?.setAudioState(Boolean(unlockedCtx), audio.isMuted);
            });
          } else {
            const nextMuted = audio.toggleMute();
            hud?.setAudioState(true, nextMuted);
          }
        },
      },
    });
  }

  /* ── Canvas Sizing & ResizeObserver ─────────────────────────────────────── */
  function measureAndResize(): void {
    if (disposed) return;
    const targetEl = canvasWrapper ?? container;
    const rect = targetEl.getBoundingClientRect();
    const width = Math.max(0, Math.floor(rect.width));
    const height = Math.max(0, Math.floor(rect.height));
    const dpr = clampFinite(window.devicePixelRatio || 1, 1, maxDpr, 1);
    const pixelWidth = Math.round(width * dpr);
    const pixelHeight = Math.round(height * dpr);

    const unchanged =
      size.width === width &&
      size.height === height &&
      size.dpr === dpr &&
      size.pixelWidth === pixelWidth &&
      size.pixelHeight === pixelHeight;

    if (unchanged) return;

    size = { width, height, dpr, pixelWidth, pixelHeight };

    if (canvas && plugin.backend !== 'dom') {
      if (pixelWidth > 0 && pixelHeight > 0) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
        if (ctx2d) {
          ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        } else if (gl) {
          gl.viewport(0, 0, pixelWidth, pixelHeight);
        }
      }
    }

    try {
      instance?.resize?.({ ...size });
      if (plugin.backend === 'dom' || (width > 0 && height > 0)) {
        instance?.render?.(elapsedSec);
      }
    } catch (err) {
      warnOnce(`plugin-resize-${slug}`, 'Plugin resize/render threw', err);
    }
  }

  /* ── Fullscreen & Plus Mode Action Bar Wiring ───────────────────────────── */
  function bindActionBar(): void {
    const fsBtn = stageRoot.querySelector<HTMLButtonElement>('[data-greenroom-fs-btn]');
    const exitFsBtn = stageRoot.querySelector<HTMLButtonElement>('[data-greenroom-exit-fs-btn]');
    const plusBtn = stageRoot.querySelector<HTMLButtonElement>('[data-greenroom-plus-btn]');
    const plusToast = stageRoot.querySelector<HTMLElement>('[data-greenroom-plus-toast]');
    const noPlusToast = stageRoot.querySelector<HTMLElement>('[data-greenroom-no-plus-toast]');

    // Keep Exit Fullscreen button inside container so native fullscreen displays it
    if (exitFsBtn && exitFsBtn.parentElement !== container) {
      container.appendChild(exitFsBtn);
    }

    const isFullscreen = () =>
      getFullscreenElement() === container || container.classList.contains('sandbox-fullscreen-fallback');

    const updateFsUi = () => {
      if (disposed) return;
      const full = isFullscreen();
      if (fsBtn) {
        fsBtn.setAttribute('aria-pressed', full ? 'true' : 'false');
        fsBtn.classList.toggle('bg-[#ffe600]', full);
        fsBtn.classList.toggle('bg-white', !full);
      }
      if (exitFsBtn) {
        exitFsBtn.classList.toggle('hidden', !full);
      }
      trackedTimeout(measureAndResize, 40);
      trackedTimeout(measureAndResize, 160);
    };

    const toggleFullscreen = async () => {
      if (disposed) return;
      if (!isFullscreen()) {
        const reqTarget = container as HTMLElement & {
          webkitRequestFullscreen?: () => Promise<void> | void;
        };
        try {
          if (typeof reqTarget.requestFullscreen === 'function') {
            await reqTarget.requestFullscreen();
          } else if (typeof reqTarget.webkitRequestFullscreen === 'function') {
            await reqTarget.webkitRequestFullscreen();
          } else {
            container.classList.add('sandbox-fullscreen-fallback');
            document.body.classList.add('overflow-hidden');
          }
        } catch (err) {
          warnOnce(`fullscreen-enter-${slug}`, 'Native fullscreen rejected; using CSS fallback', err);
          container.classList.add('sandbox-fullscreen-fallback');
          document.body.classList.add('overflow-hidden');
        }
      } else {
        const doc = document as Document & {
          webkitExitFullscreen?: () => Promise<void> | void;
        };
        if (getFullscreenElement() === container) {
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
        container.classList.remove('sandbox-fullscreen-fallback');
        document.body.classList.remove('overflow-hidden');
      }
      updateFsUi();
    };

    if (fsBtn) addTrackedListener(fsBtn, 'click', () => void toggleFullscreen());
    if (exitFsBtn) addTrackedListener(exitFsBtn, 'click', () => void toggleFullscreen());
    addTrackedListener(document, 'fullscreenchange', updateFsUi);
    addTrackedListener(document, 'webkitfullscreenchange', updateFsUi);
    addTrackedListener(window, 'keydown', (ev) => {
      const e = ev as KeyboardEvent;
      if (e.key === 'Escape' && container.classList.contains('sandbox-fullscreen-fallback')) {
        container.classList.remove('sandbox-fullscreen-fallback');
        document.body.classList.remove('overflow-hidden');
        updateFsUi();
      }
    });

    // Plus Mode Unlock Engagement Tracker
    const plusCfg = manifest?.plusMode;
    const threshold = plusCfg?.unlockThreshold ?? 300;

    const trackEngagement = (sessionKey: string, onUnlock: () => void) => {
      if (safeStorageGet(sessionKey, slug) === 'true') {
        onUnlock();
        return;
      }
      let score = 0;
      let unlocked = false;
      let dragging = false;
      let lastMoveMs = 0;

      const engagementCleanups: Array<() => void> = [];
      let engagementIntervalId = 0;

      const teardownEngagement = () => {
        if (engagementIntervalId) {
          host.clearInterval(engagementIntervalId);
          engagementIntervalId = 0;
        }
        for (const fn of engagementCleanups) fn();
        engagementCleanups.length = 0;
      };

      const addScore = (pts: number) => {
        if (unlocked || disposed) return;
        score += pts;
        if (score >= threshold) {
          unlocked = true;
          teardownEngagement();
          safeStorageSet(sessionKey, 'true', slug);
          window.dispatchEvent(new CustomEvent('terminal-confetti'));
          onUnlock();
        }
      };

      engagementCleanups.push(
        addTrackedListener(
          container,
          'pointerdown',
          () => {
            dragging = true;
            addScore(15);
          },
          { passive: true }
        ),
        addTrackedListener(window, 'pointerup', () => {
          dragging = false;
        }),
        addTrackedListener(
          container,
          'pointermove',
          () => {
            if (!dragging) return;
            const now = performance.now();
            if (now - lastMoveMs >= 60) {
              lastMoveMs = now;
              addScore(2);
            }
          },
          { passive: true }
        ),
        addTrackedListener(
          container,
          'click',
          (ev) => {
            const target = ev.target as HTMLElement | null;
            if (target?.closest('button')) addScore(15);
          },
          { passive: true }
        ),
        addTrackedListener(
          container,
          'input',
          () => addScore(15),
          { passive: true }
        )
      );
      engagementIntervalId = trackedInterval(() => {
        if (dragging) addScore(5);
      }, 1000);
    };

    if (plusBtn && plusCfg?.hasPlus) {
      const sessionKey = `plus_unlocked_${slug}`;
      const revealPlusBtn = (animate: boolean) => {
        plusBtn.classList.remove('hidden');
        plusBtn.style.display = '';
        if (animate) {
          plusBtn.classList.add('animate-bounce');
          trackedTimeout(() => plusBtn.classList.remove('animate-bounce'), 2500);
          if (plusToast) {
            plusToast.classList.remove('hidden');
            plusToast.style.display = '';
            trackedTimeout(() => {
              plusToast.classList.add('hidden');
              plusToast.style.display = 'none';
            }, 4000);
          }
        }
      };

      if (safeStorageGet(sessionKey, slug) === 'true') {
        revealPlusBtn(false);
      } else {
        trackEngagement(sessionKey, () => revealPlusBtn(true));
      }

      addTrackedListener(plusBtn, 'click', () => {
        applyPlusState(!plusActive, true);
      });
    } else if (noPlusToast && plusCfg?.hasNoPlusNotice) {
      const sessionKey = `no_plus_shown_${slug}`;
      if (safeStorageGet(sessionKey, slug) !== 'true') {
        trackEngagement(sessionKey, () => {
          noPlusToast.classList.remove('hidden');
          noPlusToast.style.display = 'inline-flex';
          trackedTimeout(() => {
            noPlusToast.classList.add('hidden');
            noPlusToast.style.display = 'none';
          }, 5000);
        });
      }
    }
  }

  /* ── Plugin Instantiation ───────────────────────────────────────────────── */
  try {
    instance = plugin.create(host);
  } catch (err) {
    warnOnce(`plugin-create-${slug}`, 'Plugin create() threw', err);
    instance = {};
  }

  bindActionBar();

  // Initial sizing & ResizeObserver
  measureAndResize();
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => measureAndResize());
    ro.observe(canvasWrapper ?? container);
    cleanups.push(() => ro.disconnect());
  }
  addTrackedListener(window, 'resize', measureAndResize);

  /* ── Unified Pointer, Wheel & Keyboard Input ────────────────────────────── */
  const getInputTarget = (): HTMLElement => (canvas && plugin.backend !== 'dom' ? canvas : container);

  const updatePointerCoords = (e: PointerEvent) => {
    const target = getInputTarget();
    const rect = target.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    const nextX = e.clientX - rect.left;
    const nextY = e.clientY - rect.top;
    pointer.dx = nextX - pointer.x;
    pointer.dy = nextY - pointer.y;
    pointer.x = nextX;
    pointer.y = nextY;
    pointer.u = clampFinite(nextX / w, 0, 1, 0.5);
    pointer.v = clampFinite(nextY / h, 0, 1, 0.5);
    pointer.button = e.button;
    pointer.pointerId = e.pointerId;
    pointer.pointerType = e.pointerType;
    pointer.shiftKey = e.shiftKey;
    pointer.altKey = e.altKey;
    pointer.ctrlKey = e.ctrlKey;
    pointer.metaKey = e.metaKey;
  };

  let stageInputCleanups: Array<() => void> = [];

  const bindStageInput = () => {
    for (const fn of stageInputCleanups) fn();
    stageInputCleanups = [];
    if (disposed) return;

    const target = getInputTarget();

    stageInputCleanups.push(
      addTrackedListener(target, 'pointerdown', (ev) => {
        const e = ev as PointerEvent;
        updatePointerCoords(e);
        pointer.dx = 0;
        pointer.dy = 0;
        pointer.down = true;
        pointer.inside = true;
        if (typeof target.setPointerCapture === 'function') {
          try {
            target.setPointerCapture(e.pointerId);
          } catch (err) {
            warnOnce(`ptr-capture-${slug}`, 'setPointerCapture failed', err);
          }
        }
        try {
          instance?.onPointerDown?.({ ...pointer });
        } catch (err) {
          warnOnce(`plugin-pdown-${slug}`, 'Plugin onPointerDown threw', err);
        }
      }),
      addTrackedListener(target, 'pointermove', (ev) => {
        const e = ev as PointerEvent;
        updatePointerCoords(e);
        pointer.inside = true;
        try {
          instance?.onPointerMove?.({ ...pointer });
        } catch (err) {
          warnOnce(`plugin-pmove-${slug}`, 'Plugin onPointerMove threw', err);
        }
      }),
      addTrackedListener(target, 'pointerleave', (ev) => {
        const e = ev as PointerEvent;
        updatePointerCoords(e);
        pointer.inside = false;
        try {
          instance?.onPointerLeave?.({ ...pointer });
        } catch (err) {
          warnOnce(`plugin-pleave-${slug}`, 'Plugin onPointerLeave threw', err);
        }
      })
    );

    if (instance?.onWheel) {
      stageInputCleanups.push(
        addTrackedListener(
          target,
          'wheel',
          (ev) => {
            const e = ev as WheelEvent;
            const rect = target.getBoundingClientRect();
            const w = Math.max(1, rect.width);
            const h = Math.max(1, rect.height);
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const wheelData: WheelInput = {
              x,
              y,
              u: clampFinite(x / w, 0, 1, 0.5),
              v: clampFinite(y / h, 0, 1, 0.5),
              deltaX: e.deltaX,
              deltaY: e.deltaY,
              ctrlKey: e.ctrlKey,
              shiftKey: e.shiftKey,
            };
            e.preventDefault();
            try {
              instance?.onWheel?.(wheelData);
            } catch (err) {
              warnOnce(`plugin-wheel-${slug}`, 'Plugin onWheel threw', err);
            }
          },
          { passive: false }
        )
      );
    }
  };

  rebindStageInput = bindStageInput;
  bindStageInput();

  const handlePointerUp = (ev: Event) => {
    const e = ev as PointerEvent;
    if (!pointer.down) return;
    updatePointerCoords(e);
    pointer.down = false;
    try {
      instance?.onPointerUp?.({ ...pointer });
    } catch (err) {
      warnOnce(`plugin-pup-${slug}`, 'Plugin onPointerUp threw', err);
    }
  };

  addTrackedListener(window, 'pointerup', handlePointerUp);
  addTrackedListener(window, 'pointercancel', handlePointerUp);

  addTrackedListener(window, 'keydown', (ev) => {
    const e = ev as KeyboardEvent;
    if (disposed || !container.isConnected) return;
    if (isTextInputElement(e.target)) return;

    const keyData: KeyInput = {
      key: e.key,
      code: e.code,
      repeat: e.repeat,
      shiftKey: e.shiftKey,
      altKey: e.altKey,
      ctrlKey: e.ctrlKey,
      metaKey: e.metaKey,
      preventDefault: () => e.preventDefault(),
    };

    if (instance?.onKeyDown) {
      try {
        instance.onKeyDown(keyData);
      } catch (err) {
        warnOnce(`plugin-keydown-${slug}`, 'Plugin onKeyDown threw', err);
      }
    }
  });

  addTrackedListener(window, 'keyup', (ev) => {
    const e = ev as KeyboardEvent;
    if (disposed || !container.isConnected) return;
    if (isTextInputElement(e.target)) return;
    if (!instance?.onKeyUp) return;
    try {
      instance.onKeyUp({
        key: e.key,
        code: e.code,
        repeat: e.repeat,
        shiftKey: e.shiftKey,
        altKey: e.altKey,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        preventDefault: () => e.preventDefault(),
      });
    } catch (err) {
      warnOnce(`plugin-keyup-${slug}`, 'Plugin onKeyUp threw', err);
    }
  });

  /* ── rAF Main Loop ──────────────────────────────────────────────────────── */
  const hasLoop = Boolean(instance?.update || instance?.render);

  function frame(nowMs: number): void {
    if (disposed) return;
    rafId = window.requestAnimationFrame(frame);

    if (lastFrameMs === 0) {
      lastFrameMs = nowMs;
      return;
    }

    const rawDt = (nowMs - lastFrameMs) / 1000;
    lastFrameMs = nowMs;

    if (rawDt > 0.0005 && rawDt < 1) {
      const instantFps = 1 / rawDt;
      fpsEma = fpsEma * 0.9 + instantFps * 0.1;
    }

    if (nowMs - lastFpsHudUpdateMs >= 250) {
      lastFpsHudUpdateMs = nowMs;
      hud?.setFps(paused ? 0 : fpsEma);
      if (showAudioToggle) {
        hud?.setAudioState(audio.isUnlocked, audio.isMuted);
      }
    }

    const dt = clampFinite(rawDt, 0, maxDt, 1 / 60);

    if (!paused && instance?.update) {
      try {
        if (fixedDt !== null) {
          accumulatorSec = Math.min(accumulatorSec + dt, fixedDt * MAX_FIXED_SUBSTEPS);
          let steps = 0;
          while (accumulatorSec >= fixedDt && steps < MAX_FIXED_SUBSTEPS) {
            elapsedSec += fixedDt;
            instance.update(fixedDt, elapsedSec);
            accumulatorSec -= fixedDt;
            steps++;
          }
        } else {
          elapsedSec += dt;
          instance.update(dt, elapsedSec);
        }
      } catch (err) {
        warnOnce(`plugin-update-${slug}`, 'Plugin update() threw', err);
      }
    }

    if (instance?.render && (plugin.backend === 'dom' || (size.width > 0 && size.height > 0))) {
      try {
        instance.render(elapsedSec);
      } catch (err) {
        warnOnce(`plugin-render-${slug}`, 'Plugin render() threw', err);
      }
    }
  }

  if (hasLoop && typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    rafId = window.requestAnimationFrame(frame);
  }

  /* ── Complete Teardown (including astro:before-swap) ────────────────────── */
  const dispose = (): void => {
    if (disposed) return;
    disposed = true;

    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }

    for (const id of timeouts) {
      window.clearTimeout(id);
    }
    timeouts.clear();

    for (const id of intervals) {
      window.clearInterval(id);
    }
    intervals.clear();

    for (const stream of mediaStreams) {
      for (const track of stream.getTracks()) {
        try {
          track.stop();
        } catch (err) {
          warnOnce(`media-stop-${slug}`, 'MediaStreamTrack.stop() failed during dispose', err);
        }
      }
    }
    mediaStreams.clear();

    try {
      instance?.dispose?.();
    } catch (err) {
      warnOnce(`plugin-dispose-${slug}`, 'Plugin dispose() threw', err);
    }
    instance = null;

    audio.dispose();

    for (const aux of auxCanvases) {
      aux.width = 0;
      aux.height = 0;
    }
    auxCanvases.clear();

    if (getFullscreenElement() === container) {
      const doc = document as Document & { webkitExitFullscreen?: () => Promise<void> | void };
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
    container.classList.remove('sandbox-fullscreen-fallback');
    document.body.classList.remove('overflow-hidden');

    rebindStageInput = null;
    stageInputCleanups.length = 0;

    for (const fn of cleanups) {
      try {
        fn();
      } catch (err) {
        warnOnce(`runtime-cleanup-${slug}`, 'Runtime cleanup threw during dispose', err);
      }
    }
    cleanups.length = 0;

    hud?.dispose();
    hud = null;

    document.removeEventListener('astro:before-swap', dispose);
    if (hostEl.__greenroomHandle === handle) {
      delete hostEl.__greenroomHandle;
    }
  };

  document.addEventListener('astro:before-swap', dispose, { once: true });

  const handle: MountedSandboxHandle = {
    slug,
    host,
    isDisposed: () => disposed,
    dispose,
  };

  hostEl.__greenroomHandle = handle;
  return handle;
}
