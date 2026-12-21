import { clampFinite, warnOnce } from '../sandboxes/engine/diagnostics';
import { isWorldId, type WorldId } from '../data/worlds';

const SFX_STORAGE_KEY = 'fusuy_world_sfx';
const COOLDOWN_MS = 120;

let audioCtx: AudioContext | null = null;
let sfxEnabled = false;
let lastTriggerMs = -COOLDOWN_MS;
const activeNodes = new Set<{ osc: OscillatorNode; gain: GainNode }>();

interface ToneRecipe {
  type: OscillatorType;
  startHz: number;
  endHz: number;
  durationSec: number;
  gain: number;
  secondHz?: number;
}

const WORLD_FOLEY: Record<WorldId, ToneRecipe> = {
  'punk-zine': { type: 'sawtooth', startHz: 140, endHz: 68, durationSec: 0.065, gain: 0.06 },
  'y2k-chrome': { type: 'sine', startHz: 880, endHz: 1320, durationSec: 0.095, gain: 0.045, secondHz: 1760 },
  bauhaus: { type: 'triangle', startHz: 523.25, endHz: 523.25, durationSec: 0.08, gain: 0.05 },
  baroque: { type: 'sawtooth', startHz: 440, endHz: 659.25, durationSec: 0.11, gain: 0.035, secondHz: 554.37 },
  'crt-teletext': { type: 'square', startHz: 1000, endHz: 980, durationSec: 0.035, gain: 0.03 },
  risograph: { type: 'triangle', startHz: 290, endHz: 165, durationSec: 0.06, gain: 0.055 },
  'receipt-vault': { type: 'square', startHz: 2200, endHz: 1850, durationSec: 0.025, gain: 0.022 },
  'arcade-vapor': { type: 'square', startHz: 987.77, endHz: 1318.51, durationSec: 0.09, gain: 0.035 },
  'constructivist-pit': { type: 'sawtooth', startHz: 330, endHz: 220, durationSec: 0.09, gain: 0.045, secondHz: 495 },
  'win95-baroque': { type: 'sine', startHz: 587.33, endHz: 880, durationSec: 0.12, gain: 0.045, secondHz: 440 },
};

export function readStoredSfxPreference(): boolean {
  try {
    return localStorage.getItem(SFX_STORAGE_KEY) === '1';
  } catch (err) {
    warnOnce('world-audio-read-pref', 'Could not read world SFX preference from localStorage', err);
    return false;
  }
}

export function isWorldSfxEnabled(): boolean {
  return sfxEnabled;
}

export function syncWorldSfxPreference(): boolean {
  sfxEnabled = readStoredSfxPreference();
  return sfxEnabled;
}

export function setWorldSfxEnabled(next: boolean): boolean {
  sfxEnabled = next;
  try {
    if (next) {
      localStorage.setItem(SFX_STORAGE_KEY, '1');
    } else {
      localStorage.removeItem(SFX_STORAGE_KEY);
    }
  } catch (err) {
    warnOnce('world-audio-write-pref', 'Could not persist world SFX preference', err);
  }
  if (!next) {
    closeWorldAudio();
  }
  return sfxEnabled;
}

function ensureAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx || audioCtx.state === 'closed') {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      audioCtx = new Ctor();
    } catch (err) {
      warnOnce('world-audio-create', 'AudioContext initialization failed', err);
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch((err) => {
      warnOnce('world-audio-resume', 'AudioContext resume failed', err);
    });
  }
  return audioCtx;
}

function scheduleVoice(
  ctx: AudioContext,
  type: OscillatorType,
  startHz: number,
  endHz: number,
  peakGain: number,
  dur: number
): void {
  const t0 = ctx.currentTime;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(peakGain, t0 + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  gain.connect(ctx.destination);

  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(startHz, t0);
  osc.frequency.exponentialRampToValueAtTime(endHz, t0 + dur);
  osc.connect(gain);

  const pair = { osc, gain };
  activeNodes.add(pair);
  osc.onended = () => {
    activeNodes.delete(pair);
    osc.disconnect();
    gain.disconnect();
  };
  osc.start(t0);
  osc.stop(t0 + dur + 0.01);
}

export function playWorldFoley(world: WorldId): void {
  if (!sfxEnabled || !isWorldId(world)) return;
  const nowMs = performance.now();
  if (nowMs - lastTriggerMs < COOLDOWN_MS) return;

  const ctx = ensureAudioContext();
  if (!ctx || ctx.state !== 'running') return;
  lastTriggerMs = nowMs;

  const recipe = WORLD_FOLEY[world];
  const sampleRate = Number.isFinite(ctx.sampleRate) && ctx.sampleRate >= 8000 ? ctx.sampleRate : 44100;
  const nyquistSafe = Math.min(18000, 0.45 * sampleRate);
  const startHz = clampFinite(recipe.startHz, 40, nyquistSafe, 440);
  const endHz = clampFinite(recipe.endHz, 40, nyquistSafe, startHz);
  const dur = clampFinite(recipe.durationSec, 0.02, 0.25, 0.07);
  const peakGain = clampFinite(recipe.gain, 0.005, 0.08, 0.04);

  scheduleVoice(ctx, recipe.type, startHz, endHz, peakGain, dur);
  if (recipe.secondHz) {
    const secondHz = clampFinite(recipe.secondHz, 40, nyquistSafe, startHz);
    scheduleVoice(ctx, 'sine', secondHz, secondHz, peakGain * 0.45, dur);
  }
}

export function closeWorldAudio(): void {
  activeNodes.forEach(({ osc, gain }) => {
    try {
      osc.onended = null;
      osc.stop();
    } catch (err) {
      warnOnce('world-audio-stop-node', 'Transient oscillator already stopped', err);
    }
    osc.disconnect();
    gain.disconnect();
  });
  activeNodes.clear();

  if (!audioCtx) return;
  const target = audioCtx;
  audioCtx = null;
  if (target.state !== 'closed') {
    void target.close().catch((err) => {
      warnOnce('world-audio-close', 'AudioContext close failed', err);
    });
  }
}
