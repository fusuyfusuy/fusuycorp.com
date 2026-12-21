/**
 * Greenroom Sandbox Engine — Core Contracts & Types.
 * Pure TypeScript interfaces — zero DOM imports required for headless plugin testing.
 */

import type { Locale } from '../../i18n/locale.ts';

export type { Locale };

export interface LocalizedText {
  tr: string;
  en: string;
}

export type ToyCategory = 'physics' | 'automata' | 'audio' | 'chaos' | 'esoteric';

export type SandboxBackend = 'canvas2d' | 'webgl2' | 'webgl' | 'dom';

export interface SandboxSensoryProfile {
  audio: 'none' | 'interactive' | 'ambient' | 'synth';
  motion: 'gentle' | 'moderate' | 'rapid' | 'flashing';
  cognitiveLoad: 'low' | 'medium' | 'high';
  calmSafe: boolean;
}

export interface PlusModeFeatureSpec {
  title: string;
  desc: string;
}

export interface PlusModeSpec {
  hasPlus: boolean;
  hasNoPlusNotice?: boolean;
  unlockThreshold?: number;
  badge?: LocalizedText;
  noPlusMessage?: LocalizedText;
  title?: LocalizedText;
  description?: LocalizedText;
  features?: {
    tr: PlusModeFeatureSpec[];
    en: PlusModeFeatureSpec[];
  };
}

export interface SandboxStatSpec {
  label: string;
  value: string;
}

export interface SandboxLocalizedMeta {
  title: string;
  subtitle: string;
  pageTitle: string;
  h1: string;
  lead: string;
  description: string;
  badge: string;
  tags: readonly string[];
  stats: readonly SandboxStatSpec[];
}

export interface SandboxCapabilities {
  audio?: boolean;
  webcam?: boolean;
  customPanel?: boolean;
  keyboard?: boolean;
  fullscreen?: boolean;
}

export interface SandboxManifest {
  slug: string;
  breadcrumbCode: string;
  category: ToyCategory;
  backend: SandboxBackend;
  accentColor: string;
  year: string;
  featured?: boolean;
  sensory: SandboxSensoryProfile;
  capabilities: SandboxCapabilities;
  plusMode?: PlusModeSpec;
  tr: SandboxLocalizedMeta;
  en: SandboxLocalizedMeta;
}

/* -------------------------------------------------------------------------- */
/* Declarative Brutalist HUD Control Specifications                           */
/* -------------------------------------------------------------------------- */

export interface ControlBase {
  id: string;
  label?: LocalizedText;
  /** Only rendered when Plus Mode is active. */
  plusOnly?: boolean;
  /** Optional hint or tooltip. */
  hint?: LocalizedText;
}

export interface SliderControlSpec extends ControlBase {
  kind: 'slider';
  label: LocalizedText;
  min: number;
  max: number;
  step: number;
  value: number;
  unit?: string;
  precision?: number;
  /** Custom value formatter for readout next to slider label. */
  format?: (value: number) => string;
}

export interface ToggleControlSpec extends ControlBase {
  kind: 'toggle';
  label: LocalizedText;
  value: boolean;
  onLabel?: LocalizedText;
  offLabel?: LocalizedText;
}

export interface SelectOptionSpec {
  value: string;
  label: LocalizedText;
  plusOnly?: boolean;
}

export interface SelectControlSpec extends ControlBase {
  kind: 'select';
  label: LocalizedText;
  value: string;
  options: readonly SelectOptionSpec[];
}

export interface PresetOptionSpec {
  id: string;
  label: LocalizedText;
  accent?: string;
  plusOnly?: boolean;
}

export interface PresetControlSpec extends ControlBase {
  kind: 'preset';
  label?: LocalizedText;
  activeId?: string;
  columns?: 2 | 3 | 4;
  options: readonly PresetOptionSpec[];
}

export interface ButtonControlSpec extends ControlBase {
  kind: 'button';
  label: LocalizedText;
  variant?: 'default' | 'primary' | 'danger' | 'accent';
}

export interface TextControlSpec extends ControlBase {
  kind: 'text';
  label: LocalizedText;
  value: string;
  placeholder?: LocalizedText;
  multiline?: boolean;
  rows?: number;
  monospace?: boolean;
}

