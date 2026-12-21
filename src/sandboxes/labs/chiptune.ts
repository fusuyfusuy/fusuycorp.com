/**
 * Greenroom Audio Lab — 8-Bit Chiptune Step Tracker & Multi-Chip Synth.
 * Ground-up WebAudio DSP + Canvas2D tracker built on the Greenroom Engine:
 * - 4 hardware-inspired channels: Pulse 1 (variable duty PeriodicWave), Pulse 2,
 *   Triangle Bass, and 15-bit LFSR Noise Percussion
 * - Interactive 16-step matrix (expands to 32-step polyphonic tracker in Plus Mode)
 *   with per-channel Mute/Solo, pitch editing via wheel, and live 2-octave QWERTY/click piano
 * - Plus Mode: 5 Sound Chips (NES 2A03, C64 SID 6581 Resonant Filter, Sega Genesis YM2612
 *   2-Op FM, Game Boy DMG, Amiga Paula), 32-step pattern memory, resonant filter & 1-8 bit crusher
 * - Strict WebAudio hygiene: Nyquist clamping, O(1) one-shot untrackNode cleanup, zero silent catches
 */

import { clampFinite, warnOnce } from '../engine/diagnostics.ts';
import type { ControlSpec, KeyInput, PointerInput, SandboxHostApi, SandboxPlugin } from '../engine/types.ts';

type ChipMode = 'nes_2a03' | 'sid_6581' | 'ym2612_fm' | 'gb_dmg' | 'amiga_paula';
type DutyKey = '12.5' | '25' | '50' | '75';
type PresetId = 'cyber_boss' | 'castle_8bit' | 'starlight_arp' | 'genesis_fm';

const MAX_STEPS = 32;
const CHANNELS = 4;

const CHANNEL_META = [
  { name: 'PLS1', color: '#ff2a85', baseMidi: 60 },
  { name: 'PLS2', color: '#00f0ff', baseMidi: 55 },
  { name: 'TRI', color: '#ffe600', baseMidi: 36 },
  { name: 'NOIZ', color: '#a3e635', baseMidi: 0 },
] as const;

// C minor / pentatonic-friendly 12-degree pitch palette per melodic channel
const MELODIC_SEMITONES = [0, 2, 3, 5, 7, 8, 10, 12, 14, 15, 17, 19] as const;
const NOISE_TYPES = ['KICK', 'SNARE', 'CHH', 'OHH', 'TOM', 'ZAP', 'CLAP', 'CRASH'] as const;
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

const DUTY_VALUES: Record<DutyKey, number> = {
  '12.5': 0.125,
  '25': 0.25,
  '50': 0.5,
  '75': 0.75,
};

const VALID_CHIPS = new Set<ChipMode>(['nes_2a03', 'sid_6581', 'ym2612_fm', 'gb_dmg', 'amiga_paula']);
const VALID_DUTIES = new Set<DutyKey>(['12.5', '25', '50', '75']);

// QWERTY -> MIDI mapping (C4 = 60 .. B5 = 83)
const QWERTY_TO_MIDI: Record<string, number> = {
  KeyZ: 60,
  KeyS: 61,
  KeyX: 62,
  KeyD: 63,
  KeyC: 64,
  KeyV: 65,
  KeyG: 66,
  KeyB: 67,
  KeyH: 68,
  KeyN: 69,
  KeyJ: 70,
  KeyM: 71,
  KeyQ: 72,
  Digit2: 73,
  KeyW: 74,
  Digit3: 75,
  KeyE: 76,
  KeyR: 77,
  Digit5: 78,
  KeyT: 79,
  Digit6: 80,
  KeyY: 81,
  Digit7: 82,
  KeyU: 83,
};

interface ChiptunePreset {
  bpm: number;
  duty: DutyKey;
  chip: ChipMode;
  // 4 channels x 32 steps (-1 = rest, 0..11 = scale degree or noise kit index 0..7)
  grid: readonly (readonly number[])[];
}

