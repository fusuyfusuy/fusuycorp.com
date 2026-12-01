/**
 * Greenroom Sandbox Engine — Shared WebAudio DSP Kit.
 * - Lazy user-gesture unlock (never auto-creates AudioContext before gesture)
 * - Master bus: masterGain -> DynamicsCompressorNode limiter -> AnalyserNode -> destination
 * - Strict Nyquist clamping: <= 0.45 * sampleRate on every frequency helper
 * - Per-voice/per-node cleanup registry with guaranteed stop/disconnect/close on teardown
 * - Zero silent catches: all errors flow through warnOnce()
 */

import { clampFinite, warnOnce } from './diagnostics.ts';
import type { AudioKit } from './types.ts';

const DEFAULT_SAMPLE_RATE = 44100;
const NYQUIST_RATIO = 0.45;
const MIN_SAFE_HZ = 1;
const MAX_SAFE_Q = 24;

type AudioContextCtor = typeof AudioContext;

function getAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: AudioContextCtor;
    webkitAudioContext?: AudioContextCtor;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

export function clampNyquistFrequency(hz: number, sampleRate = DEFAULT_SAMPLE_RATE, minHz = MIN_SAFE_HZ): number {
  const sr = clampFinite(sampleRate, 8000, 384000, DEFAULT_SAMPLE_RATE);
  const maxHz = sr * NYQUIST_RATIO;
  const lo = clampFinite(minHz, 0.1, maxHz, MIN_SAFE_HZ);
  return clampFinite(hz, lo, maxHz, Math.min(440, maxHz));
}

export function clampFilterQ(q: number, maxQ = MAX_SAFE_Q): number {
  const hi = clampFinite(maxQ, 0.1, 40, MAX_SAFE_Q);
  return clampFinite(q, 0.0001, hi, 1);
}

