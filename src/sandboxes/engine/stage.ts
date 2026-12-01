/**
 * Greenroom Sandbox Engine — Stage DOM Layout & Graphics Context Acquisition.
 */

import { clampFinite, warnOnce } from './diagnostics.ts';
import type { CanvasSize, PointerInput, SandboxPlugin } from './types.ts';

export interface StageDomRefs {
  container: HTMLElement;
  canvasWrapper: HTMLElement | null;
  canvas: HTMLCanvasElement | null;
  hudRoot: HTMLElement | null;
  stageSlot: HTMLElement;
}

export interface GraphicsContextState {
  ctx2d: CanvasRenderingContext2D | null;
  gl: WebGL2RenderingContext | WebGLRenderingContext | null;
  glVersion: 0 | 1 | 2;
}

const CURSOR_CLASSES: Record<NonNullable<SandboxPlugin['cursor']>, string> = {
  grab: 'cursor-grab active:cursor-grabbing',
  pointer: 'cursor-pointer',
  default: 'cursor-default',
  crosshair: 'cursor-crosshair',
};

export function resolveAndConfigureStage(stageRoot: HTMLElement, plugin: SandboxPlugin): StageDomRefs {
  const container =
    (stageRoot.querySelector<HTMLElement>('[data-sandbox-container]') ?? stageRoot) as HTMLElement;
  const canvasWrapper = stageRoot.querySelector<HTMLElement>('.sandbox-canvas-wrapper');
  const canvas = stageRoot.querySelector<HTMLCanvasElement>('canvas[data-greenroom-canvas]');
  const hudRoot = stageRoot.querySelector<HTMLElement>('[data-greenroom-hud]');
  let stageSlot = stageRoot.querySelector<HTMLElement>('[data-greenroom-stage-slot]');

  if (!stageSlot) {
    stageSlot = document.createElement('div');
    stageSlot.dataset.greenroomStageSlot = 'true';
    stageSlot.className = 'hidden';
    (canvasWrapper ?? container).appendChild(stageSlot);
  }

  const slotMode = plugin.stageSlotMode ?? (plugin.backend === 'dom' ? 'full' : 'hidden');
  if (plugin.backend === 'dom') {
    if (canvas) canvas.classList.add('hidden');
    if (canvasWrapper) {
      canvasWrapper.classList.remove('overflow-hidden');
      if (stageSlot.parentElement !== canvasWrapper) canvasWrapper.appendChild(stageSlot);
    }
    stageSlot.className = 'w-full h-full overflow-y-auto p-4 sm:p-6';
    return { container, canvasWrapper, canvas, hudRoot, stageSlot };
  }

  if (canvas) {
    canvas.classList.remove('hidden');
    const cursorClass = CURSOR_CLASSES[plugin.cursor ?? 'crosshair'];
    canvas.className = `w-full h-full block touch-none ${cursorClass}`;
  }

  if (slotMode === 'overlay') {
    if (canvasWrapper && stageSlot.parentElement !== canvasWrapper) {
      canvasWrapper.appendChild(stageSlot);
    }
    stageSlot.className = 'absolute inset-0 pointer-events-none z-10';
  } else if (slotMode === 'bottom') {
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

  return { container, canvasWrapper, canvas, hudRoot, stageSlot };
}

export function acquireGraphicsContext(
  canvas: HTMLCanvasElement | null,
  plugin: SandboxPlugin
): GraphicsContextState {
  if (!canvas || plugin.backend === 'dom') {
    return { ctx2d: null, gl: null, glVersion: 0 };
  }

  if (plugin.backend === 'canvas2d') {
    const ctx2d = canvas.getContext('2d', plugin.context2dOptions);
    if (!ctx2d) {
      warnOnce(`ctx2d-init-${plugin.slug}`, 'Failed to acquire 2D canvas context');
    }
    return { ctx2d, gl: null, glVersion: 0 };
  }

  let gl: WebGL2RenderingContext | WebGLRenderingContext | null = null;
  let glVersion: 0 | 1 | 2 = 0;

  if (plugin.backend === 'webgl2') {
    gl = canvas.getContext('webgl2', plugin.webglOptions);
    if (gl) glVersion = 2;
  }
  if (!gl) {
    gl = canvas.getContext('webgl', plugin.webglOptions);
    if (gl) {
      glVersion = 1;
    } else {
      warnOnce(`webgl-init-${plugin.slug}`, 'WebGL2 and WebGL1 unavailable; plugin may request 2D fallback');
    }
  }
  return { ctx2d: null, gl, glVersion };
}

export function createInitialPointer(): PointerInput {
  return {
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
}

export function measureStageCanvasSize(
  targetEl: HTMLElement,
  prev: CanvasSize,
  maxDpr: number
): CanvasSize | null {
  const rect = targetEl.getBoundingClientRect();
  const width = Math.max(0, Math.floor(rect.width));
  const height = Math.max(0, Math.floor(rect.height));
  const dpr = clampFinite(window.devicePixelRatio || 1, 1, maxDpr, 1);
  const pixelWidth = Math.round(width * dpr);
  const pixelHeight = Math.round(height * dpr);

  if (
    prev.width === width &&
    prev.height === height &&
    prev.dpr === dpr &&
    prev.pixelWidth === pixelWidth &&
    prev.pixelHeight === pixelHeight
  ) {
    return null;
  }
  return { width, height, dpr, pixelWidth, pixelHeight };
}

export function applyCanvasBackingSize(
  canvas: HTMLCanvasElement | null,
  backend: SandboxPlugin['backend'],
  size: CanvasSize,
  ctx2d: CanvasRenderingContext2D | null,
  gl: WebGL2RenderingContext | WebGLRenderingContext | null
): void {
  if (!canvas || backend === 'dom' || size.pixelWidth <= 0 || size.pixelHeight <= 0) return;
  canvas.width = size.pixelWidth;
  canvas.height = size.pixelHeight;
  if (ctx2d) ctx2d.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
  else if (gl) gl.viewport(0, 0, size.pixelWidth, size.pixelHeight);
}
