/**
 * Greenroom Audio Lab — 3D Audio-Reactive Sculpture, FFT Waterfall & Lissajous Scope.
 * Ground-up WebAudio procedural multi-genre synth + 60fps Canvas2D 3D projection engine:
 * - Built-in 4-genre procedural electronic/ambient synth loop engine (zero external audio files):
 *   Synthwave Arp, Cosmic Ambient Drone, 303 Acid Techno, and IDM Glitch FM
 * - 3 real-time audio-reactive 3D geometries with pointer-drag orbit camera & wheel zoom:
 *   1. 3D Isometric/Perspective FFT Frequency Waterfall Terrain (36 depth rows x 64 bins)
 *   2. Audio-Reactive Spherical Harmonics Geodesic Sculpture
 *   3. Blooming Toroidal Frequency Ribbon
 * - Toggleable live stereo/quadrature Lissajous X/Y phase oscilloscope inset + 4 neon palettes
 * - Strict WebAudio hygiene: Nyquist clamping, O(1) one-shot untrackNode cleanup, zero silent catches
 */

import { clampFinite, warnOnce } from '../engine/diagnostics.ts';
import type { ControlSpec, KeyInput, PointerInput, SandboxHostApi, SandboxPlugin, WheelInput } from '../engine/types.ts';

type GenreId = 'synthwave' | 'ambient_drone' | 'acid_techno' | 'idm_glitch';
type GeometryMode = 'waterfall' | 'spherical' | 'torus_ribbon';
type PaletteId = 'cyber_cyan' | 'plasma_pink' | 'acid_lime' | 'solar_gold';

interface Palette {
  bg: string;
  low: string;
  mid: string;
  high: string;
  wire: string;
  accent: string;
}

const PALETTES: Record<PaletteId, Palette> = {
  cyber_cyan: {
    bg: '#050811',
    low: '#ff2a85',
    mid: '#00f0ff',
    high: '#ffe600',
    wire: 'rgba(0, 240, 255, 0.65)',
    accent: '#00f0ff',
  },
  plasma_pink: {
    bg: '#0a0510',
    low: '#7c3aed',
    mid: '#ff2a85',
    high: '#ffe600',
    wire: 'rgba(255, 42, 133, 0.72)',
    accent: '#ff2a85',
  },
  acid_lime: {
    bg: '#050c07',
    low: '#06b6d4',
    mid: '#a3e635',
    high: '#ffe600',
    wire: 'rgba(163, 230, 53, 0.72)',
    accent: '#a3e635',
  },
  solar_gold: {
    bg: '#0c0804',
    low: '#ef4444',
    mid: '#f59e0b',
    high: '#fef08a',
    wire: 'rgba(255, 230, 0, 0.72)',
    accent: '#ffe600',
  },
};

const VALID_GENRES = new Set<GenreId>(['synthwave', 'ambient_drone', 'acid_techno', 'idm_glitch']);
const VALID_GEOMS = new Set<GeometryMode>(['waterfall', 'spherical', 'torus_ribbon']);
const VALID_PALETTES = new Set<PaletteId>(['cyber_cyan', 'plasma_pink', 'acid_lime', 'solar_gold']);