export interface ReadoutItemSpec {
  id: string;
  label: LocalizedText;
  value: string;
  tone?: 'default' | 'cyan' | 'yellow' | 'pink' | 'lime';
}

export interface ReadoutControlSpec extends ControlBase {
  kind: 'readout';
  items: readonly ReadoutItemSpec[];
  columns?: 2 | 3;
}

export interface CustomSlotControlSpec extends ControlBase {
  kind: 'custom-slot';
  minHeightPx?: number;
}

export type ControlSpec =
  | SliderControlSpec
  | ToggleControlSpec
  | SelectControlSpec
  | PresetControlSpec
  | ButtonControlSpec
  | TextControlSpec
  | ReadoutControlSpec
  | CustomSlotControlSpec;

export type ControlValue = number | boolean | string;

/* -------------------------------------------------------------------------- */
/* Input, Canvas & Audio Contracts                                            */
/* -------------------------------------------------------------------------- */

export interface CanvasSize {
  /** Logical CSS width in pixels. */
  width: number;
  /** Logical CSS height in pixels. */
  height: number;
  /** Effective devicePixelRatio (clamped to maxDpr). */
  dpr: number;
  /** Backing store width = Math.round(width * dpr). */
  pixelWidth: number;
  /** Backing store height = Math.round(height * dpr). */
  pixelHeight: number;
}

export interface PointerInput {
  /** Logical CSS coordinates relative to the stage canvas. */
  x: number;
  y: number;
  /** Normalized [0..1] coordinates relative to the stage canvas. */
  u: number;
  v: number;
  /** Delta in logical CSS pixels since previous move. */
  dx: number;
  dy: number;
  /** True while primary/any pointer is pressed down. */
  down: boolean;
  /** Pointer button index (0 primary, 1 middle, 2 secondary). */
  button: number;
  /** Pointer ID for multi-touch tracking. */
  pointerId: number;
  pointerType: string;
  /** True when pointer is currently inside the stage canvas. */
  inside: boolean;
  shiftKey: boolean;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
}

export interface WheelInput {
  x: number;
  y: number;
  u: number;
  v: number;
  deltaX: number;
  deltaY: number;
  ctrlKey: boolean;
  shiftKey: boolean;
}

export interface KeyInput {
  key: string;
  code: string;
  repeat: boolean;
  shiftKey: boolean;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  preventDefault: () => void;
}

export interface AudioKit {
  /** Underlying AudioContext once unlocked, or null if not yet initialized/closed. */
  readonly ctx: AudioContext | null;
  /** Master gain node feeding the soft limiter -> destination. */
  readonly masterGain: GainNode | null;
  /** Master dynamics compressor limiter node. */
  readonly limiter: DynamicsCompressorNode | null;
  /** Shared FFT / waveform analyser tap on the master bus. */
  readonly analyser: AnalyserNode | null;
  /** Current AudioContext sampleRate (defaults to 44100 before unlock). */
  readonly sampleRate: number;
  /** Safe Nyquist ceiling: 0.45 * sampleRate. */
  readonly nyquistLimit: number;
  readonly isUnlocked: boolean;
  readonly isMuted: boolean;
  readonly isDisposed: boolean;

  /** Lazy user-gesture unlock; creates/resumes AudioContext and master chain. */
  unlock: () => Promise<AudioContext | null>;
  /** Clamp any frequency strictly into [minHz, 0.45 * sampleRate]. */
  clampFreq: (hz: number, minHz?: number) => number;
  /** Clamp filter Q into safe non-explosive range. */
  clampQ: (q: number, maxQ?: number) => number;
  /** Set master output volume [0..1] smoothly. */
  setMasterVolume: (volume: number, rampSec?: number) => void;
  /** Mute or unmute the master bus smoothly. */
  setMuted: (muted: boolean) => void;
  /** Toggle mute and return new muted state. */
  toggleMute: () => boolean;
  /** Register an AudioNode for automatic disconnect/stop on teardown. */
  trackNode: <T extends AudioNode>(node: T) => T;
  /** Remove a finished one-shot AudioNode from the teardown registry. */
  untrackNode: (node: AudioNode) => void;
  /** Register a custom voice/cleanup callback executed on teardown. */
  trackCleanup: (fn: () => void) => () => void;
  /** Create a Nyquist-clamped OscillatorNode already tracked for teardown. */
  createOscillator: (type: OscillatorType, freqHz: number) => OscillatorNode | null;
  /** Create a Nyquist-clamped BiquadFilterNode already tracked for teardown. */
  createFilter: (type: BiquadFilterType, freqHz: number, q?: number) => BiquadFilterNode | null;
  /** Smoothly ramp an AudioParam without zipper noise or NaN faults. */
  rampParam: (param: AudioParam, value: number, timeConstantSec?: number) => void;
  /** Fill a Float32Array with time-domain waveform samples ([-1, 1]). */
  getWaveform: (target: Float32Array<ArrayBuffer>) => boolean;
  /** Fill a Uint8Array with FFT frequency magnitudes ([0, 255]). */
  getSpectrum: (target: Uint8Array<ArrayBuffer>) => boolean;
  /** Disconnect all tracked nodes, run cleanups, and close the AudioContext. */
  dispose: () => void;
}

