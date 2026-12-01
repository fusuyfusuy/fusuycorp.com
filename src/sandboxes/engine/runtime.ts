/**
 * Greenroom Sandbox Engine — Unified Runtime Host (`mountSandbox`).
 * Coordinates atomic mount/teardown, dirty-gated rAF loop, race-safe fullscreen,
 * Plus Mode engagement, WebGL context release, and delegated internal helpers.
 */

import { createAudioKit } from './audio.ts';
import { clampFinite, warnOnce } from './diagnostics.ts';
import {
  applyFallbackFullscreen,
  clearFallbackFullscreen,
  exitNativeFullscreenAsync,
  exitNativeFullscreenSafe,
  isContainerFullscreen,
  syncFullscreenButtons,
  type VendorFullscreenElement,
} from './fullscreen.ts';
import { createHostApi, createHudCallbacks } from './hostApi.ts';
import { createSandboxHud, type HudController } from './hud.ts';
import { createInputController, type InputController } from './input.ts';
import {
  revealPlusButton,
  safeStorageGet,
  safeStorageSet,
  showNoPlusNotice,
  syncPlusButtonUi,
} from './plusMode.ts';
import { createResourceTracker } from './resources.ts';
import {
  acquireGraphicsContext,
  applyCanvasBackingSize,
  createInitialPointer,
  measureStageCanvasSize,
  resolveAndConfigureStage,
} from './stage.ts';
import type {
  CanvasSize,
  MountedSandboxHandle,
  MountSandboxOptions,
  SandboxPlugin,
  SandboxPluginInstance,
} from './types.ts';

interface StageElementWithHandle extends HTMLElement {
  __greenroomHandle?: MountedSandboxHandle;
}

const DEFAULT_MAX_DPR = 2;
const DEFAULT_MAX_DT = 0.05;
const MAX_FIXED_SUBSTEPS = 4;