const PRESETS: Record<PresetId, ChiptunePreset> = {
  cyber_boss: {
    bpm: 142,
    duty: '25',
    chip: 'nes_2a03',
    grid: [
      [0, -1, 4, -1, 7, -1, 6, 4, 2, -1, 4, -1, 5, 4, 2, -1, 0, -1, 7, -1, 9, -1, 7, 6, 4, -1, 6, -1, 7, 9, 11, -1],
      [0, 2, 4, 7, 0, 2, 4, 7, 5, 7, 9, 11, 4, 6, 7, 9, 0, 4, 7, 9, 2, 4, 6, 7, 5, 4, 2, 0, 4, 7, 9, 7],
      [0, -1, 0, -1, 0, -1, 2, -1, 5, -1, 5, -1, 4, -1, 2, -1, 0, -1, 0, 7, 5, -1, 5, -1, 3, -1, 4, -1, 7, -1, 4, -1],
      [0, 2, 2, 2, 1, 2, 0, 2, 0, 2, 2, 3, 1, 2, 0, 1, 0, 2, 0, 2, 1, 2, 3, 2, 0, 0, 2, 2, 1, 4, 1, 7],
    ],
  },
  castle_8bit: {
    bpm: 128,
    duty: '12.5',
    chip: 'sid_6581',
    grid: [
      [7, 6, 4, 2, 0, -1, 2, 4, 5, 4, 2, 0, 4, -1, 7, -1, 9, 7, 6, 4, 7, 6, 4, 2, 5, 7, 9, 7, 4, 2, 0, -1],
      [0, -1, 4, -1, 2, -1, 5, -1, 0, -1, 4, -1, 6, -1, 4, -1, 2, -1, 5, -1, 4, -1, 7, -1, 5, -1, 4, -1, 2, -1, 0, -1],
      [0, 0, 7, 0, 5, 5, 7, 5, 3, 3, 7, 3, 4, 4, 7, 4, 0, 0, 9, 7, 5, 5, 9, 7, 3, 3, 6, 4, 4, 2, 0, -1],
      [0, -1, 2, -1, 1, -1, 2, 2, 0, -1, 2, -1, 1, 2, 3, -1, 0, -1, 2, -1, 1, -1, 4, 2, 0, 2, 1, 2, 1, 1, 7, -1],
    ],
  },
  starlight_arp: {
    bpm: 136,
    duty: '50',
    chip: 'gb_dmg',
    grid: [
      [4, -1, 7, -1, 9, -1, 11, -1, 9, -1, 7, -1, 4, 6, 7, -1, 5, -1, 9, -1, 11, -1, 9, 7, 6, -1, 7, -1, 9, -1, 11, -1],
      [0, 4, 7, 11, 0, 4, 7, 11, 2, 5, 9, 11, 2, 5, 9, 7, 3, 7, 10, 11, 3, 7, 10, 7, 4, 7, 9, 11, 7, 9, 11, 9],
      [0, -1, -1, 0, 4, -1, -1, 4, 5, -1, -1, 5, 2, -1, 4, -1, 3, -1, -1, 3, 5, -1, -1, 5, 4, -1, 7, -1, 4, -1, 2, -1],
      [0, 2, 3, 2, 1, 2, 2, 2, 0, 2, 3, 2, 1, 2, 5, 2, 0, 2, 3, 2, 1, 2, 3, 2, 0, 2, 5, 2, 1, 2, 6, 3],
    ],
  },
  genesis_fm: {
    bpm: 150,
    duty: '25',
    chip: 'ym2612_fm',
    grid: [
      [0, -1, 0, 4, -1, 7, -1, 6, 4, -1, 2, 4, -1, 7, 9, -1, 11, -1, 9, 7, -1, 6, 4, -1, 2, 4, 6, 7, 9, 7, 4, -1],
      [-1, 7, -1, 9, -1, 11, -1, 9, -1, 7, -1, 6, -1, 4, -1, 2, -1, 7, -1, 11, -1, 9, -1, 7, -1, 6, -1, 4, 7, -1, 9, -1],
      [0, 0, -1, 0, 2, -1, 4, 4, 5, -1, 5, 4, 2, -1, 0, 7, 0, 0, -1, 2, 3, -1, 5, 5, 4, -1, 2, 4, 7, 7, 4, -1],
      [0, 2, 0, 2, 1, 2, 2, 0, 0, 2, 3, 2, 1, 0, 1, 2, 0, 2, 0, 2, 1, 2, 4, 0, 0, 2, 1, 2, 1, 4, 6, 7],
    ],
  },
};

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function midiToLabel(midi: number): string {
  const pc = ((midi % 12) + 12) % 12;
  const oct = Math.floor(midi / 12) - 1;
  return `${NOTE_NAMES[pc]}${oct}`;
}

function createPulseWave(ctx: AudioContext, duty: number): PeriodicWave {
  const harmonics = 32;
  const real = new Float32Array(harmonics + 1);
  const imag = new Float32Array(harmonics + 1);
  for (let k = 1; k <= harmonics; k++) {
    imag[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
  }
  return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
}

/** 15-bit hardware-authentic LFSR noise buffer (NES 2A03 tap bits 0 & 1). */
function createLfsrNoiseBuffer(ctx: AudioContext, durationSec = 1.0): AudioBuffer {
  const sr = Math.max(8000, Math.round(ctx.sampleRate || 44100));
  const length = Math.max(1024, Math.floor(sr * durationSec));
  const buf = ctx.createBuffer(1, length, sr);
  const data = buf.getChannelData(0);
  let lfsr = 0x7fff;
  let hold = 0;
  const stepStride = Math.max(1, Math.round(sr / 22050));
  for (let i = 0; i < length; i++) {
    if (i % stepStride === 0) {
      const bit = (lfsr ^ (lfsr >> 1)) & 1;
      lfsr = (lfsr >> 1) | (bit << 14);
      hold = (lfsr & 1) ? 0.85 : -0.85;
    }
    data[i] = hold;
  }
  return buf;
}

function makeBitcrushCurve(bits: number): Float32Array<ArrayBuffer> {
  const safeBits = clampFinite(bits, 1, 8, 8);
  const samples = 1024;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  const levels = Math.pow(2, safeBits);
  for (let i = 0; i < samples; i++) {
    const x = (i / (samples - 1)) * 2 - 1;
    curve[i] = safeBits >= 8 ? x : Math.round(x * levels) / levels;
  }
  return curve;
}

const CHIPTUNE_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'trackerTelemetry',
    columns: 3,
    items: [
      { id: 'bpmOut', label: { tr: 'TEMPO', en: 'TEMPO' }, value: '142 BPM', tone: 'cyan' },
      { id: 'stepOut', label: { tr: 'ADIM', en: 'STEP' }, value: '01/16', tone: 'yellow' },
      { id: 'chipOut', label: { tr: 'SES ÇİPİ', en: 'CHIP' }, value: 'NES 2A03', tone: 'pink' },
    ],
  },
  {
    kind: 'preset',
    id: 'songPreset',
    label: { tr: 'HAZIR PARÇALAR', en: 'PATTERN PRESETS' },
    activeId: 'cyber_boss',
    columns: 2,
    options: [
      { id: 'cyber_boss', label: { tr: 'Siber Patron', en: 'Cyber Boss' } },
      { id: 'castle_8bit', label: { tr: '8-Bit Kale', en: '8-Bit Castle' } },
      { id: 'starlight_arp', label: { tr: 'Yıldız Arpej', en: 'Starlight Arp' } },
      { id: 'genesis_fm', label: { tr: 'Genesis FM', en: 'Genesis FM' } },
    ],
  },
  {
    kind: 'slider',
    id: 'bpm',
    label: { tr: 'TEMPO (BPM)', en: 'TEMPO (BPM)' },
    min: 70,
    max: 200,
    step: 2,
    value: 142,
    unit: 'BPM',
  },
  {
    kind: 'select',
    id: 'duty',
    label: { tr: 'DARBE DOLULUK (DUTY)', en: 'PULSE DUTY CYCLE' },
    value: '25',
    options: [
      { value: '12.5', label: { tr: '12.5% (İnce Keskin)', en: '12.5% (Thin Nasal)' } },
      { value: '25', label: { tr: '25% (Klasik NES)', en: '25% (Classic NES)' } },
      { value: '50', label: { tr: '50% (Saf Kare)', en: '50% (Pure Square)' } },
      { value: '75', label: { tr: '75% (Ters Doluluk)', en: '75% (Inverted)' } },
    ],
  },
  {
    kind: 'slider',
    id: 'swing',
    label: { tr: 'SWING / SALINIM', en: 'GROOVE SWING' },
    min: 0,
    max: 0.4,
    step: 0.02,
    value: 0.04,
  },
  {
    kind: 'select',
    id: 'chipMode',
    label: { tr: '⚡ PLUS SES ÇİPİ', en: '⚡ PLUS SOUND CHIP' },
    value: 'sid_6581',
    plusOnly: true,
    options: [
      { value: 'nes_2a03', label: { tr: 'NES 2A03 (Değişken Darbe)', en: 'NES 2A03 (Variable Pulse)' } },
      { value: 'sid_6581', label: { tr: 'C64 SID 6581 (Rezonans Filtre)', en: 'C64 SID 6581 (Resonant Filter)' } },
      { value: 'ym2612_fm', label: { tr: 'Genesis YM2612 (2-Op FM)', en: 'Genesis YM2612 (2-Op FM)' } },
      { value: 'gb_dmg', label: { tr: 'Game Boy DMG (Sert Darbe)', en: 'Game Boy DMG (Crisp Pulse)' } },
      { value: 'amiga_paula', label: { tr: 'Amiga Paula (MOD Tınısı)', en: 'Amiga Paula (MOD Warmth)' } },
    ],
  },
  {
    kind: 'slider',
    id: 'filterCutoff',
    label: { tr: '⚡ SID FİLTRE KESİM', en: '⚡ SID FILTER CUTOFF' },
    min: 200,
    max: 12000,
    step: 50,
    value: 4200,
    unit: 'Hz',
    plusOnly: true,
  },
  {
    kind: 'slider',
    id: 'filterQ',
    label: { tr: '⚡ SID REZONANS (Q)', en: '⚡ SID RESONANCE (Q)' },
    min: 0.5,
    max: 14,
    step: 0.5,
    value: 4.5,
    plusOnly: true,
  },
  {
    kind: 'slider',
    id: 'bitDepth',
    label: { tr: '⚡ BİT KIRICI (1-8 BIT)', en: '⚡ BITCRUSHER (1-8 BIT)' },
    min: 2,
    max: 8,
    step: 1,
    value: 8,
    unit: 'bit',
    plusOnly: true,
  },
  {
    kind: 'button',
    id: 'togglePlay',
    label: { tr: '▶ ÇAL / DURDUR (SPACE)', en: '▶ PLAY / STOP (SPACE)' },
    variant: 'primary',
  },
  {
    kind: 'button',
    id: 'randomize',
    label: { tr: '🎲 YENİ RİTMİK DESEN', en: '🎲 GENERATE RIFF' },
    variant: 'accent',
  },
  {
    kind: 'button',
    id: 'clearPattern',
    label: { tr: '⌫ IZGARAYI TEMİZLE', en: '⌫ CLEAR MATRIX' },
    variant: 'danger',
  },
];

