/**
 * Greenroom Audio Lab — Euclidean Polyrhythm Wheel (Bjorklund E(k, n)).
 * Ground-up WebAudio DSP + Canvas2D geometric polyrhythmic sequencer built on the Greenroom Engine:
 * - Authentic Bjorklund algorithm distributing k pulses evenly across n steps with rotation offset
 * - 4 independent concentric polygon rings (Kick/Sub, Snare/Rim, FM Perc/Clave, Hi-Hat/Shaker)
 * - 3 synth voice kits (Analog 808/909, Melodic Pentatonic FM, Industrial Metal) + 6 world rhythm presets
 * - Direct canvas interaction: click ring to select, drag to rotate offset, wheel to edit pulses/steps
 * - Strict WebAudio hygiene: Nyquist clamping, O(1) one-shot untrackNode cleanup, zero silent catches
 */

import { clampFinite, warnOnce } from '../engine/diagnostics.ts';
import type { ControlSpec, KeyInput, PointerInput, SandboxHostApi, SandboxPlugin, WheelInput } from '../engine/types.ts';

type VoiceKit = 'analog' | 'fm_melodic' | 'industrial';
type RhythmPresetId = 'tresillo' | 'bossa' | 'aksak' | 'west_africa' | 'techno' | 'ambient_fm';

interface RingState {
  id: number;
  name: string;
  color: string;
  steps: number;
  pulses: number;
  rotation: number;
  muted: boolean;
  pattern: boolean[];
  lastStep: number;
  flash: number;
}

interface HitRipple {
  radius: number;
  angle: number;
  color: string;
  alpha: number;
}

const VALID_KITS = new Set<VoiceKit>(['analog', 'fm_melodic', 'industrial']);

const RING_COLORS = ['#ff2a85', '#ffe600', '#00f0ff', '#a3e635'] as const;
const RING_NAMES = ['KICK', 'SNARE', 'PERC', 'HIHAT'] as const;

interface RhythmPreset {
  bpm: number;
  kit: VoiceKit;
  rings: readonly [
    { n: number; k: number; r: number },
    { n: number; k: number; r: number },
    { n: number; k: number; r: number },
    { n: number; k: number; r: number },
  ];
}

const RHYTHM_PRESETS: Record<RhythmPresetId, RhythmPreset> = {
  tresillo: {
    bpm: 116,
    kit: 'analog',
    rings: [
      { n: 8, k: 3, r: 0 },
      { n: 8, k: 5, r: 1 },
      { n: 16, k: 5, r: 2 },
      { n: 16, k: 7, r: 0 },
    ],
  },
  bossa: {
    bpm: 122,
    kit: 'analog',
    rings: [
      { n: 16, k: 5, r: 0 },
      { n: 16, k: 3, r: 4 },
      { n: 16, k: 7, r: 2 },
      { n: 16, k: 11, r: 0 },
    ],
  },
  aksak: {
    bpm: 128,
    kit: 'analog',
    rings: [
      { n: 9, k: 4, r: 0 },
      { n: 9, k: 5, r: 2 },
      { n: 12, k: 7, r: 1 },
      { n: 18, k: 9, r: 0 },
    ],
  },
  west_africa: {
    bpm: 118,
    kit: 'analog',
    rings: [
      { n: 8, k: 3, r: 0 },
      { n: 12, k: 5, r: 2 },
      { n: 12, k: 7, r: 0 },
      { n: 16, k: 11, r: 1 },
    ],
  },
  techno: {
    bpm: 132,
    kit: 'industrial',
    rings: [
      { n: 16, k: 4, r: 0 },
      { n: 16, k: 2, r: 4 },
      { n: 16, k: 7, r: 2 },
      { n: 16, k: 13, r: 1 },
    ],
  },
  ambient_fm: {
    bpm: 96,
    kit: 'fm_melodic',
    rings: [
      { n: 7, k: 3, r: 0 },
      { n: 11, k: 5, r: 1 },
      { n: 9, k: 4, r: 2 },
      { n: 13, k: 7, r: 0 },
    ],
  },
};

