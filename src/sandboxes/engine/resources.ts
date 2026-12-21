/**
 * Greenroom Sandbox Engine — Tracked Resource & Teardown Registry.
 * Centralizes listener, timer, MediaStream, and auxiliary canvas lifecycle tracking
 * so `mountSandbox` disposal is deterministic and leak-free.
 */

import { clampFinite, warnOnce } from './diagnostics.ts';
import type { TrackedListenerFn } from './input.ts';

export interface ResourceTracker {
  readonly timeouts: Set<number>;
  readonly intervals: Set<number>;
  readonly mediaStreams: Set<MediaStream>;
  readonly auxCanvases: Set<HTMLCanvasElement>;
  readonly cleanups: Array<() => void>;
  addTrackedListener: TrackedListenerFn;
  trackedTimeout: (fn: () => void, ms: number) => number;
  trackedInterval: (fn: () => void, ms: number) => number;
  disposeAll: () => void;
}

export function createResourceTracker(slug: string, isDisposed: () => boolean): ResourceTracker {
  const timeouts = new Set<number>();
  const intervals = new Set<number>();
  const mediaStreams = new Set<MediaStream>();
  const auxCanvases = new Set<HTMLCanvasElement>();
  const cleanups: Array<() => void> = [];

  const addTrackedListener: TrackedListenerFn = (target, type, listener, opts) => {
    if (isDisposed()) return () => {};
    target.addEventListener(type, listener, opts);
    let removed = false;
    const remove = () => {
      if (removed) return;
      removed = true;
      target.removeEventListener(type, listener, opts);
    };
    cleanups.push(remove);
    return remove;
  };

  const trackedTimeout = (fn: () => void, ms: number): number => {
    if (isDisposed()) return 0;
    const id = window.setTimeout(() => {
      timeouts.delete(id);
      if (!isDisposed()) fn();
    }, clampFinite(ms, 0, 86_400_000, 0));
    timeouts.add(id);
    return id;
  };

  const trackedInterval = (fn: () => void, ms: number): number => {
    if (isDisposed()) return 0;
    const id = window.setInterval(() => {
      if (!isDisposed()) fn();
    }, clampFinite(ms, 4, 86_400_000, 1000));
    intervals.add(id);
    return id;
  };

  const disposeAll = () => {
    for (const id of timeouts) window.clearTimeout(id);
    timeouts.clear();
    for (const id of intervals) window.clearInterval(id);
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

    for (const aux of auxCanvases) {
      aux.width = 0;
      aux.height = 0;
    }
    auxCanvases.clear();

    for (const fn of cleanups) {
      try {
        fn();
      } catch (err) {
        warnOnce(`runtime-cleanup-${slug}`, 'Runtime cleanup threw during dispose', err);
      }
    }
    cleanups.length = 0;
  };

  return {
    timeouts,
    intervals,
    mediaStreams,
    auxCanvases,
    cleanups,
    addTrackedListener,
    trackedTimeout,
    trackedInterval,
    disposeAll,
  };
}
