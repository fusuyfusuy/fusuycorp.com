/**
 * Greenroom Sandbox Engine — Unified Pointer, Touch, Wheel & Keyboard Input.
 * - Tracks active pointerId to ignore mismatched multi-touch pointerup events
 * - Resets pointer.down/inside on pointercancel & window blur
 * - Guards keyboard dispatch against text inputs, defaultPrevented, and open Quake terminal overlay
 * - Signals dirtyRender on every input event so paused sandboxes still respond visually
 */

import { clampFinite, warnOnce } from './diagnostics.ts';
import type { KeyInput, PointerInput, SandboxPluginInstance, WheelInput } from './types.ts';

export type TrackedListenerFn = (
  target: EventTarget,
  type: string,
  listener: EventListenerOrEventListenerObject,
  opts?: boolean | AddEventListenerOptions
) => () => void;

export interface InputBindingOptions {
  slug: string;
  container: HTMLElement;
  pointer: PointerInput;
  getInputTarget: () => HTMLElement;
  getInstance: () => SandboxPluginInstance | null;
  isDisposed: () => boolean;
  addTrackedListener: TrackedListenerFn;
  markDirty: () => void;
}

export interface InputController {
  rebindStageInput: () => void;
  clearStageCleanups: () => void;
}

function isTextInputElement(el: EventTarget | null): boolean {
  if (!el || !(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

function isTerminalOverlayOpen(): boolean {
  const term = document.getElementById('quake-terminal-overlay');
  return Boolean(term && !term.classList.contains('-translate-y-full'));
}

function toKeyInput(e: KeyboardEvent): KeyInput {
  return {
    key: e.key,
    code: e.code,
    repeat: e.repeat,
    shiftKey: e.shiftKey,
    altKey: e.altKey,
    ctrlKey: e.ctrlKey,
    metaKey: e.metaKey,
    preventDefault: () => e.preventDefault(),
  };
}

export function createInputController(opts: InputBindingOptions): InputController {
  const {
    slug,
    container,
    pointer,
    getInputTarget,
    getInstance,
    isDisposed,
    addTrackedListener,
    markDirty,
  } = opts;

  let activePointerId = -1;
  let stageInputCleanups: Array<() => void> = [];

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

  const rebindStageInput = () => {
    for (const fn of stageInputCleanups) fn();
    stageInputCleanups = [];
    if (isDisposed()) return;

    const target = getInputTarget();
    const instance = getInstance();

    stageInputCleanups.push(
      addTrackedListener(target, 'pointerdown', (ev) => {
        const e = ev as PointerEvent;
        updatePointerCoords(e);
        activePointerId = e.pointerId;
        pointer.dx = 0;
        pointer.dy = 0;
        pointer.down = true;
        pointer.inside = true;
        markDirty();
        if (typeof target.setPointerCapture === 'function') {
          try {
            target.setPointerCapture(e.pointerId);
          } catch (err) {
            warnOnce(`ptr-capture-${slug}`, 'setPointerCapture failed', err);
          }
        }
        try {
          getInstance()?.onPointerDown?.({ ...pointer });
        } catch (err) {
          warnOnce(`plugin-pdown-${slug}`, 'Plugin onPointerDown threw', err);
        }
      }),
      addTrackedListener(target, 'pointermove', (ev) => {
        const e = ev as PointerEvent;
        updatePointerCoords(e);
        pointer.inside = true;
        markDirty();
        try {
          getInstance()?.onPointerMove?.({ ...pointer });
        } catch (err) {
          warnOnce(`plugin-pmove-${slug}`, 'Plugin onPointerMove threw', err);
        }
      }),
      addTrackedListener(target, 'pointerleave', (ev) => {
        const e = ev as PointerEvent;
        updatePointerCoords(e);
        pointer.inside = false;
        markDirty();
        try {
          getInstance()?.onPointerLeave?.({ ...pointer });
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
            markDirty();
            try {
              getInstance()?.onWheel?.(wheelData);
            } catch (err) {
              warnOnce(`plugin-wheel-${slug}`, 'Plugin onWheel threw', err);
            }
          },
          { passive: false }
        )
      );
    }
  };

  const handlePointerUp = (ev: Event) => {
    const e = ev as PointerEvent;
    if (!pointer.down) return;
    if (activePointerId !== -1 && e.pointerId !== activePointerId) return;
    updatePointerCoords(e);
    pointer.down = false;
    activePointerId = -1;
    markDirty();
    try {
      getInstance()?.onPointerUp?.({ ...pointer });
    } catch (err) {
      warnOnce(`plugin-pup-${slug}`, 'Plugin onPointerUp threw', err);
    }
  };

  const handleWindowBlur = () => {
    if (!pointer.down && !pointer.inside) return;
    const wasDown = pointer.down;
    pointer.down = false;
    pointer.inside = false;
    activePointerId = -1;
    markDirty();
    if (wasDown) {
      try {
        getInstance()?.onPointerUp?.({ ...pointer });
      } catch (err) {
        warnOnce(`plugin-blur-pup-${slug}`, 'Plugin onPointerUp threw on blur', err);
      }
    }
  };

  addTrackedListener(window, 'pointerup', handlePointerUp);
  addTrackedListener(window, 'pointercancel', handlePointerUp);
  addTrackedListener(window, 'blur', handleWindowBlur);

  addTrackedListener(window, 'keydown', (ev) => {
    const e = ev as KeyboardEvent;
    if (isDisposed() || !container.isConnected) return;
    if (e.defaultPrevented || isTextInputElement(e.target) || isTerminalOverlayOpen()) return;
    const onKeyDown = getInstance()?.onKeyDown;
    if (!onKeyDown) return;
    markDirty();
    try {
      onKeyDown(toKeyInput(e));
    } catch (err) {
      warnOnce(`plugin-keydown-${slug}`, 'Plugin onKeyDown threw', err);
    }
  });

  addTrackedListener(window, 'keyup', (ev) => {
    const e = ev as KeyboardEvent;
    if (isDisposed() || !container.isConnected) return;
    if (e.defaultPrevented || isTextInputElement(e.target) || isTerminalOverlayOpen()) return;
    const onKeyUp = getInstance()?.onKeyUp;
    if (!onKeyUp) return;
    markDirty();
    try {
      onKeyUp(toKeyInput(e));
    } catch (err) {
      warnOnce(`plugin-keyup-${slug}`, 'Plugin onKeyUp threw', err);
    }
  });

  rebindStageInput();

  return {
    rebindStageInput,
    clearStageCleanups() {
      stageInputCleanups.length = 0;
    },
  };
}