const WATERFALL_ROWS = 32;
const WATERFALL_BINS = 56;

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function createNoiseBuffer(ctx: AudioContext, durationSec = 0.5): AudioBuffer {
  const sr = Math.max(8000, Math.round(ctx.sampleRate || 44100));
  const len = Math.max(1024, Math.floor(sr * durationSec));
  const buf = ctx.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

const VIS3D_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'vis3dTelemetry',
    columns: 3,
    items: [
      { id: 'bassOut', label: { tr: 'BAS ENERJİ', en: 'BASS' }, value: '0%', tone: 'pink' },
      { id: 'peakOut', label: { tr: 'TEPE FREKANS', en: 'PEAK' }, value: '440 Hz', tone: 'cyan' },
      { id: 'genreOut', label: { tr: 'MOTOR', en: 'SYNTH' }, value: 'SYNTHWAVE', tone: 'yellow' },
    ],
  },
  {
    kind: 'preset',
    id: 'genre',
    label: { tr: 'SENTEZLEYİCİ TÜRÜ', en: 'PROCEDURAL SYNTH ENGINE' },
    activeId: 'synthwave',
    columns: 2,
    options: [
      { id: 'synthwave', label: { tr: 'Synthwave Arp', en: 'Synthwave Arp' } },
      { id: 'ambient_drone', label: { tr: 'Kozmik Drone', en: 'Cosmic Drone' } },
      { id: 'acid_techno', label: { tr: '303 Acid Techno', en: '303 Acid Techno' } },
      { id: 'idm_glitch', label: { tr: 'IDM Glitch FM', en: 'IDM Glitch FM' } },
    ],
  },
  {
    kind: 'select',
    id: 'geometry',
    label: { tr: '3D GEOMETRİ', en: '3D GEOMETRY' },
    value: 'waterfall',
    options: [
      { value: 'waterfall', label: { tr: '3D FFT Şelale Arazisi', en: '3D FFT Waterfall Terrain' } },
      { value: 'spherical', label: { tr: 'Küresel Harmonik Heykel', en: 'Spherical Harmonics Mesh' } },
      { value: 'torus_ribbon', label: { tr: 'Toroidal Frekans Şeridi', en: 'Toroidal Frequency Ribbon' } },
    ],
  },
  {
    kind: 'preset',
    id: 'palette',
    label: { tr: 'RENK PALETİ', en: 'NEON PALETTE' },
    activeId: 'cyber_cyan',
    columns: 2,
    options: [
      { id: 'cyber_cyan', label: { tr: 'Siber Camgöbeği', en: 'Cyber Cyan' } },
      { id: 'plasma_pink', label: { tr: 'Plazma Pembe', en: 'Plasma Pink' } },
      { id: 'acid_lime', label: { tr: 'Asit Limon', en: 'Acid Lime' } },
      { id: 'solar_gold', label: { tr: 'Güneş Altını', en: 'Solar Gold' } },
    ],
  },
  {
    kind: 'slider',
    id: 'reactivity',
    label: { tr: 'SES DUYARLILIĞI', en: 'AUDIO REACTIVITY' },
    min: 0.3,
    max: 2.5,
    step: 0.1,
    value: 1.2,
  },
  {
    kind: 'slider',
    id: 'smoothing',
    label: { tr: 'SPEKTRUM YUMUŞATMA', en: 'FFT SMOOTHING' },
    min: 0.2,
    max: 0.94,
    step: 0.04,
    value: 0.72,
  },
  {
    kind: 'toggle',
    id: 'autoOrbit',
    label: { tr: 'OTOMATİK 3D YÖRÜNGE', en: 'AUTO 3D ORBIT' },
    value: true,
  },
  {
    kind: 'toggle',
    id: 'showLissajous',
    label: { tr: 'LİSSAJOUS FAZ SKOPU', en: 'LISSAJOUS X/Y SCOPE' },
    value: true,
  },
  {
    kind: 'button',
    id: 'toggleAudio',
    label: { tr: '▶ SENTEZLEYİCİYİ BAŞLAT / DURDUR', en: '▶ START / STOP SYNTH LOOP' },
    variant: 'primary',
  },
];

interface SynthBus {
  input: GainNode;
  delay: DelayNode;
  delayFb: GainNode;
  delayWet: GainNode;
  noiseBuffer: AudioBuffer;
}

