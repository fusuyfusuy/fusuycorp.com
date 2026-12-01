/**
 * Greenroom Flagship WebAudio Lab — Optical Delay & Heterodyne Theremin.
 * Ground-up WebAudio DSP + Canvas2D oscilloscope/pitch-grid lab built on the Greenroom Engine:
 * - Strict Nyquist frequency clamping (`<= 0.45 * sampleRate`) via `host.audio.clampFreq`
 * - Lazy user-gesture unlock & guaranteed complete teardown on `astro:before-swap`
 * - Continuous & 8-scale musical pitch quantizer with note name + cents readout
 * - Frame-rate-independent exponential portamento glide + stereo feedback delay + algorithmic reverb
 * - Plus Mode: 4 DSP Synthesis Regimes (Clara Tube Heterodyne, Choir Vowel Formant, Cyber FM, Sub Drone)
 *   + Vibrato LFO + Harmonic Drive controls
 */

import { clampFinite } from '../engine/diagnostics.ts';
import type { ControlSpec, PointerInput, SandboxHostApi, SandboxPlugin } from '../engine/types.ts';

type ScaleId =
  | 'free'
  | 'chromatic'
  | 'pentatonic'
  | 'hirajoshi'
  | 'blues'
  | 'dorian'
  | 'major'
  | 'harmonic_minor';

type ThereminRegime = 'standard' | 'clara' | 'choir' | 'cyberfm' | 'subdrone';

interface ScaleDef {
  id: ScaleId;
  intervals: readonly number[];
}

const SCALES: Record<ScaleId, ScaleDef> = {
  free: { id: 'free', intervals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
  chromatic: { id: 'chromatic', intervals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
  pentatonic: { id: 'pentatonic', intervals: [0, 3, 5, 7, 10] },
  hirajoshi: { id: 'hirajoshi', intervals: [0, 2, 3, 7, 8] },
  blues: { id: 'blues', intervals: [0, 3, 5, 6, 7, 10] },
  dorian: { id: 'dorian', intervals: [0, 2, 3, 5, 7, 9, 10] },
  major: { id: 'major', intervals: [0, 2, 4, 5, 7, 9, 11] },
  harmonic_minor: { id: 'harmonic_minor', intervals: [0, 2, 3, 5, 7, 8, 11] },
};

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

const VOWELS = [
  { label: 'U', f1: 320, f2: 800 },
  { label: 'O', f1: 500, f2: 1000 },
  { label: 'A', f1: 750, f2: 1200 },
  { label: 'E', f1: 530, f2: 1850 },
  { label: 'I', f1: 280, f2: 2250 },
] as const;

const MIN_MIDI = 45; // A2 (110 Hz)
const MAX_MIDI = 81; // A5 (880 Hz)

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const VALID_WAVEFORMS = new Set<OscillatorType>(['sine', 'triangle', 'sawtooth', 'square']);
const VALID_PLUS_REGIMES = new Set<Exclude<ThereminRegime, 'standard'>>([
  'clara',
  'choir',
  'cyberfm',
  'subdrone',
]);

function isValidScale(value: string): value is ScaleId {
  return Object.prototype.hasOwnProperty.call(SCALES, value);
}

function quantizePitch(u: number, scaleId: ScaleId): { hz: number; note: string; cents: number } {
  const norm = clampFinite(u, 0, 1, 0.5);
  const rawMidi = MIN_MIDI + norm * (MAX_MIDI - MIN_MIDI);
  const scaleDef = isValidScale(scaleId) ? SCALES[scaleId] : SCALES.free;

  let targetMidi = rawMidi;
  if (scaleDef.id !== 'free') {
    const intervals = scaleDef.intervals;
    let bestMidi = Math.round(rawMidi);
    let bestDist = Infinity;
    const baseOct = Math.floor(rawMidi / 12) * 12;
    for (let oct = baseOct - 12; oct <= baseOct + 12; oct += 12) {
      for (const semi of intervals) {
        const candidate = oct + semi;
        const dist = Math.abs(candidate - rawMidi);
        if (dist < bestDist) {
          bestDist = dist;
          bestMidi = candidate;
        }
      }
    }
    targetMidi = bestMidi;
  }

  const nearestInt = Math.round(targetMidi);
  const cents = Math.round((targetMidi - nearestInt) * 100);
  const noteIdx = ((nearestInt % 12) + 12) % 12;
  const octave = Math.floor(nearestInt / 12) - 1;
  return {
    hz: midiToHz(targetMidi),
    note: `${NOTE_NAMES[noteIdx]}${octave}`,
    cents,
  };
}

function interpolateVowel(normY: number): { f1: number; f2: number; label: string } {
  const t = clampFinite(1 - normY, 0, 1, 0.5) * (VOWELS.length - 1);
  const lo = Math.min(VOWELS.length - 2, Math.max(0, Math.floor(t)));
  const frac = t - lo;
  const a = VOWELS[lo];
  const b = VOWELS[lo + 1];
  return {
    f1: a.f1 + (b.f1 - a.f1) * frac,
    f2: a.f2 + (b.f2 - a.f2) * frac,
    label: frac < 0.5 ? a.label : b.label,
  };
}

function createImpulseResponse(ctx: AudioContext, durationSec = 1.6): AudioBuffer {
  const sr = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sr * durationSec));
  const buf = ctx.createBuffer(2, length, sr);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const decay = Math.pow(1 - i / length, 2.6);
      data[i] = (Math.random() * 2 - 1) * decay;
    }
  }
  return buf;
}

