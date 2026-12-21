/**
 * Greenroom Audio Lab — Granular Audio Sample Shredder.
 * Ground-up WebAudio DSP + Canvas2D microsound grain-cloud workstation built on the Greenroom Engine:
 * - 4 rich procedurally synthesized stereo AudioBuffer banks (zero external audio files):
 *   Ethereal Pad, Vocal Choir Formant, Glass Marimba Bells, and Cyber Breakbeat
 * - Real-time Hann raised-cosine window micro-grain scheduler (15ms-250ms, up to 80 grains/sec)
 *   with stochastic position spray, pitch shift/jitter, reverse grain probability, stereo pan spread,
 *   resonant filter, and lush stereo feedback delay/reverb bus
 * - Interactive waveform viewport: drag playhead/spray window directly on stage, wheel to scale grains
 * - Strict WebAudio hygiene: Nyquist clamping, O(1) one-shot untrackNode cleanup, bounded voice cap
 */

import { clampFinite, warnOnce } from '../engine/diagnostics.ts';
import type { ControlSpec, KeyInput, PointerInput, SandboxHostApi, SandboxPlugin, WheelInput } from '../engine/types.ts';

type BankId = 'ethereal_pad' | 'choir_formant' | 'glass_marimba' | 'cyber_break';

interface VisualGrain {
  pos: number; // [0..1]
  widthNorm: number;
  pitchNorm: number; // [-1..1]
  pan: number; // [-1..1]
  age: number;
  life: number;
  reversed: boolean;
}

interface BankData {
  forward: AudioBuffer;
  reversed: AudioBuffer;
}

const VALID_BANKS = new Set<BankId>(['ethereal_pad', 'choir_formant', 'glass_marimba', 'cyber_break']);
const BANK_DURATION_SEC = 3.0;
const PEAK_BINS = 256;
const MAX_CONCURRENT_GRAINS = 36;

/** Precomputed 64-point Hann Raised-Cosine Window curve. */
const HANN_CURVE: Float32Array<ArrayBuffer> = (() => {
  const n = 64;
  const arr = new Float32Array(new ArrayBuffer(n * 4));
  for (let i = 0; i < n; i++) {
    arr[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (n - 1)));
  }
  return arr;
})();