/** Authentic Bjorklund algorithm E(k, n) with rotation offset r. */
function computeBjorklund(kRaw: number, nRaw: number, rotRaw: number): boolean[] {
  const n = Math.max(1, Math.min(24, Math.round(nRaw)));
  const k = Math.max(0, Math.min(n, Math.round(kRaw)));
  if (k === 0) return new Array<boolean>(n).fill(false);
  if (k === n) return new Array<boolean>(n).fill(true);

  let groups: number[][] = [];
  let remainders: number[][] = [];
  for (let i = 0; i < k; i++) groups.push([1]);
  for (let i = 0; i < n - k; i++) remainders.push([0]);

  while (remainders.length > 1) {
    const minLen = Math.min(groups.length, remainders.length);
    const nextGroups: number[][] = [];
    for (let i = 0; i < minLen; i++) {
      nextGroups.push([...groups[i], ...remainders[i]]);
    }
    const leftover = groups.length > minLen ? groups.slice(minLen) : remainders.slice(minLen);
    groups = nextGroups;
    remainders = leftover;
  }

  const flat: number[] = [];
  for (const g of groups) flat.push(...g);
  for (const r of remainders) flat.push(...r);

  const rot = ((Math.round(rotRaw) % n) + n) % n;
  const out = new Array<boolean>(n);
  for (let i = 0; i < n; i++) {
    out[(i + rot) % n] = flat[i] === 1;
  }
  return out;
}

function createNoiseBuffer(ctx: AudioContext, durationSec = 0.6): AudioBuffer {
  const sr = Math.max(8000, Math.round(ctx.sampleRate || 44100));
  const len = Math.max(1024, Math.floor(sr * durationSec));
  const buf = ctx.createBuffer(1, len, sr);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buf;
}

const EUCLIDEAN_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'eucTelemetry',
    columns: 3,
    items: [
      { id: 'bpmVal', label: { tr: 'TEMPO', en: 'BPM' }, value: '116', tone: 'cyan' },
      { id: 'ringVal', label: { tr: 'HALKA', en: 'RING' }, value: 'R1 KICK', tone: 'pink' },
      { id: 'eucVal', label: { tr: 'FORMÜL', en: 'PATTERN' }, value: 'E(3,8)', tone: 'lime' },
    ],
  },
  {
    kind: 'preset',
    id: 'worldRhythm',
    label: { tr: 'DÜNYA RİTİMLERİ', en: 'WORLD RHYTHMS' },
    activeId: 'tresillo',
    columns: 2,
    options: [
      { id: 'tresillo', label: { tr: 'Küba Tresillo', en: 'Cuban Tresillo' } },
      { id: 'bossa', label: { tr: 'Bossa Nova', en: 'Bossa Nova' } },
      { id: 'aksak', label: { tr: 'Türk Aksak 9/8', en: 'Turkish Aksak 9/8' } },
      { id: 'west_africa', label: { tr: 'Batı Afrika', en: 'West Africa' } },
      { id: 'techno', label: { tr: 'Endüstriyel 4/4', en: 'Industrial 4/4' } },
      { id: 'ambient_fm', label: { tr: 'Armonik FM', en: 'Harmonic FM' } },
    ],
  },
  {
    kind: 'select',
    id: 'activeRing',
    label: { tr: 'SEÇİLİ HALKA', en: 'SELECTED RING' },
    value: '0',
    options: [
      { value: '0', label: { tr: 'Halka 1 — Kick / Bas', en: 'Ring 1 — Kick / Sub' } },
      { value: '1', label: { tr: 'Halka 2 — Trampet / Rim', en: 'Ring 2 — Snare / Rim' } },
      { value: '2', label: { tr: 'Halka 3 — FM Perküsyon', en: 'Ring 3 — FM Perc / Bell' } },
      { value: '3', label: { tr: 'Halka 4 — Hi-Hat / Zil', en: 'Ring 4 — Hi-Hat / Shaker' } },
    ],
  },
  {
    kind: 'slider',
    id: 'steps',
    label: { tr: 'ADIM SAYISI (n)', en: 'STEPS (n)' },
    min: 2,
    max: 24,
    step: 1,
    value: 8,
  },
  {
    kind: 'slider',
    id: 'pulses',
    label: { tr: 'VURUŞ SAYISI (k)', en: 'PULSES (k)' },
    min: 0,
    max: 24,
    step: 1,
    value: 3,
  },
  {
    kind: 'slider',
    id: 'rotation',
    label: { tr: 'DÖNDÜRME OFSETİ (r)', en: 'ROTATION OFFSET (r)' },
    min: 0,
    max: 23,
    step: 1,
    value: 0,
  },
  {
    kind: 'slider',
    id: 'bpm',
    label: { tr: 'TEMPO (BPM)', en: 'TEMPO (BPM)' },
    min: 50,
    max: 200,
    step: 2,
    value: 116,
    unit: 'BPM',
  },
  {
    kind: 'slider',
    id: 'swing',
    label: { tr: 'SWING / GROOVE', en: 'SWING / GROOVE' },
    min: 0,
    max: 0.42,
    step: 0.02,
    value: 0.06,
  },
  {
    kind: 'select',
    id: 'voiceKit',
    label: { tr: 'SES KİTİ', en: 'SYNTH VOICE KIT' },
    value: 'analog',
    options: [
      { value: 'analog', label: { tr: 'Analog 808/909', en: 'Analog 808/909' } },
      { value: 'fm_melodic', label: { tr: 'Pentatonik FM Çan', en: 'Pentatonic FM Bells' } },
      { value: 'industrial', label: { tr: 'Endüstriyel Metal', en: 'Industrial Metal' } },
    ],
  },
  {
    kind: 'toggle',
    id: 'ringMuted',
    label: { tr: 'SEÇİLİ HALKAYI SUSTUR', en: 'MUTE SELECTED RING' },
    value: false,
  },
  {
    kind: 'button',
    id: 'togglePlay',
    label: { tr: '▶ BAŞLAT / DURDUR (SPACE)', en: '▶ START / STOP (SPACE)' },
    variant: 'primary',
  },
  {
    kind: 'button',
    id: 'randomize',
    label: { tr: '🎲 RASTGELE POLİRİTİM', en: '🎲 RANDOM POLYRHYTHM' },
    variant: 'accent',
  },
];