const audioVisualizer3dPlugin: SandboxPlugin = {
  slug: 'audio-visualizer-3d',
  backend: 'canvas2d',
  hudTitle: { tr: '3D FFT ŞELALE & LİSSAJOUS', en: '3D FFT WATERFALL & LISSAJOUS' },
  tip: {
    tr: '💡 Kamerayı döndürmek için sürükleyin, yakınlaştırmak için kaydırın. Space tuşu dahili synth döngüsünü başlatır.',
    en: '💡 Drag to orbit the 3D sculpture, scroll to zoom. Press Space or click Start to launch the built-in synth engine.',
  },
  accentColor: '#00f0ff',
  controls: VIS3D_CONTROLS,
  cursor: 'grab',
  maxDpr: 2,
  maxDt: 0.05,
  showTransport: true,
  showAudioToggle: true,

  create(host: SandboxHostApi) {
    let width = Math.max(320, host.getSize().width || 800);
    let height = Math.max(240, host.getSize().height || 600);

    let genre: GenreId = 'synthwave';
    let geometry: GeometryMode = 'waterfall';
    let paletteId: PaletteId = 'cyber_cyan';
    let reactivity = 1.2;
    let smoothing = 0.72;
    let autoOrbit = true;
    let showLissajous = true;

    let synthPlaying = false;
    let stepAccum = 0;
    let stepIdx = 0;

    // 3D Orbit Camera
    let yaw = 0.55;
    let pitch = 0.52;
    let camDist = 3.2;
    let dragging = false;

    // Audio & FFT state
    let bus: SynthBus | null = null;
    let busInitPromise: Promise<SynthBus | null> | null = null;
    const rawSpec = new Uint8Array(256);
    const waveBuf = new Float32Array(256);
    const smoothBins = new Float32Array(WATERFALL_BINS);
    const waterfallHistory: Float32Array[] = Array.from(
      { length: WATERFALL_ROWS },
      () => new Float32Array(WATERFALL_BINS)
    );
    let historyPushAccum = 0;

    let bassEnergy = 0;
    let midEnergy = 0;
    let highEnergy = 0;
    let peakHz = 440;
    let lastReadoutTime = 0;

    async function ensureBus(): Promise<SynthBus | null> {
      if (bus) return bus;
      if (busInitPromise) return busInitPromise;
      busInitPromise = (async () => {
        const ctx = await host.audio.unlock();
        busInitPromise = null;
        if (!ctx || !host.audio.masterGain || host.audio.isDisposed) return null;

        const input = host.audio.trackNode(ctx.createGain());
        input.gain.value = 0.85;
        const delay = host.audio.trackNode(ctx.createDelay(1.0));
        delay.delayTime.value = 0.254;
        const delayFb = host.audio.trackNode(ctx.createGain());
        delayFb.gain.value = 0.36;
        const delayWet = host.audio.trackNode(ctx.createGain());
        delayWet.gain.value = 0.32;

        input.connect(host.audio.masterGain);
        input.connect(delay);
        delay.connect(delayFb);
        delayFb.connect(delay);
        delay.connect(delayWet);
        delayWet.connect(host.audio.masterGain);

        bus = { input, delay, delayFb, delayWet, noiseBuffer: createNoiseBuffer(ctx, 0.5) };
        return bus;
      })();
      return busInitPromise;
    }

    function releaseNodes(nodes: AudioNode[]): void {
      for (const n of nodes) {
        host.audio.untrackNode(n);
        try {
          n.disconnect();
        } catch (err) {
          warnOnce('vis3d-disconnect', '3D synth one-shot disconnect failed', err);
        }
      }
    }

    function triggerTone(
      type: OscillatorType,
      hz: number,
      durSec: number,
      gainPeak: number,
      filterStartHz: number,
      filterEndHz: number,
      q = 2.0
    ): void {
      const ctx = host.audio.ctx;
      if (!ctx || !host.audio.isUnlocked || !bus || host.audio.isDisposed) return;
      const now = ctx.currentTime;
      const osc = host.audio.createOscillator(type, host.audio.clampFreq(hz, 24));
      const flt = host.audio.createFilter('lowpass', host.audio.clampFreq(filterStartHz, 80), host.audio.clampQ(q, 16));
      if (!osc || !flt) return;
      const env = host.audio.trackNode(ctx.createGain());
      const owned: AudioNode[] = [osc, flt, env];
      const dur = clampFinite(durSec, 0.04, 2.5, 0.2);

      flt.frequency.setValueAtTime(host.audio.clampFreq(filterStartHz, 80), now);
      flt.frequency.exponentialRampToValueAtTime(host.audio.clampFreq(filterEndHz, 80), now + dur);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(clampFinite(gainPeak, 0.01, 0.4, 0.18), now + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(flt);
      flt.connect(env);
      env.connect(bus.input);
      osc.onended = () => releaseNodes(owned);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    function triggerKick(punch = 150, dur = 0.22): void {
      const ctx = host.audio.ctx;
      if (!ctx || !host.audio.isUnlocked || !bus || host.audio.isDisposed) return;
      const now = ctx.currentTime;
      const osc = host.audio.createOscillator('sine', host.audio.clampFreq(punch, 24));
      if (!osc) return;
      const env = host.audio.trackNode(ctx.createGain());
      const owned: AudioNode[] = [osc, env];
      osc.frequency.setValueAtTime(host.audio.clampFreq(punch, 24), now);
      osc.frequency.exponentialRampToValueAtTime(host.audio.clampFreq(38, 20), now + dur * 0.7);
      env.gain.setValueAtTime(0.42, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(env);
      env.connect(bus.input);
      osc.onended = () => releaseNodes(owned);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    function triggerHat(open = false): void {
      const ctx = host.audio.ctx;
      if (!ctx || !host.audio.isUnlocked || !bus || host.audio.isDisposed) return;
      const now = ctx.currentTime;
      const src = host.audio.trackNode(ctx.createBufferSource());
      src.buffer = bus.noiseBuffer;
      const hp = host.audio.createFilter('highpass', host.audio.clampFreq(7200, 1000), 1.4);
      const env = host.audio.trackNode(ctx.createGain());
      if (!hp) {
        releaseNodes([src, env]);
        return;
      }
      const owned: AudioNode[] = [src, hp, env];
      const dur = open ? 0.16 : 0.045;
      env.gain.setValueAtTime(0.16, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(hp);
      hp.connect(env);
      env.connect(bus.input);
      src.onended = () => releaseNodes(owned);
      src.start(now);
      src.stop(now + dur + 0.02);
    }

    function triggerGenreStep(s: number): void {
      if (!bus || !host.audio.ctx || !host.audio.isUnlocked) return;
      if (genre === 'synthwave') {
        const bassProg = [36, 36, 36, 36, 32, 32, 34, 34]; // C2 -> Ab1 -> Bb1
        const arpNotes = [60, 63, 67, 70, 72, 70, 67, 63, 56, 60, 63, 68, 58, 62, 65, 70];
        if (s % 4 === 0) triggerKick(145, 0.24);
        if (s % 8 === 4) triggerHat(true);
        else if (s % 2 === 1) triggerHat(false);
        const bassMidi = bassProg[Math.floor((s % 32) / 4)];
        if (s % 2 === 0) triggerTone('sawtooth', midiToHz(bassMidi), 0.22, 0.2, 950, 220, 3.0);
        triggerTone('sawtooth', midiToHz(arpNotes[s % arpNotes.length]), 0.16, 0.14, 3800, 700, 2.2);
      } else if (genre === 'ambient_drone') {
        const chord = [45, 52, 57, 60, 64, 67, 72, 76]; // Am9 cosmic shimmer
        if (s % 8 === 0) {
          triggerTone('triangle', midiToHz(chord[0]), 1.8, 0.22, 550, 240, 1.5);
          triggerTone('sine', midiToHz(chord[1] + 12), 1.6, 0.14, 1800, 600, 1.0);
        }
        if (s % 3 === 0) {
          const note = chord[2 + ((s * 5) % (chord.length - 2))];
          triggerTone('sine', midiToHz(note), 0.9, 0.13, 4200, 1200, 1.2);
        }
      } else if (genre === 'acid_techno') {
        const acidLine = [36, 36, 48, 39, 36, 43, 46, 36, 36, 41, 48, 43, 39, 36, 46, 48];
        if (s % 4 === 0) triggerKick(175, 0.2);
        if (s % 4 === 2) triggerHat(true);
        else triggerHat(false);
        const accent = s % 3 === 0;
        const cut = accent ? 5400 : 1800;
        triggerTone('sawtooth', midiToHz(acidLine[s % acidLine.length]), 0.14, 0.22, cut, 260, accent ? 11 : 6);
      } else {
        // idm_glitch
        const scale = [48, 51, 55, 58, 60, 62, 67, 70, 74, 79];
        if (s % 7 === 0 || s % 11 === 0) triggerKick(190, 0.15);
        if (s % 3 === 0 || s % 5 === 0) triggerHat(s % 5 === 0);
        const m = scale[(s * 7 + (s >> 2)) % scale.length];
        triggerTone(s % 2 === 0 ? 'square' : 'triangle', midiToHz(m), 0.11, 0.16, 6200, 900, 4.5);
      }
    }

    function genreStepSec(): number {
      if (genre === 'ambient_drone') return 0.26;
      if (genre === 'acid_techno') return 60 / 132 / 4;
      if (genre === 'idm_glitch') return 60 / 140 / 4;
      return 60 / 118 / 4;
    }

    function toggleAudio(): void {
      synthPlaying = !synthPlaying;
      if (synthPlaying) {
        void ensureBus();
        host.setStatus('LIVE SYNTH', 'lime');
      } else {
        host.setStatus('PREVIEW 3D', 'cyan');
      }
    }

    function project3d(x: number, y: number, z: number): { sx: number; sy: number; depth: number; scale: number } {
      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);

      // Rotate around Y (yaw)
      const rx = x * cy - z * sy;
      const rz = x * sy + z * cy;
      // Rotate around X (pitch)
      const ry = y * cp - rz * sp;
      const rz2 = y * sp + rz * cp;

      const depth = camDist + rz2;
      const fov = Math.min(width, height) * 0.92;
      const scale = fov / Math.max(0.55, depth);
      return {
        sx: width * 0.5 + rx * scale,
        sy: height * 0.54 - ry * scale,
        depth,
        scale,
      };
    }

    host.setStatus('PREVIEW 3D', 'cyan');

    return {
      resize(next) {
        width = Math.max(0, next.width);
        height = Math.max(0, next.height);
      },

      onControl(id, value) {
        switch (id) {
          case 'geometry': {
            const raw = String(value) as GeometryMode;
            if (VALID_GEOMS.has(raw)) geometry = raw;
            break;
          }
          case 'reactivity':
            reactivity = clampFinite(value, 0.3, 2.5, 1.2);
            break;
          case 'smoothing':
            smoothing = clampFinite(value, 0.2, 0.94, 0.72);
            break;
          case 'autoOrbit':
            autoOrbit = Boolean(value);
            break;
          case 'showLissajous':
            showLissajous = Boolean(value);
            break;
        }
      },

      onPreset(controlId, presetId) {
        if (controlId === 'genre' && VALID_GENRES.has(presetId as GenreId)) {
          genre = presetId as GenreId;
          host.setReadout('genreOut', genre.replace('_', ' ').toUpperCase(), 'yellow');
        } else if (controlId === 'palette' && VALID_PALETTES.has(presetId as PaletteId)) {
          paletteId = presetId as PaletteId;
        }
      },

      onAction(id) {
        if (id === 'toggleAudio') toggleAudio();
      },

      onReset() {
        yaw = 0.55;
        pitch = 0.52;
        camDist = 3.2;
        reactivity = 1.2;
        smoothing = 0.72;
        host.setParam('reactivity', reactivity);
        host.setParam('smoothing', smoothing);
      },

      onPointerDown() {
        dragging = true;
      },

      onPointerMove(p: PointerInput) {
        if (!p.down || !dragging) return;
        yaw += clampFinite(p.dx, -80, 80, 0) * 0.008;
        pitch = clampFinite(pitch + clampFinite(p.dy, -80, 80, 0) * 0.006, -0.25, 1.35, 0.52);
      },

      onPointerUp() {
        dragging = false;
      },

      onPointerLeave() {
        dragging = false;
      },

      onWheel(w: WheelInput) {
        camDist = clampFinite(camDist + (w.deltaY > 0 ? 0.22 : -0.22), 1.8, 6.2, 3.2);
      },

      onKeyDown(k: KeyInput) {
        if (k.ctrlKey || k.metaKey || k.altKey) return;
        if (k.repeat) return;
        if (k.code === 'Space') {
          k.preventDefault();
          toggleAudio();
        } else if (k.key === 'm' || k.key === 'M') {
          host.audio.toggleMute();
        }
      },

      update(dt, elapsed) {
        if (autoOrbit && !dragging) {
          yaw += dt * 0.28;
        }

        // Advance built-in procedural synth loop
        if (synthPlaying) {
          const stepDur = genreStepSec();
          stepAccum += dt;
          if (stepAccum >= stepDur) {
            stepAccum -= stepDur;
            triggerGenreStep(stepIdx);
            stepIdx = (stepIdx + 1) % 64;
          }
        }

        // Read live FFT or synthesize preview spectrum when idle/blocked
        const hasAudioSpec = synthPlaying && host.audio.getSpectrum(rawSpec);
        let maxMag = 0;
        let maxBin = 4;
        let sumLow = 0;
        let sumMid = 0;
        let sumHigh = 0;

        for (let i = 0; i < WATERFALL_BINS; i++) {
          let target = 0;
          if (hasAudioSpec) {
            // Logarithmic-ish bin spacing across voice/music spectrum
            const idx = Math.min(rawSpec.length - 1, Math.floor(Math.pow(i / WATERFALL_BINS, 1.45) * 160));
            target = (rawSpec[idx] / 255) * reactivity;
          } else {
            // Sculptural harmonic preview wave
            const u = i / WATERFALL_BINS;
            const beat = Math.pow(0.5 + 0.5 * Math.sin(elapsed * 4.2), 3);
            const ridge1 = Math.exp(-Math.pow((u - 0.14) / 0.12, 2)) * (0.45 + beat * 0.45);
            const ridge2 = Math.exp(-Math.pow((u - (0.48 + Math.sin(elapsed * 0.9) * 0.18)) / 0.14, 2)) * 0.65;
            const ridge3 = Math.exp(-Math.pow((u - (0.78 + Math.cos(elapsed * 1.4) * 0.1)) / 0.1, 2)) * 0.4;
            target = (ridge1 + ridge2 + ridge3) * 0.72 * reactivity;
          }

          smoothBins[i] = smoothBins[i] * smoothing + target * (1 - smoothing);
          const v = Math.min(1.6, smoothBins[i]);
          if (v > maxMag) {
            maxMag = v;
            maxBin = i;
          }
          if (i < 12) sumLow += v;
          else if (i < 34) sumMid += v;
          else sumHigh += v;
        }

        bassEnergy = Math.min(1, sumLow / 12);
        midEnergy = Math.min(1, sumMid / 22);
        highEnergy = Math.min(1, sumHigh / Math.max(1, WATERFALL_BINS - 34));
        peakHz = Math.round(60 + Math.pow(maxBin / WATERFALL_BINS, 1.45) * 8400);

        // Shift 3D Waterfall history rows at ~28 Hz for silky flowing depth
        historyPushAccum += dt;
        if (historyPushAccum >= 0.035) {
          historyPushAccum -= 0.035;
          const recycled = waterfallHistory.pop()!;
          recycled.set(smoothBins);
          waterfallHistory.unshift(recycled);
        }

        if (elapsed - lastReadoutTime >= 0.09) {
          lastReadoutTime = elapsed;
          host.setReadout('bassOut', `${Math.round(bassEnergy * 100)}%`, 'pink');
          host.setReadout('peakOut', `${peakHz} Hz`, 'cyan');
        }
      },

      render(elapsed) {
        const ctx = host.ctx2d;
        if (!ctx || width <= 0 || height <= 0) return;

        const pal = PALETTES[paletteId];
        ctx.fillStyle = pal.bg;
        ctx.fillRect(0, 0, width, height);

        // Subtle radial aura behind 3D sculpture synced to bass
        const auraR = Math.min(width, height) * (0.28 + bassEnergy * 0.18);
        const grad = ctx.createRadialGradient(width * 0.5, height * 0.5, 4, width * 0.5, height * 0.5, auraR);
        grad.addColorStop(0, `${pal.accent}33`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        if (geometry === 'waterfall') {
          // Draw back-to-front for crisp painter's occlusion
          for (let r = WATERFALL_ROWS - 1; r >= 0; r--) {
            const row = waterfallHistory[r];
            const zNorm = (r / (WATERFALL_ROWS - 1)) * 2 - 1; // -1 front .. +1 back
            const z = zNorm * 1.65;
            const fade = 1 - (r / WATERFALL_ROWS) * 0.72;

            ctx.beginPath();
            let firstX = 0;
            let lastX = 0;
            let baseY = 0;

            for (let b = 0; b < WATERFALL_BINS; b++) {
              const xNorm = (b / (WATERFALL_BINS - 1)) * 2 - 1;
              const x = xNorm * 1.9;
              const y = -0.52 + row[b] * 0.92;
              const pt = project3d(x, y, z);
              if (b === 0) {
                ctx.moveTo(pt.sx, pt.sy);
                firstX = pt.sx;
                baseY = project3d(x, -0.55, z).sy;
              } else {
                ctx.lineTo(pt.sx, pt.sy);
              }
              lastX = pt.sx;
            }

            // Fill dark silhouette under ridge to occlude behind rows
            ctx.save();
            ctx.lineTo(lastX, baseY);
            ctx.lineTo(firstX, baseY);
            ctx.closePath();
            ctx.fillStyle = pal.bg;
            ctx.fill();
            ctx.restore();

            ctx.strokeStyle = r < 4 ? pal.high : r < 14 ? pal.mid : pal.low;
            ctx.globalAlpha = fade;
            ctx.lineWidth = r === 0 ? 2.4 : 1.3;
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
        } else if (geometry === 'spherical') {
          // Audio-reactive Spherical Harmonics Geodesic Mesh
          const latSteps = 16;
          const lonSteps = 28;
          const lMode = 3 + Math.floor(midEnergy * 3);
          const mMode = 2 + Math.floor(highEnergy * 3);

          const spherePt = (latI: number, lonI: number) => {
            const theta = (latI / latSteps) * Math.PI;
            const phi = (lonI / lonSteps) * Math.PI * 2;
            const bin = smoothBins[(lonI * 2 + latI) % WATERFALL_BINS];
            const harm =
              Math.sin(theta * lMode + elapsed * 1.6) *
              Math.cos(phi * mMode - elapsed * 1.2) *
              (0.18 + midEnergy * 0.34);
            const r = 0.85 + bassEnergy * 0.28 + bin * 0.32 + harm;
            const x = r * Math.sin(theta) * Math.cos(phi);
            const y = r * Math.cos(theta);
            const z = r * Math.sin(theta) * Math.sin(phi);
            return project3d(x, y, z);
          };

          for (let lat = 1; lat < latSteps; lat++) {
            ctx.beginPath();
            for (let lon = 0; lon <= lonSteps; lon++) {
              const p = spherePt(lat, lon % lonSteps);
              if (lon === 0) ctx.moveTo(p.sx, p.sy);
              else ctx.lineTo(p.sx, p.sy);
            }
            ctx.strokeStyle = lat % 3 === 0 ? pal.high : pal.mid;
            ctx.globalAlpha = 0.72;
            ctx.lineWidth = 1.4;
            ctx.stroke();
          }

          for (let lon = 0; lon < lonSteps; lon += 2) {
            ctx.beginPath();
            for (let lat = 0; lat <= latSteps; lat++) {
              const p = spherePt(lat, lon);
              if (lat === 0) ctx.moveTo(p.sx, p.sy);
              else ctx.lineTo(p.sx, p.sy);
            }
            ctx.strokeStyle = pal.low;
            ctx.globalAlpha = 0.55;
            ctx.lineWidth = 1.1;
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        } else {
          // Toroidal Frequency Ribbon Sculpture
          const rings = 24;
          const segs = 40;
          const R = 1.05 + bassEnergy * 0.22;
          for (let ri = 0; ri < rings; ri++) {
            const u = (ri / rings) * Math.PI * 2;
            const binVal = smoothBins[(ri * 2) % WATERFALL_BINS];
            const tubeR = 0.34 + binVal * 0.38;
            ctx.beginPath();
            for (let si = 0; si <= segs; si++) {
              const v = (si / segs) * Math.PI * 2 + elapsed * 0.7;
              const x = (R + tubeR * Math.cos(v)) * Math.cos(u);
              const y = tubeR * Math.sin(v) + Math.sin(u * 3 + elapsed * 2) * midEnergy * 0.25;
              const z = (R + tubeR * Math.cos(v)) * Math.sin(u);
              const pt = project3d(x, y, z);
              if (si === 0) ctx.moveTo(pt.sx, pt.sy);
              else ctx.lineTo(pt.sx, pt.sy);
            }
            ctx.strokeStyle = ri % 3 === 0 ? pal.high : ri % 2 === 0 ? pal.mid : pal.low;
            ctx.lineWidth = 1.6;
            ctx.globalAlpha = 0.78;
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }

        // Lissajous X/Y Phase Oscilloscope Inset (Bottom-Left)
        if (showLissajous && width >= 280 && height >= 200) {
          const box = Math.min(138, Math.max(92, Math.min(width, height) * 0.24));
          const bx = 14;
          const by = height - box - 14;
          ctx.fillStyle = 'rgba(5, 8, 17, 0.86)';
          ctx.fillRect(bx, by, box, box);
          ctx.strokeStyle = pal.accent;
          ctx.lineWidth = 2;
          ctx.strokeRect(bx, by, box, box);

          const cx = bx + box * 0.5;
          const cy = by + box * 0.5;
          const rad = box * 0.4;
          const hasWave = synthPlaying && host.audio.getWaveform(waveBuf);

          ctx.strokeStyle = pal.high;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          const count = 128;
          for (let i = 0; i < count; i++) {
            let lx: number;
            let ly: number;
            if (hasWave) {
              lx = waveBuf[i];
              ly = waveBuf[(i + 24) % waveBuf.length];
            } else {
              const t = (i / count) * Math.PI * 2;
              lx = Math.sin(t * 3 + elapsed * 2.2) * (0.45 + bassEnergy * 0.45);
              ly = Math.sin(t * 2 + elapsed * 1.5) * (0.45 + midEnergy * 0.45);
            }
            const px = cx + lx * rad;
            const py = cy + ly * rad;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          ctx.fillStyle = pal.accent;
          ctx.font = '900 9px "JetBrains Mono", monospace';
          ctx.textAlign = 'left';
          ctx.fillText('LISSAJOUS X/Y', bx + 6, by + 13);
        }

        // Top-Left minimal status badge
        ctx.fillStyle = pal.accent;
        ctx.font = '900 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(
          `${geometry.toUpperCase()} // ${synthPlaying ? genre.toUpperCase() : 'PREVIEW MODE (SPACE TO PLAY)'}`,
          14,
          22
        );
      },

      dispose() {
        synthPlaying = false;
        bus = null;
        busInitPromise = null;
      },
    };
  },
};

export default audioVisualizer3dPlugin;