/** Deterministic procedural stereo sample generator (also drives preview waveform before unlock). */
function synthesizeBankSample(bank: BankId, tSec: number, ch: number): number {
  const phaseShift = ch === 0 ? 0 : 0.37;
  if (bank === 'ethereal_pad') {
    const chord = [130.81, 155.56, 196.0, 233.08, 293.66, 392.0]; // Cm9 lush chord
    let sum = 0;
    const swell = 0.45 + 0.55 * Math.sin(tSec * Math.PI * 0.66);
    for (let i = 0; i < chord.length; i++) {
      const detune = 1 + (ch === 0 ? -0.003 : 0.003) * (i % 3);
      const f = chord[i] * detune;
      const amp = 1 / (i + 1.5);
      sum += Math.sin(2 * Math.PI * f * tSec + phaseShift * i) * amp;
    }
    const shimmer = Math.sin(2 * Math.PI * 784 * tSec + Math.sin(tSec * 5) * 2) * 0.08;
    return Math.tanh((sum * 0.55 + shimmer) * swell);
  }

  if (bank === 'choir_formant') {
    const f0 = 146.83 * (1 + 0.007 * Math.sin(2 * Math.PI * 5.2 * tSec)); // D3 with vibrato
    // Morph vowels smoothly over 3 seconds
    const vPos = (tSec / BANK_DURATION_SEC) * 4;
    const f1 = 300 + 450 * Math.abs(Math.sin(vPos * 1.1));
    const f2 = 900 + 1300 * Math.abs(Math.cos(vPos * 0.9));
    let sum = 0;
    for (let h = 1; h <= 14; h++) {
      const fh = f0 * h;
      const g1 = Math.exp(-Math.pow((fh - f1) / 140, 2));
      const g2 = Math.exp(-Math.pow((fh - f2) / 220, 2));
      const env = 0.08 + g1 * 0.85 + g2 * 0.65;
      sum += Math.sin(2 * Math.PI * fh * tSec + phaseShift * h) * env / Math.sqrt(h);
    }
    return Math.tanh(sum * 0.45);
  }

  if (bank === 'glass_marimba') {
    const notes = [261.63, 329.63, 392.0, 493.88, 587.33, 783.99, 659.25, 523.25];
    const slotDur = BANK_DURATION_SEC / notes.length;
    const idx = Math.min(notes.length - 1, Math.floor(tSec / slotDur));
    const localT = tSec - idx * slotDur;
    const f = notes[idx] * (ch === 0 ? 1 : 1.002);
    const decay = Math.exp(-localT * 6.5);
    const mod = Math.sin(2 * Math.PI * f * 2.756 * localT) * 2.6 * Math.exp(-localT * 12);
    const bell = Math.sin(2 * Math.PI * f * localT + mod) * decay;
    const overtone = Math.sin(2 * Math.PI * f * 2 * localT + phaseShift) * Math.exp(-localT * 9) * 0.35;
    return Math.tanh((bell + overtone) * 0.85);
  }

  // cyber_break: rhythmic synthetic kick/snare/hat + acid bass pulse
  const beatDur = BANK_DURATION_SEC / 12;
  const step = Math.floor(tSec / beatDur);
  const lt = tSec - step * beatDur;
  let out = 0;
  // Kick on 0, 3, 6, 8, 10
  if (step === 0 || step === 3 || step === 6 || step === 8 || step === 10) {
    const kFreq = 42 + 120 * Math.exp(-lt * 28);
    out += Math.sin(2 * Math.PI * kFreq * lt) * Math.exp(-lt * 10) * 0.85;
  }
  // Snare burst on 2, 7, 11
  if (step === 2 || step === 7 || step === 11) {
    const pseudoNoise = Math.sin(tSec * 49157.3 + ch * 17.1) * Math.cos(tSec * 19381.7);
    out += (pseudoNoise * 0.65 + Math.sin(2 * Math.PI * 195 * lt) * 0.4) * Math.exp(-lt * 16);
  }
  // Acid bass riff
  const bassNotes = [65.41, 65.41, 77.78, 98.0, 65.41, 116.54, 98.0, 77.78, 65.41, 87.31, 98.0, 130.81];
  const bf = bassNotes[step % bassNotes.length];
  const saw = 2 * ((bf * tSec) % 1) - 1;
  out += saw * Math.exp(-lt * 5) * 0.32;
  return Math.tanh(out);
}

function buildPeakEnvelope(bank: BankId): Float32Array {
  const peaks = new Float32Array(PEAK_BINS);
  const samplesPerBin = 24;
  for (let i = 0; i < PEAK_BINS; i++) {
    let peak = 0;
    for (let s = 0; s < samplesPerBin; s++) {
      const t = ((i + s / samplesPerBin) / PEAK_BINS) * BANK_DURATION_SEC;
      const val = Math.abs(synthesizeBankSample(bank, t, 0));
      if (val > peak) peak = val;
    }
    peaks[i] = Math.min(1, peak);
  }
  return peaks;
}

function buildAudioBank(ctx: AudioContext, bank: BankId): BankData {
  const sr = Math.max(8000, Math.round(ctx.sampleRate || 44100));
  const length = Math.max(1024, Math.floor(sr * BANK_DURATION_SEC));
  const forward = ctx.createBuffer(2, length, sr);
  const reversed = ctx.createBuffer(2, length, sr);

  for (let ch = 0; ch < 2; ch++) {
    const fData = forward.getChannelData(ch);
    const rData = reversed.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const val = synthesizeBankSample(bank, i / sr, ch);
      fData[i] = val;
      rData[length - 1 - i] = val;
    }
  }
  return { forward, reversed };
}

function createReverbIR(ctx: AudioContext, durationSec = 1.8): AudioBuffer {
  const sr = Math.max(8000, Math.round(ctx.sampleRate || 44100));
  const len = Math.max(1024, Math.floor(sr * durationSec));
  const buf = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4);
    }
  }
  return buf;
}