/* -------------------------------------------------------------------------- */
/* Sandbox Host API & Plugin Contract                                         */
/* -------------------------------------------------------------------------- */

export interface AuxCanvasHandle {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  resize: (width: number, height: number) => void;
}

export interface SandboxHostApi {
  readonly slug: string;
  readonly locale: Locale;
  readonly container: HTMLElement;
  readonly canvas: HTMLCanvasElement | null;
  readonly ctx2d: CanvasRenderingContext2D | null;
  readonly gl: WebGL2RenderingContext | WebGLRenderingContext | null;
  /** 2 for WebGL2, 1 for WebGL1 fallback, 0 when WebGL is unused or unavailable. */
  readonly glVersion: 0 | 1 | 2;
  /** Optional stage-level custom DOM container (for DOM-only labs or hybrid editors). */
  readonly stageSlot: HTMLElement;
  readonly audio: AudioKit;

  /** Acquire a 2D fallback context when WebGL2/WebGL1 failed to initialize. */
  requestFallback2d: () => CanvasRenderingContext2D | null;
  /** Create a managed offscreen Canvas2D buffer (auto-cleared on teardown). */
  createAuxCanvas: (width: number, height: number) => AuxCanvasHandle | null;

  /** Current logical & physical canvas dimensions. */
  getSize: () => CanvasSize;
  /** Live smoothed frames-per-second telemetry. */
  getFps: () => number;
  /** Pause state of the simulation loop. */
  isPaused: () => boolean;
  setPaused: (paused: boolean) => void;
  /** Request a single deterministic simulation step while paused. */
  stepOnce: () => void;
  /** Plus Mode state (synced with SandboxStage action bar & sessionStorage). */
  isPlus: () => boolean;
  setPlus: (active: boolean) => void;
  /** Current pointer snapshot. */
  getPointer: () => Readonly<PointerInput>;

  /** Read a HUD control's current value. */
  getParam: <T extends ControlValue = ControlValue>(id: string) => T | undefined;
  /** Programmatically update a HUD control value (without re-firing onControl). */
  setParam: (id: string, value: ControlValue) => void;
  /** Update a readout item text and optional accent tone. */
  setReadout: (id: string, value: string, tone?: ReadoutItemSpec['tone']) => void;
  /** Update the HUD header compact status pill (e.g. "RUNNING", "ACTIVE", "HALTED"). */
  setStatus: (text: string, tone?: 'cyan' | 'yellow' | 'pink' | 'lime') => void;
  /** Mark a preset option as active in a preset control group. */
  setActivePreset: (controlId: string, presetId: string) => void;
  /** Retrieve the DOM container for a `'custom-slot'` control declared in `controls`. */
  getSlot: (controlId: string) => HTMLElement | null;

  /** Register a MediaStream (e.g., webcam) so every track stops on teardown. */
  trackMediaStream: (stream: MediaStream) => MediaStream;
  /** Tracked timeout cleared automatically on teardown. */
  setTimeout: (fn: () => void, ms: number) => number;
  /** Tracked interval cleared automatically on teardown. */
  setInterval: (fn: () => void, ms: number) => number;
  clearTimeout: (id: number) => void;
  clearInterval: (id: number) => void;
  /** Tracked event listener removed automatically on teardown. */
  addListener: <K extends keyof WindowEventMap>(
    target: Window,
    type: K,
    listener: (ev: WindowEventMap[K]) => void,
    options?: boolean | AddEventListenerOptions
  ) => () => void;
  addElementListener: (
    target: EventTarget,
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions
  ) => () => void;
  /** Register an arbitrary cleanup hook executed on teardown. */
  onCleanup: (fn: () => void) => () => void;
}