export function createAudioKit(slug: string, initialVolume = 0.7): AudioKit {
  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let limiter: DynamicsCompressorNode | null = null;
  let analyser: AnalyserNode | null = null;

  let masterVolume = clampFinite(initialVolume, 0, 1, 0.7);
  let muted = false;
  let disposed = false;

  const trackedNodes = new Set<AudioNode>();
  const cleanups = new Set<() => void>();

  function getSampleRate(): number {
    return ctx && Number.isFinite(ctx.sampleRate) && ctx.sampleRate > 0
      ? ctx.sampleRate
      : DEFAULT_SAMPLE_RATE;
  }

  function applyMasterGain(rampSec = 0.015): void {
    if (!ctx || !masterGain || disposed) return;
    const target = muted ? 0 : masterVolume;
    const now = ctx.currentTime;
    const tau = clampFinite(rampSec, 0.001, 2, 0.015);
    try {
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setTargetAtTime(target, now, tau);
    } catch (err) {
      warnOnce(`audio-gain-${slug}`, 'Failed to ramp masterGain', err);
      masterGain.gain.value = target;
    }
  }

  function ensureGraph(): AudioContext | null {
    if (disposed) return null;
    if (ctx && ctx.state === 'closed') {
      ctx = null;
      masterGain = null;
      limiter = null;
      analyser = null;
    }
    if (ctx) return ctx;

    const Ctor = getAudioContextCtor();
    if (!Ctor) {
      warnOnce(`audio-unsupported-${slug}`, 'WebAudio API is unavailable in this environment');
      return null;
    }

    let createdCtx: AudioContext | null = null;
    try {
      createdCtx = new Ctor();
      ctx = createdCtx;
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : masterVolume;

      limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -6;
      limiter.knee.value = 12;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.15;

      analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.8;

      masterGain.connect(limiter);
      limiter.connect(analyser);
      analyser.connect(ctx.destination);
      return ctx;
    } catch (err) {
      warnOnce(`audio-init-${slug}`, 'Failed to construct AudioContext graph', err);
      const closingCtx = createdCtx ?? ctx;
      ctx = null;
      masterGain = null;
      limiter = null;
      analyser = null;
      if (closingCtx && closingCtx.state !== 'closed') {
        closingCtx.close().catch((closeErr) => {
          warnOnce(`audio-init-close-${slug}`, 'Partial AudioContext.close() rejected', closeErr);
        });
      }
      return null;
    }
  }

  const kit: AudioKit = {
    get ctx() {
      return ctx;
    },
    get masterGain() {
      return masterGain;
    },
    get limiter() {
      return limiter;
    },
    get analyser() {
      return analyser;
    },
    get sampleRate() {
      return getSampleRate();
    },
    get nyquistLimit() {
      return getSampleRate() * NYQUIST_RATIO;
    },
    get isUnlocked() {
      return Boolean(ctx && ctx.state === 'running' && !disposed);
    },
    get isMuted() {
      return muted;
    },
    get isDisposed() {
      return disposed;
    },

    async unlock(): Promise<AudioContext | null> {
      if (disposed) return null;
      const audioCtx = ensureGraph();
      if (!audioCtx) return null;

      const state = audioCtx.state as AudioContextState | 'interrupted';
      if (state === 'suspended' || state === 'interrupted') {
        try {
          await audioCtx.resume();
        } catch (err) {
          warnOnce(`audio-resume-${slug}`, 'AudioContext.resume() rejected (likely before user gesture)', err);
          return null;
        }
      }
      if (disposed) {
        kit.dispose();
        return null;
      }
      applyMasterGain(0.01);
      return audioCtx;
    },

    clampFreq(hz: number, minHz = MIN_SAFE_HZ): number {
      return clampNyquistFrequency(hz, getSampleRate(), minHz);
    },

    clampQ(q: number, maxQ = MAX_SAFE_Q): number {
      return clampFilterQ(q, maxQ);
    },

    setMasterVolume(volume: number, rampSec = 0.02): void {
      masterVolume = clampFinite(volume, 0, 1, masterVolume);
      applyMasterGain(rampSec);
    },

    setMuted(nextMuted: boolean): void {
      muted = Boolean(nextMuted);
      applyMasterGain(0.015);
    },

    toggleMute(): boolean {
      muted = !muted;
      applyMasterGain(0.015);
      return muted;
    },

    trackNode<T extends AudioNode>(node: T): T {
      if (disposed) {
        try {
          node.disconnect();
        } catch (err) {
          warnOnce(`audio-disconnect-disposed-${slug}`, 'Disconnect on already-disposed AudioKit', err);
        }
        return node;
      }
      trackedNodes.add(node);
      return node;
    },

    untrackNode(node: AudioNode): void {
      trackedNodes.delete(node);
    },

    trackCleanup(fn: () => void): () => void {
      if (disposed) {
        try {
          fn();
        } catch (err) {
          warnOnce(`audio-cleanup-disposed-${slug}`, 'Cleanup callback threw on disposed AudioKit', err);
        }
        return () => {};
      }
      cleanups.add(fn);
      return () => {
        cleanups.delete(fn);
      };
    },

    createOscillator(type: OscillatorType, freqHz: number): OscillatorNode | null {
      if (!ctx || disposed) return null;
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = kit.clampFreq(freqHz);
      return kit.trackNode(osc);
    },

    createFilter(type: BiquadFilterType, freqHz: number, q = 1): BiquadFilterNode | null {
      if (!ctx || disposed) return null;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = kit.clampFreq(freqHz);
      filter.Q.value = kit.clampQ(q);
      return kit.trackNode(filter);
    },

    rampParam(param: AudioParam, value: number, timeConstantSec = 0.015): void {
      if (!ctx || disposed) return;
      if (!Number.isFinite(value)) {
        warnOnce(`audio-nan-param-${slug}`, 'Ignored non-finite AudioParam value');
        return;
      }
      const clamped = Math.max(param.minValue, Math.min(param.maxValue, value));
      const tau = clampFinite(timeConstantSec, 0.001, 5, 0.015);
      try {
        param.setTargetAtTime(clamped, ctx.currentTime, tau);
      } catch (err) {
        warnOnce(`audio-ramp-${slug}`, 'AudioParam.setTargetAtTime failed; applying direct value', err);
        param.value = clamped;
      }
    },

    getWaveform(target: Float32Array<ArrayBuffer>): boolean {
      if (!analyser || disposed || target.length === 0) return false;
      analyser.getFloatTimeDomainData(target);
      return true;
    },

    getSpectrum(target: Uint8Array<ArrayBuffer>): boolean {
      if (!analyser || disposed || target.length === 0) return false;
      analyser.getByteFrequencyData(target);
      return true;
    },

    dispose(): void {
      if (disposed) return;
      disposed = true;

      for (const fn of cleanups) {
        try {
          fn();
        } catch (err) {
          warnOnce(`audio-voice-cleanup-${slug}`, 'Audio cleanup callback failed during dispose', err);
        }
      }
      cleanups.clear();

      for (const node of trackedNodes) {
        try {
          if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
            try {
              (node as AudioScheduledSourceNode).stop();
            } catch (stopErr) {
              // Source nodes that were never started or already stopped throw InvalidStateError
              if (!(stopErr instanceof DOMException && stopErr.name === 'InvalidStateError')) {
                warnOnce(`audio-stop-${slug}`, 'Unexpected error stopping AudioScheduledSourceNode', stopErr);
              }
            }
          }
          node.disconnect();
        } catch (err) {
          warnOnce(`audio-node-disconnect-${slug}`, 'AudioNode disconnect failed during dispose', err);
        }
      }
      trackedNodes.clear();

      for (const busNode of [masterGain, limiter, analyser]) {
        if (!busNode) continue;
        try {
          busNode.disconnect();
        } catch (err) {
          warnOnce(`audio-master-disconnect-${slug}`, 'Master bus disconnect failed during dispose', err);
        }
      }

      const closingCtx = ctx;
      ctx = null;
      masterGain = null;
      limiter = null;
      analyser = null;

      if (closingCtx && closingCtx.state !== 'closed') {
        closingCtx.close().catch((err) => {
          warnOnce(`audio-close-${slug}`, 'AudioContext.close() rejected during dispose', err);
        });
      }
    },
  };

  return kit;
}