const GRANULAR_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'grainTelemetry',
    columns: 3,
    items: [
      { id: 'posOut', label: { tr: 'KONUM', en: 'PLAYHEAD' }, value: '45%', tone: 'cyan' },
      { id: 'grainOut', label: { tr: 'TANECİK', en: 'GRAIN' }, value: '85ms', tone: 'yellow' },
      { id: 'cloudOut', label: { tr: 'BULUT', en: 'ACTIVE' }, value: '0/36', tone: 'lime' },
    ],
  },
  {
    kind: 'preset',
    id: 'bank',
    label: { tr: 'KAYNAK SES BANKASI', en: 'PROCEDURAL SOURCE BANK' },
    activeId: 'ethereal_pad',
    columns: 2,
    options: [
      { id: 'ethereal_pad', label: { tr: 'Eterik Pad', en: 'Ethereal Pad' } },
      { id: 'choir_formant', label: { tr: 'Koro Formantı', en: 'Choir Formant' } },
      { id: 'glass_marimba', label: { tr: 'Cam Marimba', en: 'Glass Marimba' } },
      { id: 'cyber_break', label: { tr: 'Siber Ritim', en: 'Cyber Break' } },
    ],
  },
  {
    kind: 'slider',
    id: 'position',
    label: { tr: 'OYNATMA KONUMU', en: 'PLAYHEAD POSITION' },
    min: 0.02,
    max: 0.98,
    step: 0.01,
    value: 0.45,
  },
  {
    kind: 'slider',
    id: 'spray',
    label: { tr: 'DAĞILIM PENCERESİ (SPRAY)', en: 'POSITION SPRAY' },
    min: 0,
    max: 0.45,
    step: 0.01,
    value: 0.14,
  },
  {
    kind: 'slider',
    id: 'grainSizeMs',
    label: { tr: 'TANECİK BOYUTU', en: 'GRAIN SIZE' },
    min: 15,
    max: 250,
    step: 5,
    value: 85,
    unit: 'ms',
  },
  {
    kind: 'slider',
    id: 'density',
    label: { tr: 'YOĞUNLUK (TANECİK/SN)', en: 'DENSITY (GRAINS/SEC)' },
    min: 4,
    max: 80,
    step: 2,
    value: 26,
    unit: '/s',
  },
  {
    kind: 'slider',
    id: 'pitchSemi',
    label: { tr: 'PERDE KAYDIRMA', en: 'PITCH SHIFT' },
    min: -24,
    max: 24,
    step: 1,
    value: 0,
    unit: 'st',
  },
  {
    kind: 'slider',
    id: 'pitchJitter',
    label: { tr: 'STOKASTİK PERDE YAYILIMI', en: 'PITCH DISPERSION' },
    min: 0,
    max: 12,
    step: 0.5,
    value: 1.5,
    unit: 'st',
  },
  {
    kind: 'slider',
    id: 'panSpread',
    label: { tr: 'STEREO YAYILIM', en: 'STEREO PAN SPREAD' },
    min: 0,
    max: 1,
    step: 0.05,
    value: 0.75,
  },
  {
    kind: 'slider',
    id: 'filterCutoff',
    label: { tr: 'REZONANSLI FİLTRE', en: 'RESONANT FILTER' },
    min: 180,
    max: 14000,
    step: 60,
    value: 5600,
    unit: 'Hz',
  },
  {
    kind: 'slider',
    id: 'reverbMix',
    label: { tr: 'YANKI / GERİ BESLEME', en: 'REVERB / FEEDBACK' },
    min: 0,
    max: 0.85,
    step: 0.05,
    value: 0.42,
  },
  {
    kind: 'slider',
    id: 'reverseProb',
    label: { tr: 'TERS TANECİK OLASILIĞI', en: 'REVERSE GRAIN PROB' },
    min: 0,
    max: 1,
    step: 0.05,
    value: 0.25,
  },
  {
    kind: 'toggle',
    id: 'autoScan',
    label: { tr: 'OTOMATİK ZAMAN TARAMA', en: 'AUTO TIME-SCAN' },
    value: true,
  },
  {
    kind: 'toggle',
    id: 'freeze',
    label: { tr: 'BULUTU DONDUR (DRONE)', en: 'FREEZE CLOUD (DRONE)' },
    value: false,
  },
  {
    kind: 'button',
    id: 'toggleCloud',
    label: { tr: '▶ BULUTU BAŞLAT / DURDUR', en: '▶ START / STOP CLOUD' },
    variant: 'primary',
  },
];