export interface SandboxPluginInstance {
  /** Advance simulation by clamped delta time in seconds (`dt`) and total elapsed time (`elapsed`). */
  update?: (dt: number, elapsed: number) => void;
  /** Render current state to canvas / WebGL / DOM. */
  render?: (elapsed: number) => void;
  /** Called on initial mount and whenever stage dimensions change. */
  resize?: (size: CanvasSize) => void;
  /** Called when a user interacts with any declarative HUD control. */
  onControl?: (id: string, value: ControlValue) => void;
  /** Called when a user triggers a preset button in a preset group. */
  onPreset?: (controlId: string, presetId: string) => void;
  /** Called when a user clicks a button control. */
  onAction?: (id: string) => void;
  /** Called when HUD transport Reset is clicked. */
  onReset?: () => void;
  /** Called when Plus Mode toggles on or off. */
  onPlusChange?: (active: boolean) => void;
  /** Pointer lifecycle callbacks. */
  onPointerDown?: (pointer: PointerInput) => void;
  onPointerMove?: (pointer: PointerInput) => void;
  onPointerUp?: (pointer: PointerInput) => void;
  onPointerLeave?: (pointer: PointerInput) => void;
  onWheel?: (wheel: WheelInput) => void;
  /** Keyboard callbacks (only fired when no text input/textarea/select is focused). */
  onKeyDown?: (key: KeyInput) => void;
  onKeyUp?: (key: KeyInput) => void;
  /** Explicit teardown hook for lab-specific resources. */
  dispose?: () => void;
}

export interface SandboxPlugin {
  readonly slug: string;
  readonly backend: SandboxBackend;
  /** HUD header title (localized). */
  readonly hudTitle: LocalizedText;
  /** Optional concise tip displayed at the bottom of the HUD body. */
  readonly tip?: LocalizedText;
  /** Optional HUD accent swatch color (hex). */
  readonly accentColor?: string;
  /** Declarative controls rendered automatically by the Greenroom HUD. */
  readonly controls: readonly ControlSpec[];
  /** Canvas2D context creation attributes (e.g. `{ alpha: false }`). */
  readonly context2dOptions?: CanvasRenderingContext2DSettings;
  /** WebGL context creation attributes. */
  readonly webglOptions?: WebGLContextAttributes;
  /** Maximum devicePixelRatio cap (defaults to 2). */
  readonly maxDpr?: number;
  /** Maximum clamped dt per frame in seconds (defaults to 0.05). */
  readonly maxDt?: number;
  /** Optional fixed simulation step rate in Hz (e.g. 60). */
  readonly fixedStepHz?: number;
  /** Show built-in Play/Pause/Step/Reset transport controls in HUD (defaults to true for canvas/webgl). */
  readonly showTransport?: boolean;
  /** Show built-in Audio mute/unlock toggle in HUD header (defaults to true if manifest has audio). */
  readonly showAudioToggle?: boolean;
  /** Stage custom DOM slot placement: 'hidden' (default), 'overlay', 'bottom', or 'full' (DOM-only). */
  readonly stageSlotMode?: 'hidden' | 'overlay' | 'bottom' | 'full';
  /** Preferred canvas cursor class (e.g. 'crosshair', 'grab', 'pointer', 'default'). */
  readonly cursor?: 'crosshair' | 'grab' | 'pointer' | 'default';
  /** Factory that initializes the plugin against the mounted host. */
  create: (host: SandboxHostApi) => SandboxPluginInstance;
}

export interface SandboxPluginModule {
  default: SandboxPlugin;
}

export interface MountSandboxOptions {
  locale: Locale;
  manifest?: SandboxManifest;
  defaultCollapsedMobile?: boolean;
}

export interface MountedSandboxHandle {
  readonly slug: string;
  readonly host: SandboxHostApi;
  readonly isDisposed: () => boolean;
  dispose: () => void;
}