export function mountSandbox(
  stageRoot: HTMLElement,
  plugin: SandboxPlugin,
  options: MountSandboxOptions
): MountedSandboxHandle {
  const hostEl = stageRoot as StageElementWithHandle;
  if (hostEl.__greenroomHandle && !hostEl.__greenroomHandle.isDisposed()) {
    hostEl.__greenroomHandle.dispose();
  }

  const { slug } = plugin;
  const { locale, manifest } = options;
  const { container, canvasWrapper, hudRoot, stageSlot, canvas: initialCanvas } =
    resolveAndConfigureStage(stageRoot, plugin);
  let canvas = initialCanvas;
  let { ctx2d, gl, glVersion } = acquireGraphicsContext(canvas, plugin);

  let disposed = false;
  let rafId = 0;
  let paused = false;
  let dirtyRender = true;
  let plusActive = container.getAttribute('data-plus-active') === 'true';
  let fpsEma = 60;
  let elapsedSec = 0;
  let lastFrameMs = 0;
  let accumulatorSec = 0;
  let lastFpsHudUpdateMs = 0;

  const res = createResourceTracker(slug, () => disposed);
  const { addTrackedListener, trackedTimeout, trackedInterval } = res;
  const audio = createAudioKit(slug);

  const maxDpr = clampFinite(plugin.maxDpr ?? DEFAULT_MAX_DPR, 1, 4, DEFAULT_MAX_DPR);
  const maxDt = clampFinite(plugin.maxDt ?? DEFAULT_MAX_DT, 0.005, 0.25, DEFAULT_MAX_DT);
  const fixedDt =
    plugin.fixedStepHz && Number.isFinite(plugin.fixedStepHz) && plugin.fixedStepHz > 0
      ? 1 / clampFinite(plugin.fixedStepHz, 1, 240, 60)
      : null;

  let size: CanvasSize = { width: 0, height: 0, dpr: 1, pixelWidth: 0, pixelHeight: 0 };
  const pointer = createInitialPointer();
  let hud: HudController | null = null;
  let instance: SandboxPluginInstance | null = null;
  let inputCtrl: InputController | null = null;
  let handle: MountedSandboxHandle | null = null;

  const markDirty = () => {
    dirtyRender = true;
  };

  function releaseWebGlContext(): void {
    if (!gl) return;
    try {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    } catch (err) {
      warnOnce(`webgl-lose-${slug}`, 'WEBGL_lose_context failed', err);
    }
    gl = null;
    glVersion = 0;
  }

  function dispose(): void {
    if (disposed) return;
    disposed = true;
    document.removeEventListener('astro:before-swap', dispose);

    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    try { instance?.dispose?.(); }
    catch (err) { warnOnce(`plugin-dispose-${slug}`, 'Plugin dispose() threw', err); }
    instance = null;

    audio.dispose();
    releaseWebGlContext();
    if (canvas) { canvas.width = 0; canvas.height = 0; }

    exitNativeFullscreenSafe(container, slug);
    clearFallbackFullscreen(container);
    inputCtrl?.clearStageCleanups();
    inputCtrl = null;

    res.disposeAll();
    hud?.dispose();
    hud = null;
    if (handle && hostEl.__greenroomHandle === handle) delete hostEl.__greenroomHandle;
  }

  // Register teardown BEFORE mounting HUD or plugin so partial-init faults never leak
  document.addEventListener('astro:before-swap', dispose, { once: true });

  function applyPlusState(nextActive: boolean, emitEvent = true): void {
    const normalized = Boolean(nextActive);
    plusActive = normalized;
    dirtyRender = true;
    container.setAttribute('data-plus-active', normalized ? 'true' : 'false');
    hud?.setPlusActive(normalized);
    syncPlusButtonUi(stageRoot, locale, normalized);
    if (emitEvent) {
      container.dispatchEvent(
        new CustomEvent('sandbox:plus-toggle', { detail: { slug, active: normalized }, bubbles: true })
      );
    }
    try { instance?.onPlusChange?.(normalized); }
    catch (err) { warnOnce(`plugin-plus-${slug}`, 'Plugin onPlusChange threw', err); }
  }

  const host = createHostApi({
    slug,
    locale,
    container,
    stageSlot,
    audio,
    pointer,
    auxCanvases: res.auxCanvases,
    mediaStreams: res.mediaStreams,
    timeouts: res.timeouts,
    intervals: res.intervals,
    cleanups: res.cleanups,
    getCanvas: () => canvas,
    getCtx2d: () => ctx2d,
    getGl: () => gl,
    getGlVersion: () => glVersion,
    getSize: () => size,
    getFps: () => fpsEma,
    isPaused: () => paused,
    setPaused(nextPaused: boolean) {
      paused = Boolean(nextPaused);
      dirtyRender = true;
      hud?.setPaused(paused);
      if (!paused) lastFrameMs = performance.now();
    },
    stepOnce() {
      if (disposed) return;
      const stepDt = fixedDt ?? 1 / 60;
      elapsedSec += stepDt;
      dirtyRender = true;
      try {
        instance?.update?.(stepDt, elapsedSec);
        if (plugin.backend === 'dom' || (size.width > 0 && size.height > 0)) {
          dirtyRender = false;
          instance?.render?.(elapsedSec);
        }
      } catch (err) {
        warnOnce(`plugin-step-${slug}`, 'Plugin error during single-step', err);
      }
    },
    isPlus: () => plusActive,
    setPlus: (active: boolean) => applyPlusState(active, true),
    isDisposed: () => disposed,
    getHud: () => hud,
    requestFallback2d() {
      if (ctx2d) return ctx2d;
      if (!canvas) return null;
      releaseWebGlContext();
      const fresh = canvas.cloneNode(false) as HTMLCanvasElement;
      canvas.replaceWith(fresh);
      canvas = fresh;
      ctx2d = canvas.getContext('2d', plugin.context2dOptions);
      applyCanvasBackingSize(canvas, 'canvas2d', size, ctx2d, null);
      inputCtrl?.rebindStageInput();
      dirtyRender = true;
      return ctx2d;
    },
    trackedTimeout,
    trackedInterval,
    addTrackedListener,
    markDirty,
  });

  function measureAndResize(): void {
    if (disposed) return;
    const nextSize = measureStageCanvasSize(canvasWrapper ?? container, size, maxDpr);
    if (!nextSize) return;
    size = nextSize;
    dirtyRender = true;
    applyCanvasBackingSize(canvas, plugin.backend, size, ctx2d, gl);
    try {
      instance?.resize?.({ ...size });
      if (plugin.backend === 'dom' || (size.width > 0 && size.height > 0)) {
        dirtyRender = false;
        instance?.render?.(elapsedSec);
      }
    } catch (err) {
      warnOnce(`plugin-resize-${slug}`, 'Plugin resize/render threw', err);
    }
  }

  function bindActionBar(): void {
    const fsBtn = stageRoot.querySelector<HTMLButtonElement>('[data-greenroom-fs-btn]');
    const exitFsBtn = stageRoot.querySelector<HTMLButtonElement>('[data-greenroom-exit-fs-btn]');
    const plusBtn = stageRoot.querySelector<HTMLButtonElement>('[data-greenroom-plus-btn]');
    const plusToast = stageRoot.querySelector<HTMLElement>('[data-greenroom-plus-toast]');
    const noPlusToast = stageRoot.querySelector<HTMLElement>('[data-greenroom-no-plus-toast]');
    if (exitFsBtn && exitFsBtn.parentElement !== container) container.appendChild(exitFsBtn);

    const updateFsUi = () => {
      if (disposed) return;
      syncFullscreenButtons(container, fsBtn, exitFsBtn);
      trackedTimeout(measureAndResize, 40);
      trackedTimeout(measureAndResize, 160);
    };

    const toggleFullscreen = async () => {
      if (disposed) return;
      if (!isContainerFullscreen(container)) {
        const reqTarget = container as VendorFullscreenElement;
        try {
          if (typeof reqTarget.requestFullscreen === 'function') await reqTarget.requestFullscreen();
          else if (typeof reqTarget.webkitRequestFullscreen === 'function') await reqTarget.webkitRequestFullscreen();
          else applyFallbackFullscreen(container);
          if (disposed) {
            document.exitFullscreen?.().catch((err) => {
              warnOnce(`fs-late-exit-${slug}`, 'Late exitFullscreen rejected after dispose', err);
            });
            return;
          }
        } catch (err) {
          if (disposed) return;
          warnOnce(`fullscreen-enter-${slug}`, 'Native fullscreen rejected; using CSS fallback', err);
          applyFallbackFullscreen(container);
        }
      } else {
        await exitNativeFullscreenAsync(container, slug);
        if (disposed) return;
        clearFallbackFullscreen(container);
      }
      updateFsUi();
    };

    if (fsBtn) addTrackedListener(fsBtn, 'click', () => void toggleFullscreen());
    if (exitFsBtn) addTrackedListener(exitFsBtn, 'click', () => void toggleFullscreen());
    addTrackedListener(document, 'fullscreenchange', updateFsUi);
    addTrackedListener(document, 'webkitfullscreenchange', updateFsUi);
    addTrackedListener(window, 'keydown', (ev) => {
      if ((ev as KeyboardEvent).key === 'Escape' && container.classList.contains('sandbox-fullscreen-fallback')) {
        clearFallbackFullscreen(container);
        updateFsUi();
      }
    });

    const plusCfg = manifest?.plusMode;
    const threshold = plusCfg?.unlockThreshold ?? 300;
    const trackEngagement = (sessionKey: string, onUnlock: () => void) => {
      let score = 0;
      let unlocked = false;
      let dragging = false;
      let lastMoveMs = 0;
      const engCleanups: Array<() => void> = [];
      let engInterval = 0;
      const stopDrag = () => { dragging = false; };
      const addScore = (pts: number) => {
        if (unlocked || disposed) return;
        score += pts;
        if (score >= threshold) {
          unlocked = true;
          if (engInterval) host.clearInterval(engInterval);
          engCleanups.forEach((fn) => fn());
          engCleanups.length = 0;
          safeStorageSet(sessionKey, 'true', slug);
          window.dispatchEvent(new CustomEvent('terminal-confetti'));
          onUnlock();
        }
      };
      engCleanups.push(
        addTrackedListener(container, 'pointerdown', () => { dragging = true; addScore(15); }, { passive: true }),
        addTrackedListener(window, 'pointerup', stopDrag),
        addTrackedListener(window, 'pointercancel', stopDrag),
        addTrackedListener(window, 'blur', stopDrag),
        addTrackedListener(container, 'pointermove', () => {
          if (!dragging) return;
          const now = performance.now();
          if (now - lastMoveMs >= 60) { lastMoveMs = now; addScore(2); }
        }, { passive: true }),
        addTrackedListener(container, 'click', (ev) => {
          if ((ev.target as HTMLElement | null)?.closest('button')) addScore(15);
        }, { passive: true }),
        addTrackedListener(container, 'input', () => addScore(15), { passive: true })
      );
      engInterval = trackedInterval(() => { if (dragging) addScore(5); }, 1000);
    };

    if (plusBtn && plusCfg?.hasPlus) {
      const sessionKey = `plus_unlocked_${slug}`;
      if (safeStorageGet(sessionKey, slug) === 'true') revealPlusButton(plusBtn, plusToast, false, trackedTimeout);
      else trackEngagement(sessionKey, () => revealPlusButton(plusBtn, plusToast, true, trackedTimeout));
      addTrackedListener(plusBtn, 'click', () => applyPlusState(!plusActive, true));
    } else if (noPlusToast && plusCfg?.hasNoPlusNotice) {
      const sessionKey = `no_plus_shown_${slug}`;
      if (safeStorageGet(sessionKey, slug) !== 'true') {
        trackEngagement(sessionKey, () => showNoPlusNotice(noPlusToast, trackedTimeout));
      }
    }
  }

  const showTransport = plugin.showTransport ?? plugin.backend !== 'dom';
  const showAudioToggle = plugin.showAudioToggle ?? Boolean(manifest?.capabilities?.audio);
  const accentColor = plugin.accentColor ?? manifest?.accentColor ?? '#ffe600';

  function frame(nowMs: number): void {
    if (disposed) return;
    rafId = window.requestAnimationFrame(frame);
    if (lastFrameMs === 0) { lastFrameMs = nowMs; return; }
    const rawDt = (nowMs - lastFrameMs) / 1000;
    lastFrameMs = nowMs;
    if (rawDt > 0.0005 && rawDt < 1) fpsEma = fpsEma * 0.9 + (1 / rawDt) * 0.1;
    if (nowMs - lastFpsHudUpdateMs >= 250) {
      lastFpsHudUpdateMs = nowMs;
      hud?.setFps(paused ? 0 : fpsEma);
      if (showAudioToggle) hud?.setAudioState(audio.isUnlocked, audio.isMuted);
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
    const canRender = plugin.backend === 'dom' || (size.width > 0 && size.height > 0);
    if (instance?.render && canRender && (!paused || dirtyRender)) {
      dirtyRender = false;
      try { instance.render(elapsedSec); }
      catch (err) { warnOnce(`plugin-render-${slug}`, 'Plugin render() threw', err); }
    }
  }

  try {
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
        callbacks: createHudCallbacks({ slug, audio, host, getInstance: () => instance, getHud: () => hud, markDirty }),
      });
      if (plusActive) hud.setPlusActive(true);
    }
    instance = plugin.create(host);
    bindActionBar();
    measureAndResize();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => measureAndResize());
      ro.observe(canvasWrapper ?? container);
      res.cleanups.push(() => ro.disconnect());
    }
    addTrackedListener(window, 'resize', measureAndResize);
    inputCtrl = createInputController({
      slug,
      container,
      pointer,
      getInputTarget: () => (canvas && plugin.backend !== 'dom' ? canvas : container),
      getInstance: () => instance,
      isDisposed: () => disposed,
      addTrackedListener,
      markDirty,
    });
    if ((instance?.update || instance?.render) && typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      rafId = window.requestAnimationFrame(frame);
    }
  } catch (err) {
    dispose();
    throw err;
  }

  handle = { slug, host, isDisposed: () => disposed, dispose };
  hostEl.__greenroomHandle = handle;
  return handle;
}