interface GranularBus {
  input: GainNode;
  filter: BiquadFilterNode;
  delay: DelayNode;
  delayFb: GainNode;
  delayWet: GainNode;
  reverbWet: GainNode;
}

const granularPlugin: SandboxPlugin = {
  slug: 'granular-shredder',
  backend: 'canvas2d',
  hudTitle: { tr: 'GRANÜLER SES PARÇALAYICI', en: 'GRANULAR AUDIO SHREDDER' },
  tip: {
    tr: '💡 Dalga formu üzerinde sürükleyerek oynatma başlığını (X) ve filtreyi (Y) hareket ettirin; tekerlekle tanecik boyutunu değiştirin.',
    en: '💡 Drag across the waveform to scrub playhead (X) and resonant filter (Y); scroll wheel to resize grains.',
  },
  accentColor: '#00f0ff',
  controls: GRANULAR_CONTROLS,
  cursor: 'crosshair',
  maxDpr: 2,
  maxDt: 0.05,
  showTransport: true,
  showAudioToggle: true,

  create(host: SandboxHostApi) {
    let width = Math.max(320, host.getSize().width || 800);
    let height = Math.max(240, host.getSize().height || 600);

    let activeBank: BankId = 'ethereal_pad';
    let position = 0.45;
    let spray = 0.14;
    let grainSizeMs = 85;
    let density = 26;
    let pitchSemi = 0;
    let pitchJitter = 1.5;
    let panSpread = 0.75;
    let filterCutoff = 5600;
    let reverbMix = 0.42;
    let reverseProb = 0.25;
    let autoScan = true;
    let freeze = false;

    let cloudActive = false;
    let grainAccum = 0;
    let activeGrainVoices = 0;
    let lastReadoutTime = 0;

    let bus: GranularBus | null = null;
    let busInitPromise: Promise<GranularBus | null> | null = null;
    const bankCache = new Map<BankId, BankData>();
    const peakCache = new Map<BankId, Float32Array>();
    const visualGrains: VisualGrain[] = [];
    const specBuf = new Uint8Array(64);
    const scaledCurve = new Float32Array(new ArrayBuffer(HANN_CURVE.length * 4));

    function getPeaks(bank: BankId): Float32Array {
      let p = peakCache.get(bank);
      if (!p) {
        p = buildPeakEnvelope(bank);
        peakCache.set(bank, p);
      }
      return p;
    }

    function getOrBuildBank(ctx: AudioContext, bank: BankId): BankData {
      let data = bankCache.get(bank);
      if (!data) {
        data = buildAudioBank(ctx, bank);
        bankCache.set(bank, data);
      }
      return data;
    }

    function syncBusParams(): void {
      if (!bus || !host.audio.ctx) return;
      host.audio.rampParam(bus.filter.frequency, host.audio.clampFreq(filterCutoff, 120), 0.03);
      host.audio.rampParam(bus.filter.Q, host.audio.clampQ(2.2, 12), 0.03);
      host.audio.rampParam(bus.reverbWet.gain, reverbMix * 0.75, 0.04);
      host.audio.rampParam(bus.delayFb.gain, Math.min(0.62, reverbMix * 0.65), 0.04);
      host.audio.rampParam(bus.delayWet.gain, reverbMix * 0.45, 0.04);
    }

    async function ensureBus(): Promise<GranularBus | null> {
      if (bus) return bus;
      if (busInitPromise) return busInitPromise;
      busInitPromise = (async () => {
        const ctx = await host.audio.unlock();
        busInitPromise = null;
        if (!ctx || !host.audio.masterGain || host.audio.isDisposed) return null;

        const input = host.audio.trackNode(ctx.createGain());
        input.gain.value = 0.9;

        const filter = host.audio.createFilter('lowpass', host.audio.clampFreq(filterCutoff, 120), 2.2);
        if (!filter) return null;

        const delay = host.audio.trackNode(ctx.createDelay(1.0));
        delay.delayTime.value = 0.24;
        const delayFb = host.audio.trackNode(ctx.createGain());
        delayFb.gain.value = Math.min(0.62, reverbMix * 0.65);
        const delayWet = host.audio.trackNode(ctx.createGain());
        delayWet.gain.value = reverbMix * 0.45;

        const convolver = host.audio.trackNode(ctx.createConvolver());
        convolver.buffer = createReverbIR(ctx, 1.7);
        const reverbWet = host.audio.trackNode(ctx.createGain());
        reverbWet.gain.value = reverbMix * 0.75;

        input.connect(filter);
        filter.connect(host.audio.masterGain);

        filter.connect(delay);
        delay.connect(delayFb);
        delayFb.connect(delay);
        delay.connect(delayWet);
        delayWet.connect(host.audio.masterGain);

        filter.connect(convolver);
        convolver.connect(reverbWet);
        reverbWet.connect(host.audio.masterGain);

        // Pre-warm active bank
        getOrBuildBank(ctx, activeBank);

        bus = { input, filter, delay, delayFb, delayWet, reverbWet };
        syncBusParams();
        return bus;
      })();
      return busInitPromise;
    }

    function spawnGrain(): void {
      const grainDurSec = clampFinite(grainSizeMs / 1000, 0.015, 0.25, 0.085);
      const jitterPos = (Math.random() * 2 - 1) * spray * 0.5;
      const gPos = clampFinite(position + jitterPos, 0.005, 0.995, 0.5);
      const semiOffset = pitchSemi + (Math.random() * 2 - 1) * pitchJitter;
      const rate = clampFinite(Math.pow(2, semiOffset / 12), 0.15, 4.0, 1.0);
      const pan = clampFinite((Math.random() * 2 - 1) * panSpread, -1, 1, 0);
      const isRev = Math.random() < reverseProb;

      visualGrains.push({
        pos: gPos,
        widthNorm: Math.min(0.25, grainDurSec / BANK_DURATION_SEC),
        pitchNorm: clampFinite(semiOffset / 24, -1, 1, 0),
        pan,
        age: 0,
        life: Math.max(0.14, grainDurSec * 1.6),
        reversed: isRev,
      });
      if (visualGrains.length > 90) visualGrains.shift();

      const ctx = host.audio.ctx;
      if (!ctx || !host.audio.isUnlocked || !bus || host.audio.isDisposed || activeGrainVoices >= MAX_CONCURRENT_GRAINS) return;

      const bank = getOrBuildBank(ctx, activeBank);
      const buffer = isRev ? bank.reversed : bank.forward;
      const effectiveGrainDur =
        (grainDurSec + 0.01) * rate >= buffer.duration
          ? Math.max(0.015, (buffer.duration - 0.01) / rate - 0.01)
          : grainDurSec;
      const maxOffset = Math.max(0.01, buffer.duration - (effectiveGrainDur + 0.01) * rate);
      const offsetSec = clampFinite((isRev ? 1 - gPos : gPos) * maxOffset, 0, maxOffset, 0);

      const src = host.audio.trackNode(ctx.createBufferSource());
      src.buffer = buffer;
      src.playbackRate.value = rate;

      const env = host.audio.trackNode(ctx.createGain());
      const owned: AudioNode[] = [src, env];
      const now = ctx.currentTime;

      // Scale gain inversely with density so clouds never clip hard
      const gainScale = clampFinite(0.55 / Math.sqrt(Math.max(4, density) * 0.35), 0.06, 0.38, 0.18);
      for (let i = 0; i < HANN_CURVE.length; i++) scaledCurve[i] = HANN_CURVE[i] * gainScale;

      try {
        env.gain.setValueCurveAtTime(scaledCurve, now, effectiveGrainDur);
      } catch (err) {
        warnOnce('granular-curve-fallback', 'setValueCurveAtTime unavailable; using linear ramp envelope', err);
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(gainScale, now + effectiveGrainDur * 0.5);
        env.gain.linearRampToValueAtTime(0.0001, now + effectiveGrainDur);
      }

      if (typeof ctx.createStereoPanner === 'function') {
        const panner = host.audio.trackNode(ctx.createStereoPanner());
        panner.pan.value = pan;
        src.connect(env);
        env.connect(panner);
        panner.connect(bus.input);
        owned.push(panner);
      } else {
        src.connect(env);
        env.connect(bus.input);
      }

      activeGrainVoices++;
      src.onended = () => {
        activeGrainVoices = Math.max(0, activeGrainVoices - 1);
        for (const n of owned) {
          host.audio.untrackNode(n);
          try {
            n.disconnect();
          } catch (err) {
            warnOnce('granular-disconnect', 'Granular one-shot disconnect failed', err);
          }
        }
      };

      try {
        src.start(now, offsetSec, effectiveGrainDur + 0.008);
      } catch (err) {
        activeGrainVoices = Math.max(0, activeGrainVoices - 1);
        warnOnce('granular-start', 'Granular grain start failed', err);
        for (const n of owned) {
          try {
            n.disconnect();
          } catch (discErr) {
            warnOnce('granular-disconnect', 'Granular one-shot disconnect failed', discErr);
          }
          host.audio.untrackNode(n);
        }
      }
    }

    function toggleCloud(): void {
      cloudActive = !cloudActive;
      if (cloudActive) {
        void ensureBus();
        host.setStatus('SHREDDING', 'lime');
      } else {
        host.setStatus('STANDBY', 'cyan');
      }
    }

    function applyPointerScrub(p: PointerInput): void {
      position = clampFinite(p.u, 0.02, 0.98, 0.45);
      host.setParam('position', Number(position.toFixed(2)));
      const normY = clampFinite(1 - p.v, 0, 1, 0.5);
      filterCutoff = Math.round(220 + Math.pow(normY, 1.8) * 13600);
      host.setParam('filterCutoff', filterCutoff);
      syncBusParams();
    }

    getPeaks(activeBank);
    host.setStatus('STANDBY', 'cyan');

    return {
      resize(next) {
        width = Math.max(0, next.width);
        height = Math.max(0, next.height);
      },

      onControl(id, value) {
        switch (id) {
          case 'position':
            position = clampFinite(value, 0.02, 0.98, 0.45);
            break;
          case 'spray':
            spray = clampFinite(value, 0, 0.45, 0.14);
            break;
          case 'grainSizeMs':
            grainSizeMs = clampFinite(value, 15, 250, 85);
            break;
          case 'density':
            density = clampFinite(value, 4, 80, 26);
            break;
          case 'pitchSemi':
            pitchSemi = clampFinite(value, -24, 24, 0);
            break;
          case 'pitchJitter':
            pitchJitter = clampFinite(value, 0, 12, 1.5);
            break;
          case 'panSpread':
            panSpread = clampFinite(value, 0, 1, 0.75);
            break;
          case 'filterCutoff':
            filterCutoff = clampFinite(value, 180, 14000, 5600);
            syncBusParams();
            break;
          case 'reverbMix':
            reverbMix = clampFinite(value, 0, 0.85, 0.42);
            syncBusParams();
            break;
          case 'reverseProb':
            reverseProb = clampFinite(value, 0, 1, 0.25);
            break;
          case 'autoScan':
            autoScan = Boolean(value);
            break;
          case 'freeze':
            freeze = Boolean(value);
            break;
        }
      },

      onPreset(controlId, presetId) {
        if (controlId === 'bank' && VALID_BANKS.has(presetId as BankId)) {
          activeBank = presetId as BankId;
          getPeaks(activeBank);
          if (host.audio.ctx) getOrBuildBank(host.audio.ctx, activeBank);
        }
      },

      onAction(id) {
        if (id === 'toggleCloud') toggleCloud();
      },

      onReset() {
        position = 0.45;
        spray = 0.14;
        grainSizeMs = 85;
        density = 26;
        pitchSemi = 0;
        pitchJitter = 1.5;
        panSpread = 0.75;
        filterCutoff = 5600;
        reverbMix = 0.42;
        reverseProb = 0.25;
        freeze = false;
        autoScan = true;
        host.setParam('position', position);
        host.setParam('spray', spray);
        host.setParam('grainSizeMs', grainSizeMs);
        host.setParam('density', density);
        host.setParam('pitchSemi', pitchSemi);
        host.setParam('pitchJitter', pitchJitter);
        host.setParam('panSpread', panSpread);
        host.setParam('filterCutoff', filterCutoff);
        host.setParam('reverbMix', reverbMix);
        host.setParam('reverseProb', reverseProb);
        host.setParam('freeze', freeze);
        host.setParam('autoScan', autoScan);
        syncBusParams();
      },

      onPointerDown(p: PointerInput) {
        if (width <= 0 || height <= 0) return;
        if (!cloudActive) toggleCloud();
        else void ensureBus();
        applyPointerScrub(p);
      },

      onPointerMove(p: PointerInput) {
        if (!p.down || width <= 0 || height <= 0) return;
        applyPointerScrub(p);
      },

      onWheel(w: WheelInput) {
        const dir = w.deltaY < 0 ? 1 : -1;
        if (w.shiftKey) {
          spray = clampFinite(spray + dir * 0.02, 0, 0.45, 0.14);
          host.setParam('spray', Number(spray.toFixed(2)));
        } else {
          grainSizeMs = clampFinite(grainSizeMs + dir * 10, 15, 250, 85);
          host.setParam('grainSizeMs', grainSizeMs);
        }
      },

      onKeyDown(k: KeyInput) {
        if (k.ctrlKey || k.metaKey || k.altKey) return;
        if (k.repeat) return;
        if (k.code === 'Space') {
          k.preventDefault();
          toggleCloud();
        } else if (k.key === 'f' || k.key === 'F') {
          freeze = !freeze;
          host.setParam('freeze', freeze);
        } else if (k.key === 'm' || k.key === 'M') {
          host.audio.toggleMute();
        }
      },

      update(dt, elapsed) {
        for (let i = visualGrains.length - 1; i >= 0; i--) {
          visualGrains[i].age += dt;
          if (visualGrains[i].age >= visualGrains[i].life) {
            visualGrains.splice(i, 1);
          }
        }

        if (cloudActive) {
          if (autoScan && !freeze) {
            position = 0.04 + ((position - 0.04 + dt * 0.09) % 0.92);
          }
          grainAccum += dt * density;
          let spawned = 0;
          while (grainAccum >= 1 && spawned < 4) {
            grainAccum -= 1;
            spawnGrain();
            spawned++;
          }
          if (grainAccum > 4) grainAccum = 0;
        }

        if (elapsed - lastReadoutTime >= 0.09) {
          lastReadoutTime = elapsed;
          host.setReadout('posOut', `${Math.round(position * 100)}%`, 'cyan');
          host.setReadout('grainOut', `${Math.round(grainSizeMs)}ms`, 'yellow');
          host.setReadout('cloudOut', `${activeGrainVoices}/${MAX_CONCURRENT_GRAINS}`, 'lime');
        }
      },

      render(elapsed) {
        const ctx = host.ctx2d;
        if (!ctx || width <= 0 || height <= 0) return;

        ctx.fillStyle = '#060810';
        ctx.fillRect(0, 0, width, height);

        const pad = 16;
        const viewW = Math.max(40, width - pad * 2);
        const specH = Math.max(48, Math.min(82, height * 0.18));
        const waveY = pad;
        const waveH = Math.max(100, height - pad * 3 - specH);
        const waveMid = waveY + waveH * 0.5;

        // Waveform panel backdrop
        ctx.fillStyle = '#0c101b';
        ctx.fillRect(pad, waveY, viewW, waveH);

        // Grid lines
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.08)';
        ctx.lineWidth = 1;
        for (let i = 1; i < 8; i++) {
          const gx = pad + (i / 8) * viewW;
          ctx.beginPath();
          ctx.moveTo(gx, waveY);
          ctx.lineTo(gx, waveY + waveH);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(pad, waveMid);
        ctx.lineTo(pad + viewW, waveMid);
        ctx.stroke();

        // Spray window highlight band
        const sprayLeft = pad + Math.max(0, position - spray * 0.5) * viewW;
        const sprayRight = pad + Math.min(1, position + spray * 0.5) * viewW;
        ctx.fillStyle = freeze ? 'rgba(255, 42, 133, 0.16)' : 'rgba(0, 240, 255, 0.12)';
        ctx.fillRect(sprayLeft, waveY, Math.max(2, sprayRight - sprayLeft), waveH);
        ctx.strokeStyle = freeze ? 'rgba(255, 42, 133, 0.65)' : 'rgba(0, 240, 255, 0.55)';
        ctx.strokeRect(sprayLeft, waveY, Math.max(2, sprayRight - sprayLeft), waveH);

        // Bipolar procedural bank waveform
        const peaks = getPeaks(activeBank);
        const binW = viewW / peaks.length;
        ctx.fillStyle = 'rgba(0, 240, 255, 0.42)';
        for (let i = 0; i < peaks.length; i++) {
          const amp = peaks[i] * waveH * 0.42;
          ctx.fillRect(pad + i * binW, waveMid - amp, Math.max(1, binW - 0.5), amp * 2);
        }

        // Animated micro-grain cloud envelopes floating over waveform
        for (const g of visualGrains) {
          const t = g.age / g.life;
          const hann = 0.5 * (1 - Math.cos(Math.PI * 2 * t));
          const gx = pad + g.pos * viewW;
          const gw = Math.max(10, g.widthNorm * viewW);
          const gy = waveMid - g.pitchNorm * waveH * 0.34 + g.pan * 24;
          const gh = Math.max(6, hann * 44);

          ctx.save();
          ctx.strokeStyle = g.reversed ? '#ff2a85' : '#ffe600';
          ctx.fillStyle = g.reversed ? 'rgba(255, 42, 133, 0.25)' : 'rgba(255, 230, 0, 0.22)';
          ctx.globalAlpha = Math.max(0, hann * 0.95);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (let s = 0; s <= 12; s++) {
            const u = s / 12;
            const px = gx - gw * 0.5 + u * gw;
            const py = gy - Math.sin(u * Math.PI) * gh;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          for (let s = 12; s >= 0; s--) {
            const u = s / 12;
            const px = gx - gw * 0.5 + u * gw;
            const py = gy + Math.sin(u * Math.PI) * gh * 0.4;
            ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Playhead crosshair line
        const playX = pad + position * viewW;
        ctx.strokeStyle = '#ffe600';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(playX, waveY);
        ctx.lineTo(playX, waveY + waveH);
        ctx.stroke();

        // Waveform border & header
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 2;
        ctx.strokeRect(pad, waveY, viewW, waveH);

        ctx.fillStyle = '#ffe600';
        ctx.font = '900 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(
          `BANK: ${activeBank.toUpperCase()} // ${freeze ? 'FROZEN' : cloudActive ? 'CLOUD ACTIVE' : 'STANDBY'}`,
          pad + 10,
          waveY + 18
        );

        // Bottom live output FFT Spectrum strip
        const specY = waveY + waveH + pad;
        ctx.fillStyle = '#0c101b';
        ctx.fillRect(pad, specY, viewW, specH);
        if (host.audio.getSpectrum(specBuf)) {
          const bw = viewW / specBuf.length;
          for (let i = 0; i < specBuf.length; i++) {
            const m = specBuf[i] / 255;
            if (m <= 0.01) continue;
            const bh = m * (specH - 8);
            ctx.fillStyle = i < 16 ? '#ff2a85' : i < 40 ? '#00f0ff' : '#a3e635';
            ctx.fillRect(pad + i * bw, specY + specH - bh - 2, Math.max(1, bw - 1), bh);
          }
        } else {
          ctx.fillStyle = `rgba(255, 230, 0, ${(0.55 + Math.sin(elapsed * 4) * 0.25).toFixed(2)})`;
          ctx.textAlign = 'center';
          ctx.fillText(
            host.locale === 'en' ? 'CLICK & DRAG WAVEFORM TO SHRED GRAINS' : 'TANECİK PARÇALAMAK İÇİN DALGA FORMUNA TIKLA',
            pad + viewW * 0.5,
            specY + specH * 0.55
          );
        }
        ctx.strokeStyle = '#ffe600';
        ctx.lineWidth = 2;
        ctx.strokeRect(pad, specY, viewW, specH);
      },

      dispose() {
        cloudActive = false;
        bus = null;
        busInitPromise = null;
        bankCache.clear();
        visualGrains.length = 0;
        activeGrainVoices = 0;
      },
    };
  },
};

export default granularPlugin;