const THEREMIN_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'pitchTelemetry',
    columns: 3,
    items: [
      { id: 'freq', label: { tr: 'FREKANS', en: 'FREQ' }, value: '440 Hz', tone: 'cyan' },
      { id: 'note', label: { tr: 'NOTA', en: 'NOTE' }, value: 'A4', tone: 'yellow' },
      { id: 'timbre', label: { tr: 'TINI', en: 'TIMBRE' }, value: 'SINE', tone: 'lime' },
    ],
  },
  {
    kind: 'select',
    id: 'scale',
    label: { tr: 'MÜZİKAL GAM', en: 'MUSICAL SCALE' },
    value: 'pentatonic',
    options: [
      { value: 'free', label: { tr: 'Sürekli (Clara Free)', en: 'Continuous (Clara Free)' } },
      { value: 'chromatic', label: { tr: 'Kromatik (12-TET)', en: 'Chromatic (12-TET)' } },
      { value: 'pentatonic', label: { tr: 'Minör Pentatonik', en: 'Minor Pentatonic' } },
      { value: 'hirajoshi', label: { tr: 'Hirajoshi (Japon)', en: 'Hirajoshi (Japan)' } },
      { value: 'blues', label: { tr: 'Blues Hegzatonik', en: 'Blues Hexatonic' } },
      { value: 'dorian', label: { tr: 'Dorian Modal', en: 'Dorian Modal' } },
      { value: 'major', label: { tr: 'Majör (Ionian)', en: 'Major (Ionian)' } },
      { value: 'harmonic_minor', label: { tr: 'Harmonik Minör', en: 'Harmonic Minor' } },
    ],
  },
  {
    kind: 'preset',
    id: 'waveform',
    label: { tr: 'DALGA BİÇİMİ', en: 'WAVEFORM' },
    activeId: 'sine',
    columns: 4,
    options: [
      { id: 'sine', label: { tr: 'SİNÜS', en: 'SINE' } },
      { id: 'triangle', label: { tr: 'ÜÇGEN', en: 'TRI' } },
      { id: 'sawtooth', label: { tr: 'TESTERE', en: 'SAW' } },
      { id: 'square', label: { tr: 'KARE', en: 'SQR' } },
    ],
  },
  {
    kind: 'select',
    id: 'regime',
    label: { tr: '⚡ PLUS DSP REJİMİ', en: '⚡ PLUS DSP REGIME' },
    value: 'clara',
    plusOnly: true,
    options: [
      { value: 'clara', label: { tr: 'Clara Tüplü Heterodin', en: 'Clara Tube Heterodyne' } },
      { value: 'choir', label: { tr: 'Koro Ünlü Formantı', en: 'Choir Vowel Formant' } },
      { value: 'cyberfm', label: { tr: 'Siber FM Kurşun', en: 'Cyber FM Lead' } },
      { value: 'subdrone', label: { tr: 'Alt-Oktav Drone', en: 'Sub-Octave Drone' } },
    ],
  },
  {
    kind: 'slider',
    id: 'glideMs',
    label: { tr: 'PORTAMENTO KAYMA', en: 'PORTAMENTO GLIDE' },
    min: 5,
    max: 300,
    step: 5,
    value: 35,
    unit: 'ms',
  },
  {
    kind: 'slider',
    id: 'delayMix',
    label: { tr: 'GECİKME / DELAY', en: 'DELAY FEEDBACK' },
    min: 0,
    max: 0.78,
    step: 0.02,
    value: 0.36,
  },
  {
    kind: 'slider',
    id: 'reverbMix',
    label: { tr: 'YANKI / REVERB', en: 'REVERB SEND' },
    min: 0,
    max: 0.85,
    step: 0.05,
    value: 0.3,
  },
  {
    kind: 'slider',
    id: 'vibratoDepth',
    label: { tr: '⚡ VİBRATO DERİNLİK', en: '⚡ VIBRATO DEPTH' },
    min: 0,
    max: 24,
    step: 1,
    value: 7,
    unit: 'Hz',
    plusOnly: true,
  },
  {
    kind: 'toggle',
    id: 'holdNote',
    label: { tr: 'NOTAYI TUT (DRONE)', en: 'HOLD NOTE (DRONE)' },
    value: false,
  },
];

