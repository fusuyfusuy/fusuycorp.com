/**
 * Greenroom Sandbox Engine — Host API & HUD Callback Builders.
 * Internal helper module behind `mountSandbox` keeping the runtime coordinator flat and readable.
 */

import { clampFinite, warnOnce } from './diagnostics.ts';
import type { HudCallbacks, HudController } from './hud.ts';
import type { TrackedListenerFn } from './input.ts';
import type {
  AudioKit,
  AuxCanvasHandle,
  CanvasSize,
  ControlValue,
  Locale,
  PointerInput,
  SandboxHostApi,
  SandboxPluginInstance,
} from './types.ts';

export interface HostApiDeps {
  slug: string;
  locale: Locale;
  container: HTMLElement;
  stageSlot: HTMLElement;
  audio: AudioKit;
  pointer: PointerInput;
  auxCanvases: Set<HTMLCanvasElement>;
  mediaStreams: Set<MediaStream>;
  timeouts: Set<number>;
  intervals: Set<number>;
  cleanups: Array<() => void>;
  getCanvas: () => HTMLCanvasElement | null;
  getCtx2d: () => CanvasRenderingContext2D | null;
  getGl: () => WebGL2RenderingContext | WebGLRenderingContext | null;
  getGlVersion: () => 0 | 1 | 2;
  getSize: () => CanvasSize;
  getFps: () => number;
  isPaused: () => boolean;
  setPaused: (paused: boolean) => void;
  stepOnce: () => void;
  isPlus: () => boolean;
  setPlus: (active: boolean) => void;
  isDisposed: () => boolean;
  getHud: () => HudController | null;
  requestFallback2d: () => CanvasRenderingContext2D | null;
  trackedTimeout: (fn: () => void, ms: number) => number;
  trackedInterval: (fn: () => void, ms: number) => number;
  addTrackedListener: TrackedListenerFn;
  markDirty: () => void;
}

export function createHostApi(deps: HostApiDeps): SandboxHostApi {
  return {
    slug: deps.slug,
    locale: deps.locale,
    container: deps.container,
    get canvas() {
      return deps.getCanvas();
    },
    get ctx2d() {
      return deps.getCtx2d();
    },
    get gl() {
      return deps.getGl();
    },
    get glVersion() {
      return deps.getGlVersion();
    },
    stageSlot: deps.stageSlot,
    audio: deps.audio,
    requestFallback2d: deps.requestFallback2d,

    createAuxCanvas(width: number, height: number): AuxCanvasHandle | null {
      const w = Math.max(1, Math.floor(clampFinite(width, 1, 4096, 256)));
      const h = Math.max(1, Math.floor(clampFinite(height, 1, 4096, 256)));
      const aux = document.createElement('canvas');
      aux.width = w;
      aux.height = h;
      const auxCtx = aux.getContext('2d');
      if (!auxCtx) {
        warnOnce(`aux-canvas-${deps.slug}`, 'Unable to create 2D context for auxiliary canvas');
        return null;
      }
      deps.auxCanvases.add(aux);
      return {
        canvas: aux,
        ctx: auxCtx,
        resize(nextW: number, nextH: number) {
          aux.width = Math.max(1, Math.floor(clampFinite(nextW, 1, 4096, aux.width)));
          aux.height = Math.max(1, Math.floor(clampFinite(nextH, 1, 4096, aux.height)));
        },
      };
    },

    getSize: () => ({ ...deps.getSize() }),
    getFps: deps.getFps,
    isPaused: deps.isPaused,
    setPaused: deps.setPaused,
    stepOnce: deps.stepOnce,
    isPlus: deps.isPlus,
    setPlus: deps.setPlus,
    getPointer: () => deps.pointer,
    getParam: <T extends ControlValue = ControlValue>(id: string) =>
      deps.getHud()?.getValue(id) as T | undefined,
    setParam(id: string, value: ControlValue) {
      deps.getHud()?.setValue(id, value);
      deps.markDirty();
    },
    setReadout: (id, value, tone) => deps.getHud()?.setReadout(id, value, tone),
    setStatus: (text, tone) => deps.getHud()?.setStatus(text, tone),
    setActivePreset: (controlId, presetId) => deps.getHud()?.setActivePreset(controlId, presetId),
    getSlot: (controlId) => deps.getHud()?.getSlot(controlId) ?? null,
    trackMediaStream(stream: MediaStream): MediaStream {
      if (deps.isDisposed()) {
        stream.getTracks().forEach((t) => t.stop());
        return stream;
      }
      deps.mediaStreams.add(stream);
      return stream;
    },
    setTimeout: deps.trackedTimeout,
    setInterval: deps.trackedInterval,
    clearTimeout(id: number) {
      deps.timeouts.delete(id);
      window.clearTimeout(id);
    },
    clearInterval(id: number) {
      deps.intervals.delete(id);
      window.clearInterval(id);
    },
    addListener: (target, type, listener, opts) =>
      deps.addTrackedListener(target, type, listener as EventListener, opts),
    addElementListener: deps.addTrackedListener,
    onCleanup(fn: () => void) {
      if (deps.isDisposed()) {
        fn();
        return () => {};
      }
      deps.cleanups.push(fn);
      return () => {
        const idx = deps.cleanups.indexOf(fn);
        if (idx >= 0) deps.cleanups.splice(idx, 1);
      };
    },
  };
}

export function createHudCallbacks(deps: {
  slug: string;
  audio: AudioKit;
  host: SandboxHostApi;
  getInstance: () => SandboxPluginInstance | null;
  getHud: () => HudController | null;
  markDirty: () => void;
}): HudCallbacks {
  return {
    onControl(id, value) {
      deps.markDirty();
      try {
        deps.getInstance()?.onControl?.(id, value);
      } catch (err) {
        warnOnce(`plugin-ctrl-${deps.slug}-${id}`, 'Plugin onControl threw', err);
      }
    },
    onPreset(controlId, presetId) {
      deps.markDirty();
      try {
        deps.getInstance()?.onPreset?.(controlId, presetId);
      } catch (err) {
        warnOnce(`plugin-preset-${deps.slug}-${controlId}`, 'Plugin onPreset threw', err);
      }
    },
    onAction(id) {
      deps.markDirty();
      try {
        deps.getInstance()?.onAction?.(id);
      } catch (err) {
        warnOnce(`plugin-action-${deps.slug}-${id}`, 'Plugin onAction threw', err);
      }
    },
    onTogglePause: () => deps.host.setPaused(!deps.host.isPaused()),
    onStepOnce() {
      if (!deps.host.isPaused()) deps.host.setPaused(true);
      deps.host.stepOnce();
    },
    onReset() {
      deps.markDirty();
      try {
        deps.getInstance()?.onReset?.();
      } catch (err) {
        warnOnce(`plugin-reset-${deps.slug}`, 'Plugin onReset threw', err);
      }
    },
    onToggleAudio() {
      if (!deps.audio.isUnlocked) {
        deps.audio.setMuted(false);
        void deps.audio.unlock().then((unlockedCtx) => {
          deps.getHud()?.setAudioState(Boolean(unlockedCtx), deps.audio.isMuted);
        });
      } else {
        deps.getHud()?.setAudioState(true, deps.audio.toggleMute());
      }
    },
  };
}