const PENTATONIC_HZ = [130.81, 146.83, 164.81, 196.0, 220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 659.25] as const;

const euclideanPlugin: SandboxPlugin = {
  slug: 'euclidean-rhythms',
  backend: 'canvas2d',
  hudTitle: { tr: 'ÖKLİD POLİRİTİM ÇARKI', en: 'EUCLIDEAN POLYRHYTHM WHEEL' },
  tip: {
    tr: '💡 Halkalara tıklayarak seçin, sürükleyerek döndürün, fare tekerleğiyle vuruş (k) veya Shift+Tekerlek ile adım (n) değiştirin.',
    en: '💡 Click rings to select, drag around a ring to rotate, scroll wheel for pulses (k) or Shift+Wheel for steps (n).',
  },
  accentColor: '#a3e635',
  controls: EUCLIDEAN_CONTROLS,
  cursor: 'pointer',
  maxDpr: 2,
  maxDt: 0.05,
  showTransport: true,
  showAudioToggle: true,

  create(host: SandboxHostApi) {
    let width = Math.max(320, host.getSize().width || 800);
    let height = Math.max(240, host.getSize().height || 600);

    let bpm = 116;
    let swing = 0.06;
    let voiceKit: VoiceKit = 'analog';
    let selectedRing = 0;
    let playing = false;
    let cyclePhase = 0; // [0..1) per 4-beat bar
    let lastReadoutTime = 0;

    let noiseBuffer: AudioBuffer | null = null;
    let dragRingIdx: number | null = null;
    let dragStartAngle = 0;
    let dragStartRot = 0;

    const ripples: HitRipple[] = [];
    const waveBuf = new Float32Array(128);

    const rings: RingState[] = Array.from({ length: 4 }, (_, i) => ({
      id: i,
      name: RING_NAMES[i],
      color: RING_COLORS[i],
      steps: 8,
      pulses: 3,
      rotation: 0,
      muted: false,
      pattern: computeBjorklund(3, 8, 0),
      lastStep: -1,
      flash: 0,
    }));

    function rebuildRing(r: RingState): void {
      r.steps = Math.max(2, Math.min(24, Math.round(r.steps)));
      r.pulses = Math.max(0, Math.min(r.steps, Math.round(r.pulses)));
      r.rotation = ((Math.round(r.rotation) % r.steps) + r.steps) % r.steps;
      r.pattern = computeBjorklund(r.pulses, r.steps, r.rotation);
    }

    function syncHudToSelectedRing(): void {
      const r = rings[selectedRing];
      if (!r) return;
      host.setParam('activeRing', String(selectedRing));
      host.setParam('steps', r.steps);
      host.setParam('pulses', r.pulses);
      host.setParam('rotation', r.rotation);
      host.setParam('ringMuted', r.muted);
      updateReadouts();
    }

    function updateReadouts(): void {
      const r = rings[selectedRing];
      host.setReadout('bpmVal', `${Math.round(bpm)}`, 'cyan');
      host.setReadout('ringVal', `R${selectedRing + 1} ${r.name}`, 'pink');
      host.setReadout('eucVal', `E(${r.pulses},${r.steps})+${r.rotation}`, 'lime');
    }

    function loadPreset(id: RhythmPresetId): void {
      const p = RHYTHM_PRESETS[id];
      if (!p) return;
      bpm = p.bpm;
      voiceKit = p.kit;
      host.setParam('bpm', bpm);
      host.setParam('voiceKit', voiceKit);
      host.setActivePreset('worldRhythm', id);
      for (let i = 0; i < 4; i++) {
        rings[i].steps = p.rings[i].n;
        rings[i].pulses = p.rings[i].k;
        rings[i].rotation = p.rings[i].r;
        rings[i].muted = false;
        rings[i].lastStep = -1;
        rebuildRing(rings[i]);
      }
      cyclePhase = 0;
      syncHudToSelectedRing();
    }

    function randomizePolyrhythm(): void {
      const stepChoices = [6, 7, 8, 9, 10, 12, 13, 16];
      for (let i = 0; i < 4; i++) {
        const n = stepChoices[Math.floor(Math.random() * stepChoices.length)];
        const k = Math.max(1, Math.min(n - 1, Math.floor(2 + Math.random() * (n * 0.65))));
        const rot = Math.floor(Math.random() * n);
        rings[i].steps = n;
        rings[i].pulses = k;
        rings[i].rotation = rot;
        rebuildRing(rings[i]);
      }
      syncHudToSelectedRing();
    }

    async function ensureAudio(): Promise<AudioContext | null> {
      const ctx = await host.audio.unlock();
      if (!ctx || host.audio.isDisposed) return null;
      if (!noiseBuffer) {
        noiseBuffer = createNoiseBuffer(ctx, 0.5);
      }
      return ctx;
    }

    function releaseVoice(nodes: AudioNode[]): void {
      for (const n of nodes) {
        host.audio.untrackNode(n);
        try {
          n.disconnect();
        } catch (err) {
          warnOnce('euc-disconnect', 'Euclidean voice node disconnect failed', err);
        }
      }
    }

    function triggerRingVoice(ringIdx: number, stepIdx: number): void {
      const ctx = host.audio.ctx;
      if (!ctx || !host.audio.isUnlocked || !host.audio.masterGain || host.audio.isDisposed) return;
      const now = ctx.currentTime;

      if (voiceKit === 'fm_melodic') {
        const baseIdx = ringIdx * 2 + (stepIdx % 5);
        const carrierHz = host.audio.clampFreq(PENTATONIC_HZ[baseIdx % PENTATONIC_HZ.length] * (ringIdx === 0 ? 0.5 : 1), 30);
        const modHz = host.audio.clampFreq(carrierHz * (ringIdx % 2 === 0 ? 2.0 : 3.0), 30);

        const carrier = host.audio.createOscillator('sine', carrierHz);
        const mod = host.audio.createOscillator('sine', modHz);
        if (!carrier || !mod) return;
        const modGain = host.audio.trackNode(ctx.createGain());
        const env = host.audio.trackNode(ctx.createGain());
        const owned: AudioNode[] = [carrier, mod, modGain, env];

        const dur = ringIdx === 0 ? 0.42 : 0.24;
        modGain.gain.setValueAtTime(carrierHz * 1.8, now);
        modGain.gain.exponentialRampToValueAtTime(4, now + dur * 0.8);

        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(0.24, now + 0.006);
        env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        mod.connect(modGain);
        modGain.connect(carrier.frequency);
        carrier.connect(env);
        env.connect(host.audio.masterGain);

        carrier.onended = () => releaseVoice(owned);
        carrier.start(now);
        mod.start(now);
        carrier.stop(now + dur + 0.02);
        mod.stop(now + dur + 0.02);
        return;
      }

      const isInd = voiceKit === 'industrial';

      if (ringIdx === 0) {
        // Kick / Sub
        const osc = host.audio.createOscillator(isInd ? 'triangle' : 'sine', isInd ? 170 : 145);
        if (!osc) return;
        const env = host.audio.trackNode(ctx.createGain());
        const owned: AudioNode[] = [osc, env];
        const dur = 0.24;

        osc.frequency.setValueAtTime(host.audio.clampFreq(isInd ? 170 : 145, 25), now);
        osc.frequency.exponentialRampToValueAtTime(host.audio.clampFreq(isInd ? 42 : 36, 20), now + dur * 0.75);

        env.gain.setValueAtTime(0.45, now);
        env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        osc.connect(env);
        env.connect(host.audio.masterGain);
        osc.onended = () => releaseVoice(owned);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      } else if (ringIdx === 1) {
        // Snare / Rim (noise burst + crisp body)
        if (!noiseBuffer) noiseBuffer = createNoiseBuffer(ctx, 0.5);
        const src = host.audio.trackNode(ctx.createBufferSource());
        src.buffer = noiseBuffer;
        const bp = host.audio.createFilter('bandpass', isInd ? 1600 : 2100, isInd ? 2.4 : 1.1);
        const env = host.audio.trackNode(ctx.createGain());
        const body = host.audio.createOscillator('triangle', isInd ? 240 : 190);
        const bodyEnv = host.audio.trackNode(ctx.createGain());
        if (!bp || !body) {
          releaseVoice([src, env, bodyEnv]);
          return;
        }
        const owned: AudioNode[] = [src, bp, env, body, bodyEnv];
        const dur = 0.16;

        env.gain.setValueAtTime(0.28, now);
        env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        body.frequency.setValueAtTime(host.audio.clampFreq(isInd ? 240 : 190, 30), now);
        body.frequency.exponentialRampToValueAtTime(host.audio.clampFreq(90, 30), now + 0.09);
        bodyEnv.gain.setValueAtTime(0.22, now);
        bodyEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);

        src.connect(bp);
        bp.connect(env);
        env.connect(host.audio.masterGain);
        body.connect(bodyEnv);
        bodyEnv.connect(host.audio.masterGain);

        src.onended = () => releaseVoice(owned);
        src.start(now);
        body.start(now);
        src.stop(now + dur + 0.02);
        body.stop(now + 0.11);
      } else if (ringIdx === 2) {
        // Clave / FM Woodblock / Industrial Clang
        const base = isInd ? 620 : 540 + (stepIdx % 3) * 110;
        const carrier = host.audio.createOscillator(isInd ? 'sawtooth' : 'sine', host.audio.clampFreq(base, 40));
        const mod = host.audio.createOscillator('sine', host.audio.clampFreq(base * (isInd ? 2.71 : 1.5), 40));
        if (!carrier || !mod) return;
        const modGain = host.audio.trackNode(ctx.createGain());
        const env = host.audio.trackNode(ctx.createGain());
        const owned: AudioNode[] = [carrier, mod, modGain, env];
        const dur = isInd ? 0.14 : 0.11;

        modGain.gain.setValueAtTime(base * (isInd ? 2.5 : 0.9), now);
        modGain.gain.exponentialRampToValueAtTime(5, now + dur);
        env.gain.setValueAtTime(0.24, now);
        env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        mod.connect(modGain);
        modGain.connect(carrier.frequency);
        carrier.connect(env);
        env.connect(host.audio.masterGain);

        carrier.onended = () => releaseVoice(owned);
        carrier.start(now);
        mod.start(now);
        carrier.stop(now + dur + 0.02);
        mod.stop(now + dur + 0.02);
      } else {
        // Hi-Hat / Shaker
        if (!noiseBuffer) noiseBuffer = createNoiseBuffer(ctx, 0.5);
        const src = host.audio.trackNode(ctx.createBufferSource());
        src.buffer = noiseBuffer;
        const hp = host.audio.createFilter('highpass', isInd ? 6200 : 7800, 1.4);
        const env = host.audio.trackNode(ctx.createGain());
        if (!hp) {
          releaseVoice([src, env]);
          return;
        }
        const owned: AudioNode[] = [src, hp, env];
        const dur = stepIdx % 4 === 0 ? 0.09 : 0.045;
        env.gain.setValueAtTime(0.22, now);
        env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        src.connect(hp);
        hp.connect(env);
        env.connect(host.audio.masterGain);

        src.onended = () => releaseVoice(owned);
        src.start(now);
        src.stop(now + dur + 0.02);
      }
    }

    function getGeometry() {
      const cx = width * 0.5;
      const cy = height * 0.5;
      const maxR = Math.max(48, Math.min(width, height) * 0.43);
      const minR = maxR * 0.28;
      const radii = [
        minR,
        minR + (maxR - minR) * 0.34,
        minR + (maxR - minR) * 0.67,
        maxR,
      ];
      return { cx, cy, maxR, minR, radii };
    }

    function pickRingAt(x: number, y: number): number | null {
      const g = getGeometry();
      const dist = Math.hypot(x - g.cx, y - g.cy);
      if (dist < g.minR * 0.5 || dist > g.maxR + 28) return null;
      let best = 0;
      let bestErr = Infinity;
      for (let i = 0; i < 4; i++) {
        const err = Math.abs(dist - g.radii[i]);
        if (err < bestErr) {
          bestErr = err;
          best = i;
        }
      }
      return best;
    }

    function togglePlay(): void {
      playing = !playing;
      if (playing) {
        void ensureAudio();
        host.setStatus('PLAYING', 'lime');
      } else {
        host.setStatus('STOPPED', 'cyan');
      }
    }

    loadPreset('tresillo');
    host.setStatus('STANDBY', 'cyan');

    return {
      resize(next) {
        width = Math.max(0, next.width);
        height = Math.max(0, next.height);
      },

      onControl(id, value) {
        const r = rings[selectedRing];
        switch (id) {
          case 'activeRing': {
            const idx = Math.round(clampFinite(value, 0, 3, 0));
            selectedRing = idx;
            syncHudToSelectedRing();
            break;
          }
          case 'steps':
            r.steps = Math.round(clampFinite(value, 2, 24, 8));
            rebuildRing(r);
            syncHudToSelectedRing();
            break;
          case 'pulses':
            r.pulses = Math.round(clampFinite(value, 0, r.steps, 3));
            rebuildRing(r);
            syncHudToSelectedRing();
            break;
          case 'rotation':
            r.rotation = Math.round(clampFinite(value, 0, Math.max(0, r.steps - 1), 0));
            rebuildRing(r);
            updateReadouts();
            break;
          case 'bpm':
            bpm = clampFinite(value, 50, 200, 116);
            updateReadouts();
            break;
          case 'swing':
            swing = clampFinite(value, 0, 0.42, 0.06);
            break;
          case 'voiceKit': {
            const raw = String(value) as VoiceKit;
            if (VALID_KITS.has(raw)) voiceKit = raw;
            break;
          }
          case 'ringMuted':
            r.muted = Boolean(value);
            break;
        }
      },

      onPreset(controlId, presetId) {
        if (controlId === 'worldRhythm' && Object.prototype.hasOwnProperty.call(RHYTHM_PRESETS, presetId)) {
          loadPreset(presetId as RhythmPresetId);
        }
      },

      onAction(id) {
        if (id === 'togglePlay') {
          togglePlay();
        } else if (id === 'randomize') {
          randomizePolyrhythm();
        }
      },

      onReset() {
        loadPreset('tresillo');
      },

      onPointerDown(p: PointerInput) {
        if (width <= 0 || height <= 0) return;
        void ensureAudio();
        const g = getGeometry();
        const dist = Math.hypot(p.x - g.cx, p.y - g.cy);
        if (dist < g.minR * 0.55) {
          togglePlay();
          return;
        }
        const hit = pickRingAt(p.x, p.y);
        if (hit !== null) {
          selectedRing = hit;
          dragRingIdx = hit;
          dragStartAngle = Math.atan2(p.y - g.cy, p.x - g.cx);
          dragStartRot = rings[hit].rotation;
          syncHudToSelectedRing();
          if (!playing) {
            togglePlay();
          }
        }
      },

      onPointerMove(p: PointerInput) {
        if (!p.down || dragRingIdx === null || width <= 0 || height <= 0) return;
        const g = getGeometry();
        const r = rings[dragRingIdx];
        const ang = Math.atan2(p.y - g.cy, p.x - g.cx);
        let delta = ang - dragStartAngle;
        while (delta > Math.PI) delta -= Math.PI * 2;
        while (delta < -Math.PI) delta += Math.PI * 2;
        const stepShift = Math.round((delta / (Math.PI * 2)) * r.steps);
        const nextRot = ((dragStartRot + stepShift) % r.steps + r.steps) % r.steps;
        if (nextRot !== r.rotation) {
          r.rotation = nextRot;
          rebuildRing(r);
          host.setParam('rotation', r.rotation);
          updateReadouts();
        }
      },

      onPointerUp() {
        dragRingIdx = null;
      },

      onPointerLeave() {
        dragRingIdx = null;
      },

      onWheel(w: WheelInput) {
        if (width <= 0 || height <= 0) return;
        const hit = pickRingAt(w.x, w.y) ?? selectedRing;
        selectedRing = hit;
        const r = rings[hit];
        const dir = w.deltaY < 0 ? 1 : -1;
        if (w.shiftKey) {
          r.steps = Math.max(2, Math.min(24, r.steps + dir));
        } else {
          r.pulses = Math.max(0, Math.min(r.steps, r.pulses + dir));
        }
        rebuildRing(r);
        syncHudToSelectedRing();
      },

      onKeyDown(k: KeyInput) {
        if (k.ctrlKey || k.metaKey || k.altKey) return;
        if (k.repeat) return;
        if (k.code === 'Space') {
          k.preventDefault();
          togglePlay();
        } else if (k.key === 'm' || k.key === 'M') {
          host.audio.toggleMute();
        } else if (k.key >= '1' && k.key <= '4') {
          selectedRing = Number(k.key) - 1;
          syncHudToSelectedRing();
        }
      },

      update(dt, elapsed) {
        for (const r of rings) {
          r.flash = Math.max(0, r.flash - dt * 5.2);
        }
        for (let i = ripples.length - 1; i >= 0; i--) {
          ripples[i].alpha -= dt * 2.4;
          if (ripples[i].alpha <= 0) ripples.splice(i, 1);
        }

        if (playing) {
          const barSec = (60 / bpm) * 4;
          cyclePhase = (cyclePhase + dt / Math.max(0.25, barSec)) % 1;

          // Apply gentle groove swing warp onto sub-beat phase
          const subCycles = 8;
          const swungPhase =
            (cyclePhase + (swing * 0.045) * Math.sin(cyclePhase * Math.PI * 2 * subCycles) + 1) % 1;

          const g = getGeometry();
          for (let i = 0; i < 4; i++) {
            const r = rings[i];
            const step = Math.floor(swungPhase * r.steps) % r.steps;
            if (step !== r.lastStep) {
              r.lastStep = step;
              if (!r.muted && r.pattern[step]) {
                r.flash = 1;
                triggerRingVoice(i, step);
                const angle = (step / r.steps) * Math.PI * 2 - Math.PI * 0.5;
                ripples.push({ radius: g.radii[i], angle, color: r.color, alpha: 1 });
                if (ripples.length > 32) ripples.shift();
              }
            }
          }
        }

        if (elapsed - lastReadoutTime >= 0.12) {
          lastReadoutTime = elapsed;
          updateReadouts();
        }
      },

      render(elapsed) {
        const ctx = host.ctx2d;
        if (!ctx || width <= 0 || height <= 0) return;

        ctx.fillStyle = '#07090d';
        ctx.fillRect(0, 0, width, height);

        const g = getGeometry();

        // Subtle polar radar grid
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.lineWidth = 1;
        for (let s = 0; s < 12; s++) {
          const a = (s / 12) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(g.cx, g.cy);
          ctx.lineTo(g.cx + Math.cos(a) * (g.maxR + 18), g.cy + Math.sin(a) * (g.maxR + 18));
          ctx.stroke();
        }

        // Draw each concentric Euclidean ring & inscribed polygon
        for (let i = 0; i < 4; i++) {
          const r = rings[i];
          const rad = g.radii[i];
          const isSel = i === selectedRing;

          // Track circle
          ctx.save();
          ctx.strokeStyle = isSel ? r.color : 'rgba(255,255,255,0.16)';
          ctx.lineWidth = isSel ? 2.5 : 1.2;
          if (isSel) ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.arc(g.cx, g.cy, rad, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          // Inscribed Euclidean polygon connecting active pulse vertices
          const activePts: Array<{ x: number; y: number }> = [];
          for (let s = 0; s < r.steps; s++) {
            if (!r.pattern[s]) continue;
            const a = (s / r.steps) * Math.PI * 2 - Math.PI * 0.5;
            activePts.push({ x: g.cx + Math.cos(a) * rad, y: g.cy + Math.sin(a) * rad });
          }

          if (activePts.length >= 2) {
            ctx.save();
            ctx.strokeStyle = r.color;
            ctx.fillStyle = r.color;
            ctx.globalAlpha = r.muted ? 0.12 : 0.14 + r.flash * 0.25;
            ctx.beginPath();
            ctx.moveTo(activePts[0].x, activePts[0].y);
            for (let p = 1; p < activePts.length; p++) ctx.lineTo(activePts[p].x, activePts[p].y);
            ctx.closePath();
            ctx.fill();
            ctx.globalAlpha = r.muted ? 0.22 : 0.72 + r.flash * 0.28;
            ctx.lineWidth = 2 + r.flash * 1.5;
            ctx.stroke();
            ctx.restore();
          }

          // Step nodes along ring
          for (let s = 0; s < r.steps; s++) {
            const a = (s / r.steps) * Math.PI * 2 - Math.PI * 0.5;
            const nx = g.cx + Math.cos(a) * rad;
            const ny = g.cy + Math.sin(a) * rad;
            const isPulse = r.pattern[s];
            const isCurrent = playing && s === r.lastStep;

            ctx.beginPath();
            ctx.arc(nx, ny, isPulse ? (isCurrent ? 7.5 : 5.5) : 3, 0, Math.PI * 2);
            ctx.fillStyle = isCurrent && isPulse
              ? '#ffffff'
              : isPulse
                ? r.muted
                  ? 'rgba(255,255,255,0.25)'
                  : r.color
                : 'rgba(255,255,255,0.22)';
            ctx.fill();
            if (isPulse) {
              ctx.strokeStyle = '#07090d';
              ctx.lineWidth = 1.5;
              ctx.stroke();
            }
          }
        }

        // Expanding hit ripples
        for (const rp of ripples) {
          const rx = g.cx + Math.cos(rp.angle) * rp.radius;
          const ry = g.cy + Math.sin(rp.angle) * rp.radius;
          ctx.strokeStyle = rp.color;
          ctx.globalAlpha = Math.max(0, rp.alpha * 0.8);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(rx, ry, 8 + (1 - rp.alpha) * 26, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Master rotating phase needle
        const needleAngle = cyclePhase * Math.PI * 2 - Math.PI * 0.5;
        ctx.strokeStyle = playing ? '#ffe600' : 'rgba(255, 230, 0, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(g.cx, g.cy);
        ctx.lineTo(g.cx + Math.cos(needleAngle) * (g.maxR + 14), g.cy + Math.sin(needleAngle) * (g.maxR + 14));
        ctx.stroke();

        // Center Hub: Play/Stop button + miniature live oscilloscope ring
        const hubR = Math.max(24, g.minR * 0.52);
        ctx.fillStyle = '#0e121a';
        ctx.beginPath();
        ctx.arc(g.cx, g.cy, hubR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = playing ? '#a3e635' : '#ffe600';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        const hasWave = host.audio.getWaveform(waveBuf);
        if (hasWave) {
          ctx.strokeStyle = '#00f0ff';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          for (let i = 0; i < waveBuf.length; i++) {
            const a = (i / waveBuf.length) * Math.PI * 2;
            const wr = hubR * (0.72 + waveBuf[i] * 0.25);
            const wx = g.cx + Math.cos(a) * wr;
            const wy = g.cy + Math.sin(a) * wr;
            if (i === 0) ctx.moveTo(wx, wy);
            else ctx.lineTo(wx, wy);
          }
          ctx.closePath();
          ctx.stroke();
        }

        ctx.fillStyle = playing ? '#a3e635' : '#ffe600';
        ctx.font = '900 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(playing ? '■ STOP' : '▶ PLAY', g.cx, g.cy + 4);

        // Corner legend for all 4 rings
        ctx.textAlign = 'left';
        ctx.font = '800 10px "JetBrains Mono", monospace';
        for (let i = 0; i < 4; i++) {
          const r = rings[i];
          const ly = 20 + i * 16;
          ctx.fillStyle = i === selectedRing ? r.color : 'rgba(255,255,255,0.55)';
          const marker = i === selectedRing ? '▶ ' : '  ';
          const muteTxt = r.muted ? ' [M]' : '';
          ctx.fillText(`${marker}R${i + 1} ${r.name}: E(${r.pulses},${r.steps})+${r.rotation}${muteTxt}`, 12, ly);
        }

        // Subtle pulse indicator if idle
        if (!playing) {
          ctx.fillStyle = `rgba(255, 230, 0, ${(0.55 + Math.sin(elapsed * 4) * 0.25).toFixed(2)})`;
          ctx.textAlign = 'center';
          ctx.font = '900 11px "JetBrains Mono", monospace';
          ctx.fillText(
            host.locale === 'en' ? 'CLICK CENTER OR PRESS SPACE TO START' : 'BAŞLATMAK İÇİN MERKEZE TIKLA VEYA SPACE BAS',
            width * 0.5,
            height - 14
          );
        }
      },

      dispose() {
        playing = false;
        noiseBuffer = null;
        ripples.length = 0;
      },
    };
  },
};

export default euclideanPlugin;