interface SynthRig {
  oscPrimary: OscillatorNode;
  oscSecondary: OscillatorNode;
  lfo: OscillatorNode;
  lfoGain: GainNode;
  fmGain: GainNode;
  secMix: GainNode;
  voiceGain: GainNode;
  lowpass: BiquadFilterNode;
  formant1: BiquadFilterNode;
  formant2: BiquadFilterNode;
  formantMix: GainNode;
  dryMix: GainNode;
  delay: DelayNode;
  delayFeedback: GainNode;
  delayWet: GainNode;
  reverbWet: GainNode;
}

const thereminPlugin: SandboxPlugin = {
  slug: 'theremin',
  backend: 'canvas2d',
  hudTitle: { tr: 'OPTİK THEREMİN HUD', en: 'OPTICAL THEREMIN HUD' },
  tip: {
    tr: '💡 İPUCU: Tuvale dokunup sürükleyin — X ekseni perdeyi, Y ekseni ses ve tınıyı kontrol eder. M sesi susturur.',
    en: '💡 TIP: Press and drag on the stage — X controls pitch, Y controls volume & timbre. M toggles mute.',
  },
  accentColor: '#a855f7',
  controls: THEREMIN_CONTROLS,
  cursor: 'crosshair',
  maxDpr: 2,
  maxDt: 0.05,
  showTransport: false,
  showAudioToggle: true,

  create(host: SandboxHostApi) {
    let width = Math.max(320, host.getSize().width || 800);
    let height = Math.max(240, host.getSize().height || 600);

    let scale: ScaleId = 'pentatonic';
    let waveform: OscillatorType = 'sine';
    let plusRegime: Exclude<ThereminRegime, 'standard'> = 'clara';
    let activeRegime: ThereminRegime = host.isPlus() ? plusRegime : 'standard';
    let glideMs = 35;
    let delayMix = 0.36;
    let reverbMix = 0.3;
    let vibratoDepth = 7;
    let holdNote = false;

    let targetFreq = 440;
    let currentFreq = 440;
    let targetVol = 0;
    let currentVol = 0;
    let currentNote = 'A4';
    let currentCents = 0;
    let currentVowel = 'A';
    let pointerSnapshot: PointerInput = { ...host.getPointer() };

    let rig: SynthRig | null = null;
    let rigInitializing = false;
    let lastReadoutTime = 0;

    const waveBuf = new Float32Array(512);
    const specBuf = new Uint8Array(128);
    const trailPoints: Array<{ x: number; y: number; alpha: number }> = [];

    function syncRigMode(): void {
      if (!rig || !host.audio.ctx) return;
      rig.oscPrimary.type = waveform;
      const isFormant = activeRegime === 'choir';
      const isFm = activeRegime === 'cyberfm';
      const isSub = activeRegime === 'subdrone';
      const isClara = activeRegime === 'clara';

      rig.oscSecondary.type = isSub ? 'triangle' : isClara ? 'sine' : 'sine';
      host.audio.rampParam(rig.formantMix.gain, isFormant ? 0.95 : 0, 0.03);
      host.audio.rampParam(rig.dryMix.gain, isFormant ? 0.25 : 0.9, 0.03);
      host.audio.rampParam(rig.secMix.gain, isClara ? 0.32 : isSub ? 0.5 : 0, 0.03);
      host.audio.rampParam(rig.fmGain.gain, isFm ? 140 : 0, 0.03);
      host.audio.rampParam(rig.lfoGain.gain, host.isPlus() ? vibratoDepth : 2.5, 0.04);
      host.audio.rampParam(rig.delayFeedback.gain, delayMix, 0.03);
      host.audio.rampParam(rig.delayWet.gain, delayMix * 0.65, 0.03);
      host.audio.rampParam(rig.reverbWet.gain, reverbMix, 0.03);
    }

    async function ensureSynth(): Promise<void> {
      if (rig || rigInitializing) return;
      rigInitializing = true;
      const ctx = await host.audio.unlock();
      rigInitializing = false;
      if (!ctx || !host.audio.masterGain || host.audio.isDisposed) return;

      const oscPrimary = host.audio.createOscillator(waveform, currentFreq);
      const oscSecondary = host.audio.createOscillator('sine', currentFreq * 0.5);
      const lfo = host.audio.createOscillator('sine', 5.5);
      if (!oscPrimary || !oscSecondary || !lfo) return;

      const lfoGain = host.audio.trackNode(ctx.createGain());
      lfoGain.gain.value = 2.5;
      lfo.connect(lfoGain);
      lfoGain.connect(oscPrimary.frequency);

      const fmGain = host.audio.trackNode(ctx.createGain());
      fmGain.gain.value = 0;
      oscSecondary.connect(fmGain);
      fmGain.connect(oscPrimary.frequency);

      const secMix = host.audio.trackNode(ctx.createGain());
      secMix.gain.value = 0;
      oscSecondary.connect(secMix);

      const voiceGain = host.audio.trackNode(ctx.createGain());
      voiceGain.gain.value = 0;

      const lowpass = host.audio.createFilter('lowpass', 3200, 1.4);
      const formant1 = host.audio.createFilter('bandpass', 750, 6);
      const formant2 = host.audio.createFilter('bandpass', 1200, 7);
      if (!lowpass || !formant1 || !formant2) return;

      const dryMix = host.audio.trackNode(ctx.createGain());
      dryMix.gain.value = 0.9;
      const formantMix = host.audio.trackNode(ctx.createGain());
      formantMix.gain.value = 0;

      oscPrimary.connect(voiceGain);
      secMix.connect(voiceGain);

      voiceGain.connect(lowpass);
      lowpass.connect(dryMix);

      voiceGain.connect(formant1);
      voiceGain.connect(formant2);
      formant1.connect(formantMix);
      formant2.connect(formantMix);

      const busSum = host.audio.trackNode(ctx.createGain());
      dryMix.connect(busSum);
      formantMix.connect(busSum);

      // Delay line
      const delay = host.audio.trackNode(ctx.createDelay(1.0));
      delay.delayTime.value = 0.28;
      const delayFeedback = host.audio.trackNode(ctx.createGain());
      delayFeedback.gain.value = delayMix;
      const delayWet = host.audio.trackNode(ctx.createGain());
      delayWet.gain.value = delayMix * 0.65;

      busSum.connect(delay);
      delay.connect(delayFeedback);
      delayFeedback.connect(delay);
      delay.connect(delayWet);

      // Algorithmic Reverb Convolver
      const convolver = host.audio.trackNode(ctx.createConvolver());
      convolver.buffer = createImpulseResponse(ctx, 1.5);
      const reverbWet = host.audio.trackNode(ctx.createGain());
      reverbWet.gain.value = reverbMix;
      busSum.connect(convolver);
      convolver.connect(reverbWet);

      busSum.connect(host.audio.masterGain);
      delayWet.connect(host.audio.masterGain);
      reverbWet.connect(host.audio.masterGain);

      oscPrimary.start();
      oscSecondary.start();
      lfo.start();

      rig = {
        oscPrimary,
        oscSecondary,
        lfo,
        lfoGain,
        fmGain,
        secMix,
        voiceGain,
        lowpass,
        formant1,
        formant2,
        formantMix,
        dryMix,
        delay,
        delayFeedback,
        delayWet,
        reverbWet,
      };

      syncRigMode();
      host.setStatus('ACTIVE', 'lime');
    }

    function updateTargetsFromPointer(p: PointerInput): void {
      pointerSnapshot = p;
      const q = quantizePitch(p.u, scale);
      targetFreq = host.audio.clampFreq(q.hz, 40);
      currentNote = q.note;
      currentCents = q.cents;
      const vowel = interpolateVowel(p.v);
      currentVowel = vowel.label;

      if (p.down || holdNote) {
        targetVol = clampFinite(1 - p.v, 0.08, 0.92, 0.5);
      } else {
        targetVol = 0;
      }
    }

    host.setStatus('STANDBY', 'cyan');

    return {
      resize(next) {
        width = next.width;
        height = next.height;
      },

      onControl(id, value) {
        switch (id) {
          case 'scale': {
            const raw = String(value);
            if (isValidScale(raw)) {
              scale = raw;
              if (pointerSnapshot.inside) updateTargetsFromPointer(pointerSnapshot);
            }
            break;
          }
          case 'regime': {
            const raw = String(value) as Exclude<ThereminRegime, 'standard'>;
            if (VALID_PLUS_REGIMES.has(raw)) {
              plusRegime = raw;
              if (host.isPlus()) {
                activeRegime = plusRegime;
                syncRigMode();
              }
            }
            break;
          }
          case 'glideMs':
            glideMs = clampFinite(value, 5, 300, 35);
            break;
          case 'delayMix':
            delayMix = clampFinite(value, 0, 0.78, 0.36);
            syncRigMode();
            break;
          case 'reverbMix':
            reverbMix = clampFinite(value, 0, 0.85, 0.3);
            syncRigMode();
            break;
          case 'vibratoDepth':
            vibratoDepth = clampFinite(value, 0, 24, 7);
            syncRigMode();
            break;
          case 'holdNote':
            holdNote = Boolean(value);
            if (holdNote) {
              void ensureSynth();
              targetVol = Math.max(0.42, targetVol);
            } else if (!pointerSnapshot.down) {
              targetVol = 0;
            }
            break;
        }
      },

      onPreset(controlId, presetId) {
        if (controlId === 'waveform' && VALID_WAVEFORMS.has(presetId as OscillatorType)) {
          waveform = presetId as OscillatorType;
          syncRigMode();
          host.setReadout('timbre', waveform.toUpperCase(), 'lime');
        }
      },

      onPlusChange(active) {
        activeRegime = active ? plusRegime : 'standard';
        syncRigMode();
        host.setStatus(active ? 'PLUS DSP' : rig ? 'ACTIVE' : 'STANDBY', active ? 'pink' : 'cyan');
      },

      onPointerDown(p) {
        void ensureSynth();
        updateTargetsFromPointer(p);
        trailPoints.push({ x: p.x, y: p.y, alpha: 1 });
      },

      onPointerMove(p) {
        updateTargetsFromPointer(p);
        if (p.down || holdNote) {
          trailPoints.push({ x: p.x, y: p.y, alpha: 1 });
          if (trailPoints.length > 48) trailPoints.shift();
        }
      },

      onPointerUp(p) {
        pointerSnapshot = p;
        if (!holdNote) {
          targetVol = 0;
        }
      },

      onPointerLeave(p) {
        pointerSnapshot = p;
        if (!holdNote && !p.down) {
          targetVol = 0;
        }
      },

      onKeyDown(k) {
        if (k.ctrlKey || k.metaKey || k.altKey) return;
        if (k.key === 'm' || k.key === 'M') {
          host.audio.toggleMute();
        } else if (k.key === '1') {
          waveform = 'sine';
          host.setActivePreset('waveform', 'sine');
          syncRigMode();
        } else if (k.key === '2') {
          waveform = 'triangle';
          host.setActivePreset('waveform', 'triangle');
          syncRigMode();
        } else if (k.key === '3') {
          waveform = 'sawtooth';
          host.setActivePreset('waveform', 'sawtooth');
          syncRigMode();
        } else if (k.key === '4') {
          waveform = 'square';
          host.setActivePreset('waveform', 'square');
          syncRigMode();
        }
      },

      update(dt, elapsed) {
        const tauFreq = Math.max(0.005, glideMs / 1000);
        const alphaF = 1 - Math.exp(-dt / tauFreq);
        currentFreq += (targetFreq - currentFreq) * alphaF;
        currentFreq = host.audio.clampFreq(currentFreq, 40);

        const alphaV = 1 - Math.exp(-dt / 0.025);
        currentVol += (targetVol - currentVol) * alphaV;

        if (rig && host.audio.ctx) {
          const safeFreq = host.audio.clampFreq(currentFreq, 40);
          host.audio.rampParam(rig.oscPrimary.frequency, safeFreq, 0.012);

          const secFreq =
            activeRegime === 'clara'
              ? host.audio.clampFreq(safeFreq * 1.004 + 2.2, 40)
              : activeRegime === 'cyberfm'
                ? host.audio.clampFreq(safeFreq * 2.0, 40)
                : host.audio.clampFreq(safeFreq * 0.5, 20);
          host.audio.rampParam(rig.oscSecondary.frequency, secFreq, 0.015);

          host.audio.rampParam(rig.voiceGain.gain, currentVol * 0.45, 0.018);

          const lpCutoff = host.audio.clampFreq(380 + (1 - pointerSnapshot.v) * 6200, 120);
          host.audio.rampParam(rig.lowpass.frequency, lpCutoff, 0.025);

          if (activeRegime === 'choir') {
            const v = interpolateVowel(pointerSnapshot.v);
            host.audio.rampParam(rig.formant1.frequency, host.audio.clampFreq(v.f1, 80), 0.025);
            host.audio.rampParam(rig.formant2.frequency, host.audio.clampFreq(v.f2, 120), 0.025);
          } else if (activeRegime === 'cyberfm') {
            host.audio.rampParam(rig.fmGain.gain, 40 + (1 - pointerSnapshot.v) * 320, 0.025);
          }
        }

        for (let i = trailPoints.length - 1; i >= 0; i--) {
          trailPoints[i].alpha -= dt * 1.9;
          if (trailPoints[i].alpha <= 0) trailPoints.splice(i, 1);
        }

        if (elapsed - lastReadoutTime >= 0.09) {
          lastReadoutTime = elapsed;
          host.setReadout('freq', `${Math.round(currentFreq)} Hz`, 'cyan');
          const centTxt = currentCents === 0 ? '' : currentCents > 0 ? `+${currentCents}c` : `${currentCents}c`;
          host.setReadout('note', `${currentNote}${centTxt}`, 'yellow');
          const modeLabel =
            activeRegime === 'choir'
              ? `VOWEL:${currentVowel}`
              : activeRegime === 'standard'
                ? waveform.toUpperCase()
                : activeRegime.toUpperCase();
          host.setReadout('timbre', modeLabel, host.isPlus() ? 'pink' : 'lime');
        }
      },

      render(elapsed) {
        const ctx = host.ctx2d;
        if (!ctx || width <= 0 || height <= 0) return;

        ctx.fillStyle = '#07060d';
        ctx.fillRect(0, 0, width, height);

        // Pitch rail grid for active scale notes
        const scaleDef = isValidScale(scale) ? SCALES[scale] : SCALES.free;
        const intervals = scaleDef.intervals;
        const span = MAX_MIDI - MIN_MIDI;
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';

        for (let midi = MIN_MIDI; midi <= MAX_MIDI; midi++) {
          const pc = ((midi % 12) + 12) % 12;
          const inScale = scale === 'free' ? pc === 0 || pc === 9 : intervals.includes(pc);
          if (!inScale) continue;
          const xPos = ((midi - MIN_MIDI) / span) * width;
          const isRoot = pc === 9 || pc === 0;
          ctx.strokeStyle = isRoot ? 'rgba(255, 230, 0, 0.26)' : 'rgba(168, 85, 247, 0.16)';
          ctx.lineWidth = isRoot ? 1.5 : 1;
          ctx.beginPath();
          ctx.moveTo(xPos, 0);
          ctx.lineTo(xPos, height);
          ctx.stroke();

          if (isRoot || scale !== 'chromatic') {
            ctx.fillStyle = isRoot ? 'rgba(255, 230, 0, 0.72)' : 'rgba(255, 255, 255, 0.35)';
            const oct = Math.floor(midi / 12) - 1;
            ctx.fillText(`${NOTE_NAMES[pc]}${oct}`, xPos, height - 12);
          }
        }

        // Horizontal amplitude / formant contour bands
        for (let i = 1; i < 5; i++) {
          const yPos = (i / 5) * height;
          ctx.strokeStyle = 'rgba(0, 240, 255, 0.08)';
          ctx.beginPath();
          ctx.moveTo(0, yPos);
          ctx.lineTo(width, yPos);
          ctx.stroke();
        }

        // FFT Spectrum backdrop bars
        if (host.audio.getSpectrum(specBuf)) {
          const barW = width / specBuf.length;
          for (let i = 0; i < specBuf.length; i++) {
            const mag = specBuf[i] / 255;
            if (mag <= 0.01) continue;
            const barH = mag * height * 0.42;
            ctx.fillStyle = host.isPlus()
              ? `rgba(255, 42, 133, ${(0.12 + mag * 0.35).toFixed(2)})`
              : `rgba(168, 85, 247, ${(0.12 + mag * 0.32).toFixed(2)})`;
            ctx.fillRect(i * barW, height - barH, Math.max(1, barW - 1), barH);
          }
        }

        // Live Oscilloscope Ribbon
        const hasWave = host.audio.getWaveform(waveBuf);
        ctx.save();
        ctx.strokeStyle = currentVol > 0.02 ? '#00f0ff' : 'rgba(0, 240, 255, 0.35)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        const midY = height * 0.5;
        for (let i = 0; i < waveBuf.length; i++) {
          const sx = (i / (waveBuf.length - 1)) * width;
          const sample = hasWave
            ? waveBuf[i]
            : Math.sin(i * 0.08 + elapsed * 4) * 0.03;
          const sy = midY + sample * height * 0.32;
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.restore();

        // Pointer harmonic trail
        for (let i = 1; i < trailPoints.length; i++) {
          const a = trailPoints[i - 1];
          const b = trailPoints[i];
          ctx.strokeStyle = `rgba(255, 230, 0, ${(b.alpha * 0.7).toFixed(2)})`;
          ctx.lineWidth = 2 + b.alpha * 3;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }

        // Active electromagnetic field crosshair
        if (pointerSnapshot.inside || holdNote) {
          const cx = pointerSnapshot.x || width * 0.5;
          const cy = pointerSnapshot.y || height * 0.5;
          const pulse = 18 + currentVol * 56 + Math.sin(elapsed * 12) * 4;

          ctx.strokeStyle = currentVol > 0.02 ? '#ff2a85' : 'rgba(255, 230, 0, 0.6)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, pulse, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(cx, cy, pulse * 1.45, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#ffe600';
          ctx.fillRect(cx - 5, cy - 5, 10, 10);
          ctx.strokeStyle = '#000';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(cx - 5, cy - 5, 10, 10);
        }

        // Subtle prompt before first audio gesture
        if (!host.audio.isUnlocked && currentVol < 0.01) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
          const boxW = Math.min(340, width - 32);
          const boxX = (width - boxW) * 0.5;
          const boxY = height - 74;
          ctx.fillRect(boxX, boxY, boxW, 38);
          ctx.strokeStyle = '#ffe600';
          ctx.lineWidth = 2;
          ctx.strokeRect(boxX, boxY, boxW, 38);
          ctx.fillStyle = '#ffe600';
          ctx.font = '900 11px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(
            host.locale === 'en'
              ? 'CLICK & DRAG TO PLAY THEREMIN (WEBAUDIO)'
              : 'THEREMİN ÇALMAK İÇİN TIKLA & SÜRÜKLE (WEBAUDIO)',
            width * 0.5,
            boxY + 23
          );
        }
      },

      dispose() {
        rig = null;
        trailPoints.length = 0;
      },
    };
  },
};

export default thereminPlugin;