interface ChipBus {
  input: GainNode;
  filter: BiquadFilterNode;
  shaper: WaveShaperNode;
  noiseBuffer: AudioBuffer;
  pulseWaves: Map<DutyKey, PeriodicWave>;
}

const WHITE_KEYS_MIDI = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83] as const;
const BLACK_KEYS_SPEC = [
  { midi: 61, afterWhite: 0 },
  { midi: 63, afterWhite: 1 },
  { midi: 66, afterWhite: 3 },
  { midi: 68, afterWhite: 4 },
  { midi: 70, afterWhite: 5 },
  { midi: 73, afterWhite: 7 },
  { midi: 75, afterWhite: 8 },
  { midi: 78, afterWhite: 10 },
  { midi: 80, afterWhite: 11 },
  { midi: 82, afterWhite: 12 },
] as const;

const chiptunePlugin: SandboxPlugin = {
  slug: 'chiptune',
  backend: 'canvas2d',
  hudTitle: { tr: '8-BİT CHIPTUNE TRACKER', en: '8-BIT CHIPTUNE TRACKER' },
  tip: {
    tr: '💡 Hücrelere tıklayarak nota yazın, tekerlekle perde değiştirin, [M]/[S] ile kanal susturun veya Z-M / Q-U tuşlarıyla canlı çalın.',
    en: '💡 Click cells to toggle notes, scroll to change pitch, use [M]/[S] for track mute/solo, or play live on Z-M / Q-U keys.',
  },
  accentColor: '#ff2a85',
  controls: CHIPTUNE_CONTROLS,
  cursor: 'pointer',
  maxDpr: 2,
  maxDt: 0.05,
  showTransport: true,
  showAudioToggle: true,

  create(host: SandboxHostApi) {
    let width = Math.max(320, host.getSize().width || 800);
    let height = Math.max(240, host.getSize().height || 600);

    let bpm = 142;
    let duty: DutyKey = '25';
    let swing = 0.04;
    let plusChip: ChipMode = 'sid_6581';
    let activeChip: ChipMode = host.isPlus() ? plusChip : 'nes_2a03';
    let filterCutoff = 4200;
    let filterQ = 4.5;
    let bitDepth = 8;

    let playing = false;
    let stepIndex = 0;
    let stepAccum = 0;
    let lastReadoutTime = 0;

    // 4 channels x 32 steps
    const grid: Int8Array[] = Array.from({ length: CHANNELS }, () => new Int8Array(MAX_STEPS).fill(-1));
    const channelMuted = [false, false, false, false];
    const channelSolo = [false, false, false, false];
    const channelActivity = new Float32Array(CHANNELS);
    const activePianoMidi = new Map<number, number>(); // midi -> glow [0..1]

    let hoverCell: { ch: number; step: number } | null = null;
    let paintMode: 'draw' | 'erase' | null = null;
    let lastPaintedKey = '';

    let bus: ChipBus | null = null;
    let busInitPromise: Promise<ChipBus | null> | null = null;

    const waveBuf = new Float32Array(256);
    const specBuf = new Uint8Array(64);

    function stepCount(): number {
      return host.isPlus() ? 32 : 16;
    }

    function chipLabel(mode: ChipMode): string {
      switch (mode) {
        case 'sid_6581':
          return 'SID 6581';
        case 'ym2612_fm':
          return 'YM2612 FM';
        case 'gb_dmg':
          return 'GB DMG';
        case 'amiga_paula':
          return 'PAULA MOD';
        default:
          return 'NES 2A03';
      }
    }

    function loadPreset(id: PresetId): void {
      const p = PRESETS[id];
      if (!p) return;
      bpm = p.bpm;
      duty = p.duty;
      host.setParam('bpm', bpm);
      host.setParam('duty', duty);
      host.setActivePreset('songPreset', id);
      if (host.isPlus()) {
        plusChip = p.chip;
        activeChip = p.chip;
        host.setParam('chipMode', p.chip);
        syncBusParams();
      }
      for (let ch = 0; ch < CHANNELS; ch++) {
        for (let s = 0; s < MAX_STEPS; s++) {
          grid[ch][s] = p.grid[ch][s] ?? -1;
        }
      }
      stepIndex = 0;
      stepAccum = 0;
      updateReadouts();
    }

    function randomizePattern(): void {
      const scales = [0, 2, 3, 4, 5, 7, 9, 11];
      for (let s = 0; s < MAX_STEPS; s++) {
        // Pulse 1 lead
        grid[0][s] = Math.random() < 0.56 ? scales[Math.floor(Math.random() * scales.length)] : -1;
        // Pulse 2 arp
        grid[1][s] = Math.random() < 0.65 ? scales[Math.floor(Math.random() * 6)] : -1;
        // Triangle bass
        grid[2][s] = s % 2 === 0 && Math.random() < 0.72 ? [0, 2, 4, 5, 7][Math.floor(Math.random() * 5)] : -1;
        // Noise drum groove
        if (s % 4 === 0) grid[3][s] = 0;
        else if (s % 8 === 4) grid[3][s] = 1;
        else if (s % 2 === 1) grid[3][s] = Math.random() < 0.7 ? 2 : 3;
        else grid[3][s] = Math.random() < 0.2 ? 4 : -1;
      }
    }

    function clearGrid(): void {
      for (let ch = 0; ch < CHANNELS; ch++) {
        grid[ch].fill(-1);
      }
    }

    function syncBusParams(): void {
      if (!bus || !host.audio.ctx) return;
      const isSid = activeChip === 'sid_6581';
      const isPaula = activeChip === 'amiga_paula';
      const cutoff = isSid
        ? host.audio.clampFreq(filterCutoff, 120)
        : isPaula
          ? host.audio.clampFreq(3400, 120)
          : host.audio.clampFreq(14000, 120);
      const q = isSid ? host.audio.clampQ(filterQ, 16) : isPaula ? 1.6 : 0.7;
      host.audio.rampParam(bus.filter.frequency, cutoff, 0.025);
      host.audio.rampParam(bus.filter.Q, q, 0.025);
      bus.shaper.curve = makeBitcrushCurve(host.isPlus() ? bitDepth : 8);
    }

    async function ensureBus(): Promise<ChipBus | null> {
      if (bus) return bus;
      if (busInitPromise) return busInitPromise;
      busInitPromise = (async () => {
        const ctx = await host.audio.unlock();
        busInitPromise = null;
        if (!ctx || !host.audio.masterGain || host.audio.isDisposed) return null;

        const input = host.audio.trackNode(ctx.createGain());
        input.gain.value = 0.85;
        const filter = host.audio.createFilter('lowpass', 14000, 0.7);
        if (!filter) return null;

        const shaper = host.audio.trackNode(ctx.createWaveShaper());
        shaper.oversample = 'none';
        shaper.curve = makeBitcrushCurve(host.isPlus() ? bitDepth : 8);

        input.connect(filter);
        filter.connect(shaper);
        shaper.connect(host.audio.masterGain);

        const pulseWaves = new Map<DutyKey, PeriodicWave>();
        for (const key of VALID_DUTIES) {
          pulseWaves.set(key, createPulseWave(ctx, DUTY_VALUES[key]));
        }

        bus = {
          input,
          filter,
          shaper,
          noiseBuffer: createLfsrNoiseBuffer(ctx, 1.0),
          pulseWaves,
        };
        syncBusParams();
        return bus;
      })();
      return busInitPromise;
    }

    function cleanupVoiceNodes(nodes: AudioNode[]): void {
      for (const n of nodes) {
        host.audio.untrackNode(n);
        try {
          n.disconnect();
        } catch (err) {
          warnOnce('chiptune-disconnect', 'Chiptune one-shot node disconnect failed', err);
        }
      }
    }

    function triggerMelodicVoice(ch: number, midi: number, durSec: number, gainPeak = 0.24): void {
      const ctx = host.audio.ctx;
      if (!ctx || !host.audio.isUnlocked || !bus || host.audio.isDisposed) return;

      const now = ctx.currentTime;
      const freq = host.audio.clampFreq(midiToHz(midi), 20);
      const safeDur = clampFinite(durSec, 0.04, 1.2, 0.16);
      const osc = host.audio.createOscillator('square', freq);
      if (!osc) return;

      const env = host.audio.trackNode(ctx.createGain());
      const ownedNodes: AudioNode[] = [osc, env];

      if (ch === 2) {
        // Triangle Bass (or FM punchy bass on YM2612)
        osc.type = activeChip === 'ym2612_fm' ? 'sine' : 'triangle';
      } else if (activeChip === 'amiga_paula') {
        osc.type = ch === 0 ? 'sawtooth' : 'triangle';
      } else if (activeChip === 'sid_6581') {
        osc.type = ch === 0 ? 'sawtooth' : 'square';
      } else if (activeChip === 'ym2612_fm') {
        osc.type = 'sine';
      } else {
        // NES 2A03 / Game Boy DMG variable duty PeriodicWave
        const waveKey: DutyKey = activeChip === 'gb_dmg' && ch === 1 ? '12.5' : duty;
        const pw = bus.pulseWaves.get(waveKey);
        if (pw) osc.setPeriodicWave(pw);
      }

      // YM2612 2-Op FM modulator on carrier
      let modOsc: OscillatorNode | null = null;
      if (activeChip === 'ym2612_fm') {
        const modRatio = ch === 2 ? 2.0 : ch === 1 ? 3.0 : 1.5;
        modOsc = host.audio.createOscillator('sine', host.audio.clampFreq(freq * modRatio, 20));
        if (modOsc) {
          const modGain = host.audio.trackNode(ctx.createGain());
          const fmDepth = ch === 2 ? freq * 2.2 : freq * 1.4;
          modGain.gain.setValueAtTime(Math.min(2800, fmDepth), now);
          modGain.gain.exponentialRampToValueAtTime(12, now + safeDur * 0.85);
          modOsc.connect(modGain);
          modGain.connect(osc.frequency);
          ownedNodes.push(modOsc, modGain);
        }
      }

      // Subtle SID filter envelope sweep on Pulse 1 hits
      if (activeChip === 'sid_6581' && ch === 0) {
        const peakCut = host.audio.clampFreq(filterCutoff * 1.65, 160);
        const baseCut = host.audio.clampFreq(filterCutoff, 120);
        try {
          bus.filter.frequency.cancelScheduledValues(now);
          bus.filter.frequency.setValueAtTime(peakCut, now);
          bus.filter.frequency.exponentialRampToValueAtTime(baseCut, now + safeDur);
        } catch (err) {
          warnOnce('chiptune-sid-env', 'SID filter sweep failed', err);
        }
      }

      const peak = clampFinite(gainPeak, 0.02, 0.45, 0.22);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, now + safeDur);

      osc.connect(env);
      env.connect(bus.input);

      osc.onended = () => cleanupVoiceNodes(ownedNodes);
      osc.start(now);
      osc.stop(now + safeDur + 0.015);
      if (modOsc) {
        modOsc.start(now);
        modOsc.stop(now + safeDur + 0.015);
      }
    }

    function triggerNoiseVoice(drumIdx: number): void {
      const ctx = host.audio.ctx;
      if (!ctx || !host.audio.isUnlocked || !bus || host.audio.isDisposed) return;

      const now = ctx.currentTime;
      const idx = Math.max(0, Math.min(NOISE_TYPES.length - 1, drumIdx));

      // Kick / Tom use pitch-swept triangle + brief noise transient
      if (idx === 0 || idx === 4 || idx === 5) {
        const startHz = idx === 0 ? 155 : idx === 4 ? 240 : 880;
        const endHz = idx === 0 ? 38 : idx === 4 ? 85 : 140;
        const dur = idx === 0 ? 0.16 : idx === 4 ? 0.14 : 0.11;
        const osc = host.audio.createOscillator(idx === 5 ? 'square' : 'triangle', startHz);
        if (!osc) return;
        const env = host.audio.trackNode(ctx.createGain());
        const owned: AudioNode[] = [osc, env];

        osc.frequency.setValueAtTime(host.audio.clampFreq(startHz, 20), now);
        osc.frequency.exponentialRampToValueAtTime(host.audio.clampFreq(endHz, 20), now + dur);

        env.gain.setValueAtTime(0.38, now);
        env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        osc.connect(env);
        env.connect(bus.input);
        osc.onended = () => cleanupVoiceNodes(owned);
        osc.start(now);
        osc.stop(now + dur + 0.015);
        return;
      }

      // Snare, Closed HH, Open HH, Clap, Crash via 15-bit LFSR noise buffer
      const src = host.audio.trackNode(ctx.createBufferSource());
      src.buffer = bus.noiseBuffer;
      const rateTable = [0.5, 0.9, 1.85, 1.45, 0.65, 1.2, 1.15, 0.78];
      const durTable = [0.12, 0.15, 0.045, 0.17, 0.13, 0.09, 0.14, 0.36];
      const freqTable = [500, 1800, 7200, 6000, 900, 2600, 2200, 4200];

      src.playbackRate.value = rateTable[idx] ?? 1.0;
      const filter = host.audio.createFilter(
        idx === 2 || idx === 3 || idx === 7 ? 'highpass' : 'bandpass',
        freqTable[idx] ?? 2000,
        idx === 6 ? 2.8 : 1.2
      );
      if (!filter) {
        cleanupVoiceNodes([src]);
        return;
      }
      const env = host.audio.trackNode(ctx.createGain());
      const owned: AudioNode[] = [src, filter, env];
      const dur = durTable[idx] ?? 0.1;

      env.gain.setValueAtTime(idx === 1 ? 0.28 : 0.2, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(filter);
      filter.connect(env);
      env.connect(bus.input);

      src.onended = () => cleanupVoiceNodes(owned);
      src.start(now);
      src.stop(now + dur + 0.015);
    }

    function isChannelAudible(ch: number): boolean {
      const anySolo = channelSolo.some(Boolean);
      if (anySolo) return channelSolo[ch];
      return !channelMuted[ch];
    }

    function triggerStep(s: number): void {
      const stepDurSec = 60 / bpm / 4;
      for (let ch = 0; ch < CHANNELS; ch++) {
        const val = grid[ch][s];
        if (val < 0 || !isChannelAudible(ch)) continue;
        channelActivity[ch] = 1;
        if (ch < 3) {
          const degree = MELODIC_SEMITONES[val % MELODIC_SEMITONES.length];
          const midi = CHANNEL_META[ch].baseMidi + degree;
          triggerMelodicVoice(ch, midi, stepDurSec * (ch === 2 ? 1.15 : 0.88), ch === 2 ? 0.28 : 0.2);
        } else {
          triggerNoiseVoice(val);
        }
      }
    }

    function playLiveMidi(midi: number): void {
      const safeMidi = Math.round(clampFinite(midi, 36, 96, 60));
      activePianoMidi.set(safeMidi, 1);
      channelActivity[0] = 1;
      void ensureBus().then((ready) => {
        if (ready) {
          triggerMelodicVoice(0, safeMidi, 0.28, 0.24);
        }
      });
    }

    function updateReadouts(): void {
      const total = stepCount();
      const sNum = String((stepIndex % total) + 1).padStart(2, '0');
      host.setReadout('bpmOut', `${Math.round(bpm)} BPM`, 'cyan');
      host.setReadout('stepOut', `${sNum}/${total}`, 'yellow');
      host.setReadout('chipOut', chipLabel(activeChip), host.isPlus() ? 'pink' : 'lime');
    }

    // Layout geometry helpers (shared between render & pointer hit-testing)
    function getLayout() {
      const pad = 14;
      const scopeH = Math.max(54, Math.min(96, height * 0.19));
      const pianoH = Math.max(58, Math.min(96, height * 0.2));
      const matrixY = pad + scopeH + 10;
      const matrixH = Math.max(80, height - matrixY - pianoH - pad - 10);
      const railW = Math.min(92, Math.max(66, width * 0.12));
      const matrixX = pad + railW;
      const matrixW = Math.max(80, width - matrixX - pad);
      const pianoY = matrixY + matrixH + 10;
      const pianoW = Math.max(100, width - pad * 2);
      return { pad, scopeH, matrixX, matrixY, matrixW, matrixH, railW, pianoX: pad, pianoY, pianoW, pianoH };
    }

    function hitTestPiano(x: number, y: number): number | null {
      const L = getLayout();
      if (x < L.pianoX || x > L.pianoX + L.pianoW || y < L.pianoY || y > L.pianoY + L.pianoH) return null;
      const whiteW = L.pianoW / WHITE_KEYS_MIDI.length;
      const blackW = whiteW * 0.62;
      const blackH = L.pianoH * 0.6;
      // Check black keys first
      if (y <= L.pianoY + blackH) {
        for (const bk of BLACK_KEYS_SPEC) {
          const bx = L.pianoX + (bk.afterWhite + 1) * whiteW - blackW * 0.5;
          if (x >= bx && x <= bx + blackW) return bk.midi;
        }
      }
      const wi = Math.floor((x - L.pianoX) / whiteW);
      if (wi >= 0 && wi < WHITE_KEYS_MIDI.length) return WHITE_KEYS_MIDI[wi];
      return null;
    }

    function hitTestMatrix(x: number, y: number): { ch: number; step: number } | null {
      const L = getLayout();
      if (x < L.matrixX || x > L.matrixX + L.matrixW || y < L.matrixY || y > L.matrixY + L.matrixH) return null;
      const total = stepCount();
      const ch = Math.floor(((y - L.matrixY) / L.matrixH) * CHANNELS);
      const step = Math.floor(((x - L.matrixX) / L.matrixW) * total);
      if (ch >= 0 && ch < CHANNELS && step >= 0 && step < total) return { ch, step };
      return null;
    }

    function hitTestRail(x: number, y: number): { ch: number; action: 'mute' | 'solo' } | null {
      const L = getLayout();
      if (x < L.pad || x >= L.matrixX - 4 || y < L.matrixY || y > L.matrixY + L.matrixH) return null;
      const ch = Math.floor(((y - L.matrixY) / L.matrixH) * CHANNELS);
      if (ch < 0 || ch >= CHANNELS) return null;
      const midX = L.pad + (L.railW - 4) * 0.55;
      return { ch, action: x < midX ? 'mute' : 'solo' };
    }

    function applyCellEdit(ch: number, step: number, mode: 'draw' | 'erase'): void {
      const key = `${ch}:${step}`;
      if (key === lastPaintedKey) return;
      lastPaintedKey = key;
      if (mode === 'erase') {
        grid[ch][step] = -1;
      } else if (grid[ch][step] < 0) {
        const defaultVal = ch === 3 ? (step % 4 === 0 ? 0 : step % 4 === 2 ? 1 : 2) : (step * 2) % 8;
        grid[ch][step] = defaultVal;
        void ensureBus().then((ready) => {
          if (!ready) return;
          if (ch < 3) {
            const midi = CHANNEL_META[ch].baseMidi + MELODIC_SEMITONES[defaultVal % MELODIC_SEMITONES.length];
            triggerMelodicVoice(ch, midi, 0.14, 0.18);
          } else {
            triggerNoiseVoice(defaultVal);
          }
        });
      }
    }

    function togglePlay(): void {
      playing = !playing;
      if (playing) {
        void ensureBus();
        host.setStatus(host.isPlus() ? 'PLUS PLAY' : 'PLAYING', host.isPlus() ? 'pink' : 'lime');
      } else {
        host.setStatus('STOPPED', 'cyan');
      }
    }

    // Initialize default preset
    loadPreset('cyber_boss');
    host.setStatus('STANDBY', 'cyan');

    return {
      resize(next) {
        width = Math.max(0, next.width);
        height = Math.max(0, next.height);
      },

      onControl(id, value) {
        switch (id) {
          case 'bpm':
            bpm = clampFinite(value, 70, 200, 142);
            updateReadouts();
            break;
          case 'duty': {
            const raw = String(value) as DutyKey;
            if (VALID_DUTIES.has(raw)) duty = raw;
            break;
          }
          case 'swing':
            swing = clampFinite(value, 0, 0.4, 0.04);
            break;
          case 'chipMode': {
            const raw = String(value) as ChipMode;
            if (VALID_CHIPS.has(raw)) {
              plusChip = raw;
              if (host.isPlus()) {
                activeChip = raw;
                syncBusParams();
                updateReadouts();
              }
            }
            break;
          }
          case 'filterCutoff':
            filterCutoff = clampFinite(value, 200, 12000, 4200);
            syncBusParams();
            break;
          case 'filterQ':
            filterQ = clampFinite(value, 0.5, 14, 4.5);
            syncBusParams();
            break;
          case 'bitDepth':
            bitDepth = Math.round(clampFinite(value, 2, 8, 8));
            syncBusParams();
            break;
        }
      },

      onPreset(controlId, presetId) {
        if (controlId === 'songPreset' && Object.prototype.hasOwnProperty.call(PRESETS, presetId)) {
          loadPreset(presetId as PresetId);
        }
      },

      onAction(id) {
        if (id === 'togglePlay') {
          togglePlay();
        } else if (id === 'randomize') {
          randomizePattern();
        } else if (id === 'clearPattern') {
          clearGrid();
        }
      },

      onReset() {
        loadPreset('cyber_boss');
        channelMuted.fill(false);
        channelSolo.fill(false);
        stepIndex = 0;
        stepAccum = 0;
      },

      onPlusChange(active) {
        activeChip = active ? plusChip : 'nes_2a03';
        stepIndex = stepIndex % stepCount();
        syncBusParams();
        updateReadouts();
        host.setStatus(active ? 'PLUS 32-STEP' : playing ? 'PLAYING' : 'STANDBY', active ? 'pink' : 'cyan');
      },

      onPointerDown(p: PointerInput) {
        if (width <= 0 || height <= 0) return;
        void ensureBus();

        const pianoMidi = hitTestPiano(p.x, p.y);
        if (pianoMidi !== null) {
          playLiveMidi(pianoMidi);
          return;
        }

        const railHit = hitTestRail(p.x, p.y);
        if (railHit) {
          if (railHit.action === 'mute') {
            channelMuted[railHit.ch] = !channelMuted[railHit.ch];
          } else {
            channelSolo[railHit.ch] = !channelSolo[railHit.ch];
          }
          return;
        }

        const cell = hitTestMatrix(p.x, p.y);
        if (cell) {
          lastPaintedKey = '';
          const shouldErase = p.button === 2 || p.shiftKey || grid[cell.ch][cell.step] >= 0;
          paintMode = shouldErase ? 'erase' : 'draw';
          applyCellEdit(cell.ch, cell.step, paintMode);
          return;
        }

        // Clicking top oscilloscope toggles sequencer playback for quick start
        const L = getLayout();
        if (p.y >= L.pad && p.y <= L.pad + L.scopeH) {
          togglePlay();
        }
      },

      onPointerMove(p: PointerInput) {
        if (width <= 0 || height <= 0) return;
        hoverCell = hitTestMatrix(p.x, p.y);
        if (p.down && paintMode && hoverCell) {
          applyCellEdit(hoverCell.ch, hoverCell.step, paintMode);
        }
      },

      onPointerUp() {
        paintMode = null;
        lastPaintedKey = '';
      },

      onPointerLeave() {
        hoverCell = null;
        paintMode = null;
        lastPaintedKey = '';
      },

      onWheel(w) {
        if (width <= 0 || height <= 0) return;
        const cell = hitTestMatrix(w.x, w.y);
        if (!cell) return;
        const cur = grid[cell.ch][cell.step];
        const maxVal = cell.ch === 3 ? NOISE_TYPES.length - 1 : MELODIC_SEMITONES.length - 1;
        const delta = w.deltaY < 0 ? 1 : -1;
        const next = cur < 0 ? 0 : (cur + delta + maxVal + 1) % (maxVal + 1);
        grid[cell.ch][cell.step] = next;
        void ensureBus().then((ready) => {
          if (!ready) return;
          if (cell.ch < 3) {
            triggerMelodicVoice(cell.ch, CHANNEL_META[cell.ch].baseMidi + MELODIC_SEMITONES[next], 0.12, 0.16);
          } else {
            triggerNoiseVoice(next);
          }
        });
      },

      onKeyDown(k: KeyInput) {
        if (k.ctrlKey || k.metaKey || k.altKey) return;
        if (k.repeat) return;
        if (k.code === 'Space') {
          k.preventDefault();
          togglePlay();
          return;
        }
        if ((k.shiftKey && k.code === 'KeyM') || k.code === 'Backquote') {
          host.audio.toggleMute();
          return;
        }
        const midi = QWERTY_TO_MIDI[k.code];
        if (midi !== undefined) {
          playLiveMidi(midi);
        }
      },

      update(dt, elapsed) {
        for (let ch = 0; ch < CHANNELS; ch++) {
          channelActivity[ch] = Math.max(0, channelActivity[ch] - dt * 4.5);
        }
        for (const [midi, glow] of activePianoMidi) {
          const next = glow - dt * 3.8;
          if (next <= 0) activePianoMidi.delete(midi);
          else activePianoMidi.set(midi, next);
        }

        if (playing) {
          const baseStepSec = 60 / bpm / 4;
          const swungDur = stepIndex % 2 === 0 ? baseStepSec * (1 + swing) : baseStepSec * (1 - swing);
          stepAccum += dt;
          if (stepAccum >= Math.max(0.03, swungDur)) {
            stepAccum -= Math.max(0.03, swungDur);
            triggerStep(stepIndex);
            stepIndex = (stepIndex + 1) % stepCount();
          }
        }

        if (elapsed - lastReadoutTime >= 0.08) {
          lastReadoutTime = elapsed;
          updateReadouts();
        }
      },

      render(elapsed) {
        const ctx = host.ctx2d;
        if (!ctx || width <= 0 || height <= 0) return;

        ctx.fillStyle = '#080710';
        ctx.fillRect(0, 0, width, height);

        const L = getLayout();
        const total = stepCount();

        // 1. Top Oscilloscope & Spectrum Monitor
        ctx.fillStyle = '#110f1d';
        ctx.fillRect(L.pad, L.pad, width - L.pad * 2, L.scopeH);
        ctx.strokeStyle = host.isPlus() ? '#ff2a85' : '#00f0ff';
        ctx.lineWidth = 2;
        ctx.strokeRect(L.pad, L.pad, width - L.pad * 2, L.scopeH);

        const scopeW = width - L.pad * 2;
        if (host.audio.getSpectrum(specBuf)) {
          const barW = scopeW / specBuf.length;
          for (let i = 0; i < specBuf.length; i++) {
            const mag = specBuf[i] / 255;
            if (mag <= 0.02) continue;
            const h = mag * (L.scopeH - 8);
            ctx.fillStyle = host.isPlus()
              ? `rgba(255, 42, 133, ${(0.18 + mag * 0.45).toFixed(2)})`
              : `rgba(0, 240, 255, ${(0.16 + mag * 0.4).toFixed(2)})`;
            ctx.fillRect(L.pad + i * barW, L.pad + L.scopeH - h - 2, Math.max(1, barW - 1), h);
          }
        }

        const hasWave = host.audio.getWaveform(waveBuf);
        ctx.strokeStyle = '#ffe600';
        ctx.lineWidth = 2;
        ctx.beginPath();
        const scopeMidY = L.pad + L.scopeH * 0.5;
        for (let i = 0; i < waveBuf.length; i++) {
          const sx = L.pad + (i / (waveBuf.length - 1)) * scopeW;
          const v = hasWave
            ? waveBuf[i]
            : Math.sin(i * 0.14 + elapsed * (playing ? 12 : 3)) * (playing ? 0.18 : 0.04);
          const sy = scopeMidY + v * (L.scopeH * 0.4);
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();

        // Scope header badge
        ctx.fillStyle = '#ffe600';
        ctx.font = '900 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(
          `${chipLabel(activeChip)} // ${total}-STEP ${playing ? '▶ RUN' : '⏸ PAUSE'}`,
          L.pad + 10,
          L.pad + 16
        );
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.textAlign = 'right';
        ctx.fillText(
          host.locale === 'en' ? 'CLICK SCOPE OR SPACE TO PLAY' : 'ÇALMAK İÇİN SKOPA VEYA SPACE BAS',
          width - L.pad - 10,
          L.pad + 16
        );

        // 2. 4-Channel Tracker Matrix + Mute/Solo Rail
        const rowH = L.matrixH / CHANNELS;
        const cellW = L.matrixW / total;

        for (let ch = 0; ch < CHANNELS; ch++) {
          const ry = L.matrixY + ch * rowH;
          const meta = CHANNEL_META[ch];
          const audible = isChannelAudible(ch);

          // Left Rail (Channel name + Mute/Solo toggles)
          ctx.fillStyle = '#141222';
          ctx.fillRect(L.pad, ry + 2, L.railW - 6, rowH - 4);
          ctx.strokeStyle = audible ? meta.color : 'rgba(255,255,255,0.2)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(L.pad, ry + 2, L.railW - 6, rowH - 4);

          // Activity meter bar
          if (channelActivity[ch] > 0.02) {
            ctx.fillStyle = meta.color;
            ctx.globalAlpha = channelActivity[ch] * 0.35;
            ctx.fillRect(L.pad + 1, ry + 3, (L.railW - 8) * channelActivity[ch], rowH - 6);
            ctx.globalAlpha = 1;
          }

          ctx.fillStyle = audible ? '#ffffff' : 'rgba(255,255,255,0.35)';
          ctx.font = '900 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'left';
          ctx.fillText(meta.name, L.pad + 6, ry + rowH * 0.38);

          // [M] and [S] pills
          const btnY = ry + rowH * 0.52;
          const btnH = Math.max(14, rowH * 0.34);
          const halfW = (L.railW - 18) * 0.5;
          ctx.fillStyle = channelMuted[ch] ? '#ff2a85' : '#232036';
          ctx.fillRect(L.pad + 5, btnY, halfW, btnH);
          ctx.fillStyle = channelSolo[ch] ? '#ffe600' : '#232036';
          ctx.fillRect(L.pad + 8 + halfW, btnY, halfW, btnH);

          ctx.font = '900 9px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = channelMuted[ch] ? '#fff' : '#aaa';
          ctx.fillText('M', L.pad + 5 + halfW * 0.5, btnY + btnH * 0.72);
          ctx.fillStyle = channelSolo[ch] ? '#000' : '#aaa';
          ctx.fillText('S', L.pad + 8 + halfW * 1.5, btnY + btnH * 0.72);

          // Step cells
          for (let s = 0; s < total; s++) {
            const cx = L.matrixX + s * cellW;
            const val = grid[ch][s];
            const isBeat = s % 4 === 0;
            const isPlayhead = playing && s === stepIndex;
            const isHover = hoverCell && hoverCell.ch === ch && hoverCell.step === s;

            ctx.fillStyle = isPlayhead
              ? 'rgba(255, 230, 0, 0.22)'
              : isBeat
                ? '#19172b'
                : '#11101d';
            ctx.fillRect(cx + 1, ry + 2, Math.max(2, cellW - 2), rowH - 4);

            if (val >= 0) {
              const maxV = ch === 3 ? NOISE_TYPES.length - 1 : MELODIC_SEMITONES.length - 1;
              const norm = 0.25 + 0.75 * (val / Math.max(1, maxV));
              const fillH = (rowH - 8) * norm;
              ctx.fillStyle = meta.color;
              ctx.globalAlpha = audible ? (isPlayhead ? 1 : 0.8) : 0.25;
              ctx.fillRect(cx + 2, ry + rowH - 4 - fillH, Math.max(2, cellW - 4), fillH);
              ctx.globalAlpha = 1;

              if (cellW >= 24) {
                ctx.fillStyle = '#080710';
                ctx.font = '900 9px "JetBrains Mono", monospace';
                ctx.textAlign = 'center';
                const lbl =
                  ch === 3
                    ? NOISE_TYPES[val % NOISE_TYPES.length].slice(0, 3)
                    : midiToLabel(meta.baseMidi + MELODIC_SEMITONES[val % MELODIC_SEMITONES.length]);
                ctx.fillText(lbl, cx + cellW * 0.5, ry + rowH - 8);
              }
            }

            ctx.strokeStyle = isHover
              ? '#ffffff'
              : isPlayhead
                ? '#ffe600'
                : isBeat
                  ? 'rgba(255,255,255,0.22)'
                  : 'rgba(255,255,255,0.08)';
            ctx.lineWidth = isPlayhead || isHover ? 1.5 : 1;
            ctx.strokeRect(cx + 1, ry + 2, Math.max(2, cellW - 2), rowH - 4);
          }
        }

        // 3. Interactive 2-Octave Live Piano Keyboard
        const whiteW = L.pianoW / WHITE_KEYS_MIDI.length;
        for (let i = 0; i < WHITE_KEYS_MIDI.length; i++) {
          const midi = WHITE_KEYS_MIDI[i];
          const kx = L.pianoX + i * whiteW;
          const glow = activePianoMidi.get(midi) ?? 0;
          ctx.fillStyle = glow > 0 ? '#00f0ff' : '#e6e4f0';
          ctx.fillRect(kx + 1, L.pianoY, whiteW - 2, L.pianoH);
          ctx.strokeStyle = '#080710';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(kx + 1, L.pianoY, whiteW - 2, L.pianoH);
          if (whiteW >= 20) {
            ctx.fillStyle = '#111';
            ctx.font = '700 9px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(midiToLabel(midi), kx + whiteW * 0.5, L.pianoY + L.pianoH - 8);
          }
        }

        const blackW = whiteW * 0.62;
        const blackH = L.pianoH * 0.6;
        for (const bk of BLACK_KEYS_SPEC) {
          const bx = L.pianoX + (bk.afterWhite + 1) * whiteW - blackW * 0.5;
          const glow = activePianoMidi.get(bk.midi) ?? 0;
          ctx.fillStyle = glow > 0 ? '#ff2a85' : '#161422';
          ctx.fillRect(bx, L.pianoY, blackW, blackH);
          ctx.strokeStyle = '#000';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(bx, L.pianoY, blackW, blackH);
        }
      },

      dispose() {
        playing = false;
        bus = null;
        busInitPromise = null;
        activePianoMidi.clear();
      },
    };
  },
};

export default chiptunePlugin;
