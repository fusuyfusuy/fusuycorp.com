/**
 * Greenroom Audio Lab — V.90 56k Telecom & Acoustic FSK Modem.
 * Ground-up WebAudio DSP + Canvas2D telecom workstation built on the Greenroom Engine:
 * - Interactive 4x4 DTMF telephone keypad + custom number sequence dialer (ITU-T Q.23 dual-tone)
 * - Phase-continuous Bell 202 (1200 baud), Bell 103 (300 baud), and ITU-T V.21 FSK ASCII text encoder
 * - Multi-stage ITU-T V.8 / V.34 / V.90 56k dial-up acoustic handshake synthesizer
 * - Multi-pane Canvas2D: interactive DTMF keypad, live dual-tone FFT waterfall spectrogram,
 *   and 16/64-QAM I/Q phase constellation scope with AWGN line-noise simulation
 * - Strict WebAudio hygiene: Nyquist clamping, O(1) one-shot untrackNode cleanup, zero silent catches
 */

import { clampFinite, warnOnce } from '../engine/diagnostics.ts';
import type { ControlSpec, KeyInput, PointerInput, SandboxHostApi, SandboxPlugin } from '../engine/types.ts';

type FskStandardId = 'bell_202' | 'bell_103' | 'v21';
type QamOrder = '16qam' | '64qam';

interface FskStandard {
  label: string;
  baud: number;
  markHz: number;
  spaceHz: number;
}

const FSK_STANDARDS: Record<FskStandardId, FskStandard> = {
  bell_202: { label: 'BELL 202', baud: 1200, markHz: 1200, spaceHz: 2200 },
  bell_103: { label: 'BELL 103', baud: 300, markHz: 1270, spaceHz: 1070 },
  v21: { label: 'ITU V.21', baud: 300, markHz: 980, spaceHz: 1180 },
};

const VALID_FSK = new Set<FskStandardId>(['bell_202', 'bell_103', 'v21']);
const VALID_QAM = new Set<QamOrder>(['16qam', '64qam']);

const DTMF_ROWS = [697, 770, 852, 941] as const;
const DTMF_COLS = [1209, 1336, 1477, 1633] as const;
const DTMF_KEYS = [
  ['1', '2', '3', 'A'],
  ['4', '5', '6', 'B'],
  ['7', '8', '9', 'C'],
  ['*', '0', '#', 'D'],
] as const;

const DTMF_MAP = new Map<string, { f1: number; f2: number; row: number; col: number }>();
for (let r = 0; r < 4; r++) {
  for (let c = 0; c < 4; c++) {
    DTMF_MAP.set(DTMF_KEYS[r][c], { f1: DTMF_ROWS[r], f2: DTMF_COLS[c], row: r, col: c });
  }
}

const WATERFALL_W = 192;
const WATERFALL_H = 112;

interface HandshakeStage {
  id: string;
  startSec: number;
  endSec: number;
  label: string;
  carrierDesc: string;
}

const HANDSHAKE_STAGES: readonly HandshakeStage[] = [
  { id: 'dialtone', startSec: 0.0, endSec: 0.65, label: 'DIAL TONE', carrierDesc: '350+440 Hz' },
  { id: 'dtmf', startSec: 0.65, endSec: 1.6, label: 'DTMF DIAL', carrierDesc: '555-0199' },
  { id: 'ring', startSec: 1.6, endSec: 2.55, label: 'RINGBACK', carrierDesc: '440+480 Hz' },
  { id: 'ansam', startSec: 2.55, endSec: 4.1, label: 'ANSam 2100', carrierDesc: '2100 Hz AM' },
  { id: 'v8', startSec: 4.1, endSec: 5.55, label: 'V.8 FSK', carrierDesc: '980/1180 Hz' },
  { id: 'probe', startSec: 5.55, endSec: 6.85, label: 'LINE PROBE', carrierDesc: '150Hz COMB' },
  { id: 'qam', startSec: 6.85, endSec: 8.6, label: 'V.90 QAM', carrierDesc: '64-QAM TRAIN' },
];

const HANDSHAKE_TOTAL_SEC = 8.6;

function encodeAsciiToUartBits(text: string): Uint8Array {
  const clean = text.slice(0, 96);
  const bits = new Uint8Array(clean.length * 10);
  let p = 0;
  for (let i = 0; i < clean.length; i++) {
    const code = clean.charCodeAt(i) & 0xff;
    bits[p++] = 0; // start bit (Space)
    for (let b = 0; b < 8; b++) {
      bits[p++] = (code >> b) & 1; // LSB first
    }
    bits[p++] = 1; // stop bit (Mark)
  }
  return bits;
}

function createNoiseBuffer(ctx: AudioContext, durationSec = 2.0): AudioBuffer {
  const sr = Math.max(8000, Math.round(ctx.sampleRate || 44100));
  const len = Math.max(1024, Math.floor(sr * durationSec));
  const buf = ctx.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    d[i] = Math.random() * 2 - 1;
  }
  return buf;
}

const MODEM_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'modemTelemetry',
    columns: 3,
    items: [
      { id: 'stageOut', label: { tr: 'DURUM', en: 'STAGE' }, value: 'ON HOOK', tone: 'cyan' },
      { id: 'carrierOut', label: { tr: 'TAŞIYICI', en: 'CARRIER' }, value: '1200/2200', tone: 'yellow' },
      { id: 'baudOut', label: { tr: 'HIZ', en: 'RATE' }, value: '1200 Bd', tone: 'lime' },
    ],
  },
  {
    kind: 'select',
    id: 'fskStandard',
    label: { tr: 'FSK MODEM STANDARDI', en: 'FSK MODEM STANDARD' },
    value: 'bell_202',
    options: [
      { value: 'bell_202', label: { tr: 'Bell 202 (1200 Bd · 1200/2200Hz)', en: 'Bell 202 (1200 Bd · 1200/2200Hz)' } },
      { value: 'bell_103', label: { tr: 'Bell 103 (300 Bd · 1270/1070Hz)', en: 'Bell 103 (300 Bd · 1270/1070Hz)' } },
      { value: 'v21', label: { tr: 'ITU-T V.21 (300 Bd · 980/1180Hz)', en: 'ITU-T V.21 (300 Bd · 980/1180Hz)' } },
    ],
  },
  {
    kind: 'select',
    id: 'qamOrder',
    label: { tr: 'QAM TAKIMYILDIZI', en: 'QAM CONSTELLATION' },
    value: '64qam',
    options: [
      { value: '16qam', label: { tr: '16-QAM (4-Bit / Sembol)', en: '16-QAM (4-Bit / Symbol)' } },
      { value: '64qam', label: { tr: '64-QAM (6-Bit / Sembol)', en: '64-QAM (6-Bit / Symbol)' } },
    ],
  },
  {
    kind: 'text',
    id: 'txMessage',
    label: { tr: 'İLETİLECEK METİN / NUMARA', en: 'TX ASCII / DIAL STRING' },
    value: 'ATDT 555-0199 // FUSUYCORP V.90',
    placeholder: { tr: 'ASCII metin veya telefon numarası...', en: 'ASCII text or phone number...' },
    multiline: false,
    monospace: true,
  },
  {
    kind: 'slider',
    id: 'lineNoise',
    label: { tr: 'HAT GÜRÜLTÜSÜ (AWGN)', en: 'LINE NOISE (AWGN)' },
    min: 0,
    max: 1,
    step: 0.02,
    value: 0.16,
  },
  {
    kind: 'button',
    id: 'handshake',
    label: { tr: '☎ 56K V.90 EL SIKIŞMA BAŞLAT', en: '☎ PLAY 56K V.90 HANDSHAKE' },
    variant: 'primary',
  },
  {
    kind: 'button',
    id: 'transmitFsk',
    label: { tr: '📡 FSK METİN GÖNDER', en: '📡 TRANSMIT FSK ASCII' },
    variant: 'accent',
  },
  {
    kind: 'button',
    id: 'dialSequence',
    label: { tr: '🔢 DTMF NUMARA ÇEVİR', en: '🔢 DIAL DTMF SEQUENCE' },
    variant: 'default',
  },
  {
    kind: 'button',
    id: 'hangup',
    label: { tr: '✖ HATTI KAPAT (HANGUP)', en: '✖ HANG UP LINE' },
    variant: 'danger',
  },
];

const modemPlugin: SandboxPlugin = {
  slug: 'modem-telecom',
  backend: 'canvas2d',
  hudTitle: { tr: 'V.90 56K TELEKOM MODEM', en: 'V.90 56K TELECOM MODEM' },
  tip: {
    tr: '💡 Sol tuş takımından DTMF çalın, FSK ile ASCII metin modüle edin veya 56k V.90 çevirmeli ağ el sıkışmasını dinleyin.',
    en: '💡 Tap the DTMF keypad, modulate custom ASCII via FSK, or trigger the full ITU-T V.90 56k dial-up handshake.',
  },
  accentColor: '#00f0ff',
  controls: MODEM_CONTROLS,
  cursor: 'pointer',
  maxDpr: 2,
  maxDt: 0.05,
  showTransport: true,
  showAudioToggle: true,

  create(host: SandboxHostApi) {
    let width = Math.max(320, host.getSize().width || 800);
    let height = Math.max(240, host.getSize().height || 600);

    let fskStd: FskStandardId = 'bell_202';
    let qamOrder: QamOrder = '64qam';
    let txMessage = 'ATDT 555-0199 // FUSUYCORP V.90';
    let lineNoise = 0.16;

    // Active playback state machines (all driven cleanly inside update)
    let activeKey: string | null = null;
    let activeKeyTimer = 0;

    let dialQueue: string[] = [];
    let dialTimer = 0;

    let fskActive = false;
    let txGen = 0;
    let fskBits: Uint8Array = new Uint8Array(0);
    let fskElapsed = 0;
    let fskBitIdx = 0;

    let handshakeActive = false;
    let handshakeTime = 0;
    let handshakeLastStageIdx = -1;
    let handshakeConnected = false;

    let noiseBuffer: AudioBuffer | null = null;
    const activeSources = new Set<AudioScheduledSourceNode>();
    const activeCleanups = new Set<() => void>();

    // Waterfall spectrogram offscreen canvas
    const waterfallAux = host.createAuxCanvas(WATERFALL_W, WATERFALL_H);
    const specBuf = new Uint8Array(256);
    let synthEnergyBins = new Float32Array(WATERFALL_W);

    // QAM constellation scatter points
    const qamPoints: Array<{ i: number; q: number; alpha: number }> = [];
    let lastReadoutTime = 0;

    function stopAllActiveAudio(): void {
      for (const src of activeSources) {
        src.onended = null;
        try {
          src.stop();
        } catch (err) {
          warnOnce('modem-stop-src', 'Modem source stop failed', err);
        }
      }
      for (const cleanup of Array.from(activeCleanups)) {
        try {
          cleanup();
        } catch (err) {
          warnOnce('modem-cleanup', 'Modem active audio cleanup failed', err);
        }
      }
      activeCleanups.clear();
      for (const src of activeSources) {
        host.audio.untrackNode(src);
        try {
          src.disconnect();
        } catch (err) {
          warnOnce('modem-disc-src', 'Modem source disconnect failed', err);
        }
      }
      activeSources.clear();
    }

    function hangup(): void {
      txGen++;
      stopAllActiveAudio();
      dialQueue = [];
      fskActive = false;
      handshakeActive = false;
      handshakeConnected = false;
      handshakeLastStageIdx = -1;
      host.setStatus('ON HOOK', 'cyan');
      host.setReadout('stageOut', 'ON HOOK', 'cyan');
    }

    function trackOneShot(sources: AudioScheduledSourceNode[], allNodes: AudioNode[], masterSource: AudioScheduledSourceNode): void {
      for (const s of sources) activeSources.add(s);
      let cleaned = false;
      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        activeCleanups.delete(cleanup);
        for (const s of sources) activeSources.delete(s);
        for (const n of allNodes) {
          host.audio.untrackNode(n);
          try {
            n.disconnect();
          } catch (err) {
            warnOnce('modem-disconnect', 'Modem one-shot disconnect failed', err);
          }
        }
      };
      activeCleanups.add(cleanup);
      masterSource.onended = cleanup;
    }

    function playDualTone(f1: number, f2: number, durSec: number, gainPeak = 0.22): void {
      const ctx = host.audio.ctx;
      if (!ctx || !host.audio.masterGain || host.audio.isDisposed) return;
      const now = ctx.currentTime;
      const dur = clampFinite(durSec, 0.04, 2.0, 0.14);

      const o1 = host.audio.createOscillator('sine', host.audio.clampFreq(f1, 20));
      const o2 = host.audio.createOscillator('sine', host.audio.clampFreq(f2, 20));
      if (!o1 || !o2) return;
      const env = host.audio.trackNode(ctx.createGain());

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(gainPeak, now + 0.006);
      env.gain.setValueAtTime(gainPeak, now + Math.max(0.01, dur - 0.012));
      env.gain.linearRampToValueAtTime(0.0001, now + dur);

      o1.connect(env);
      o2.connect(env);
      env.connect(host.audio.masterGain);

      trackOneShot([o1, o2], [o1, o2, env], o1);
      o1.start(now);
      o2.start(now);
      o1.stop(now + dur + 0.01);
      o2.stop(now + dur + 0.01);
    }

    function triggerDtmfKey(key: string, durSec = 0.14): void {
      const spec = DTMF_MAP.get(key.toUpperCase());
      if (!spec) return;
      activeKey = key.toUpperCase();
      activeKeyTimer = Math.max(0.18, durSec + 0.05);
      host.setReadout('stageOut', `DTMF [${activeKey}]`, 'yellow');
      host.setReadout('carrierOut', `${spec.f1}+${spec.f2}Hz`, 'cyan');
      void host.audio.unlock().then((ctx) => {
        if (ctx) playDualTone(spec.f1, spec.f2, durSec, 0.2);
      });
    }

    function startFskTransmit(): void {
      hangup();
      const gen = ++txGen;
      const std = FSK_STANDARDS[fskStd];
      const text = txMessage.trim() || 'ATDT 555-0199';
      fskBits = encodeAsciiToUartBits(text);
      fskElapsed = 0;
      fskBitIdx = 0;
      fskActive = true;

      host.setStatus(`TX ${std.label}`, 'lime');
      host.setReadout('stageOut', `TX ${text.length}B`, 'lime');
      host.setReadout('carrierOut', `${std.markHz}/${std.spaceHz}`, 'yellow');
      host.setReadout('baudOut', `${std.baud} Bd`, 'cyan');

      // Schedule audible phase-continuous FSK carrier on a single tracked oscillator (capped at 4s)
      void host.audio.unlock().then((ctx) => {
        if (gen !== txGen || !ctx || !host.audio.isUnlocked || !host.audio.masterGain || host.audio.isDisposed || !fskActive) return;
        const now = ctx.currentTime + 0.015;
        // Audible demo baud rate (keep 300 baud verbatim; slow 1200 baud visually or keep real 1200 baud!)
        const bitDur = 1 / std.baud;
        const maxBits = Math.min(fskBits.length, Math.floor(std.baud * 4));
        const totalDur = Math.max(0.1, maxBits * bitDur);

        const osc = host.audio.createOscillator('sine', host.audio.clampFreq(std.markHz, 40));
        if (!osc) return;
        const env = host.audio.trackNode(ctx.createGain());

        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(0.24, now + 0.01);
        env.gain.setValueAtTime(0.24, now + Math.max(0.02, totalDur - 0.015));
        env.gain.linearRampToValueAtTime(0.0001, now + totalDur);

        for (let i = 0; i < maxBits; i++) {
          const hz = host.audio.clampFreq(fskBits[i] === 1 ? std.markHz : std.spaceHz, 40);
          osc.frequency.setValueAtTime(hz, now + i * bitDur);
        }

        osc.connect(env);
        env.connect(host.audio.masterGain);
        trackOneShot([osc], [osc, env], osc);
        osc.start(now);
        osc.stop(now + totalDur + 0.02);
      });
    }

    function startDialSequence(): void {
      hangup();
      const digits = txMessage
        .toUpperCase()
        .split('')
        .filter((ch) => DTMF_MAP.has(ch));
      dialQueue = digits.length > 0 ? digits.slice(0, 20) : ['5', '5', '5', '0', '1', '9', '9'];
      dialTimer = 0;
      host.setStatus('DIALING', 'yellow');
      void host.audio.unlock();
    }

    function playHandshakeStageAudio(stageId: string): void {
      const ctx = host.audio.ctx;
      if (!ctx || !host.audio.masterGain || host.audio.isDisposed) return;
      const now = ctx.currentTime;

      if (stageId === 'dialtone') {
        playDualTone(350, 440, 0.62, 0.2);
      } else if (stageId === 'dtmf') {
        const seq = ['5', '5', '5', '0', '1', '9', '9'];
        seq.forEach((digit, idx) => {
          const spec = DTMF_MAP.get(digit);
          if (!spec) return;
          const t0 = now + idx * 0.125;
          const o1 = host.audio.createOscillator('sine', host.audio.clampFreq(spec.f1, 20));
          const o2 = host.audio.createOscillator('sine', host.audio.clampFreq(spec.f2, 20));
          if (!o1 || !o2) return;
          const env = host.audio.trackNode(ctx.createGain());
          env.gain.setValueAtTime(0.0001, t0);
          env.gain.linearRampToValueAtTime(0.18, t0 + 0.005);
          env.gain.setValueAtTime(0.18, t0 + 0.075);
          env.gain.linearRampToValueAtTime(0.0001, t0 + 0.085);
          o1.connect(env);
          o2.connect(env);
          env.connect(host.audio.masterGain!);
          trackOneShot([o1, o2], [o1, o2, env], o1);
          o1.start(t0);
          o2.start(t0);
          o1.stop(t0 + 0.09);
          o2.stop(t0 + 0.09);
        });
      } else if (stageId === 'ring') {
        playDualTone(440, 480, 0.85, 0.18);
      } else if (stageId === 'ansam') {
        // 2100 Hz CED / ANSam answer tone with 20 Hz amplitude modulation (clamped >= 20 Hz)
        const carrier = host.audio.createOscillator('sine', host.audio.clampFreq(2100, 40));
        const amLfo = host.audio.createOscillator('sine', host.audio.clampFreq(20, 20));
        if (!carrier || !amLfo) return;
        const amDepth = host.audio.trackNode(ctx.createGain());
        const env = host.audio.trackNode(ctx.createGain());
        amDepth.gain.value = 0.05;
        env.gain.setValueAtTime(0.22, now);
        // Phase-reversal notches every 450ms
        env.gain.setValueAtTime(0.02, now + 0.45);
        env.gain.setValueAtTime(0.22, now + 0.47);
        env.gain.setValueAtTime(0.02, now + 0.92);
        env.gain.setValueAtTime(0.22, now + 0.94);
        env.gain.linearRampToValueAtTime(0.0001, now + 1.52);

        amLfo.connect(amDepth);
        amDepth.connect(env.gain);
        carrier.connect(env);
        env.connect(host.audio.masterGain);
        trackOneShot([carrier, amLfo], [carrier, amLfo, amDepth, env], carrier);
        carrier.start(now);
        amLfo.start(now);
        carrier.stop(now + 1.54);
        amLfo.stop(now + 1.54);
      } else if (stageId === 'v8') {
        // V.8 / V.8bis rapid FSK negotiation tones
        const osc = host.audio.createOscillator('sine', host.audio.clampFreq(980, 40));
        if (!osc) return;
        const env = host.audio.trackNode(ctx.createGain());
        const freqs = [980, 1180, 1650, 1850];
        for (let i = 0; i < 42; i++) {
          const hz = host.audio.clampFreq(freqs[(i * 3 + (i >> 2)) % freqs.length], 40);
          osc.frequency.setValueAtTime(hz, now + i * 0.032);
        }
        env.gain.setValueAtTime(0.22, now);
        env.gain.setValueAtTime(0.22, now + 1.32);
        env.gain.linearRampToValueAtTime(0.0001, now + 1.4);
        osc.connect(env);
        env.connect(host.audio.masterGain);
        trackOneShot([osc], [osc, env], osc);
        osc.start(now);
        osc.stop(now + 1.42);
      } else if (stageId === 'probe') {
        // Classic V.34 Line Probing L1/L2 comb tones ("bing-bong" harmonic chord!)
        const partials = [300, 600, 900, 1350, 1650, 2250, 2700];
        const env = host.audio.trackNode(ctx.createGain());
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(0.055, now + 0.02);
        env.gain.setValueAtTime(0.055, now + 0.55);
        env.gain.setValueAtTime(0.015, now + 0.58);
        env.gain.setValueAtTime(0.06, now + 0.68);
        env.gain.linearRampToValueAtTime(0.0001, now + 1.25);
        env.connect(host.audio.masterGain);

        const oscs: OscillatorNode[] = [];
        for (const hz of partials) {
          const o = host.audio.createOscillator('sine', host.audio.clampFreq(hz, 40));
          if (!o) continue;
          o.connect(env);
          o.start(now);
          o.stop(now + 1.28);
          oscs.push(o);
        }
        if (oscs.length > 0) {
          trackOneShot(oscs, [...oscs, env], oscs[0]);
        }
      } else if (stageId === 'qam') {
        // V.34 / V.90 broadband QAM equalizer training noise burst + carrier whistle
        if (!noiseBuffer) noiseBuffer = createNoiseBuffer(ctx, 2.0);
        const bp = host.audio.createFilter('bandpass', host.audio.clampFreq(1800, 200), 1.3);
        const whistle = host.audio.createOscillator('sawtooth', host.audio.clampFreq(1800, 40));
        if (!bp || !whistle) {
          if (bp) host.audio.untrackNode(bp);
          if (whistle) host.audio.untrackNode(whistle);
          return;
        }
        const src = host.audio.trackNode(ctx.createBufferSource());
        src.buffer = noiseBuffer;
        const whistleGain = host.audio.trackNode(ctx.createGain());
        const env = host.audio.trackNode(ctx.createGain());

        whistle.frequency.setValueAtTime(host.audio.clampFreq(1800, 40), now);
        whistle.frequency.linearRampToValueAtTime(host.audio.clampFreq(2400, 40), now + 0.6);
        whistle.frequency.linearRampToValueAtTime(host.audio.clampFreq(1650, 40), now + 1.4);
        whistleGain.gain.value = 0.08;

        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(0.28, now + 0.04);
        env.gain.setValueAtTime(0.26, now + 1.5);
        env.gain.linearRampToValueAtTime(0.0001, now + 1.7);

        src.connect(bp);
        bp.connect(env);
        whistle.connect(whistleGain);
        whistleGain.connect(env);
        env.connect(host.audio.masterGain);

        trackOneShot([src, whistle], [src, bp, whistle, whistleGain, env], src);
        src.start(now);
        whistle.start(now);
        src.stop(now + 1.72);
        whistle.stop(now + 1.72);
      }
    }

    function startHandshake(): void {
      hangup();
      handshakeActive = true;
      handshakeConnected = false;
      handshakeTime = 0;
      handshakeLastStageIdx = -1;
      host.setStatus('V.90 HANDSHAKE', 'pink');
      void host.audio.unlock();
    }

    function getLayout() {
      const pad = 14;
      const keypadW = Math.max(140, Math.min(250, width * 0.34));
      const rightX = pad + keypadW + 12;
      const rightW = Math.max(100, width - rightX - pad);
      const innerH = Math.max(100, height - pad * 2);
      const wfH = Math.floor(innerH * 0.5);
      const qamY = pad + wfH + 10;
      const qamH = Math.max(60, innerH - wfH - 10);
      return { pad, keypadW, keypadH: innerH, rightX, rightW, wfY: pad, wfH, qamY, qamH };
    }

    function hitTestKeypad(x: number, y: number): string | null {
      const L = getLayout();
      const topOffset = 34;
      const gridY = L.pad + topOffset;
      const gridH = L.keypadH - topOffset - 8;
      const gridX = L.pad + 6;
      const gridW = L.keypadW - 12;
      if (x < gridX || x > gridX + gridW || y < gridY || y > gridY + gridH) return null;
      const col = Math.floor(((x - gridX) / gridW) * 4);
      const row = Math.floor(((y - gridY) / gridH) * 4);
      if (row >= 0 && row < 4 && col >= 0 && col < 4) {
        return DTMF_KEYS[row][col];
      }
      return null;
    }

    function pushWaterfallRow(): void {
      if (!waterfallAux) return;
      const wCtx = waterfallAux.ctx;
      // Scroll existing spectrogram down by 2px
      wCtx.drawImage(waterfallAux.canvas, 0, 0, WATERFALL_W, WATERFALL_H - 2, 0, 2, WATERFALL_W, WATERFALL_H - 2);

      const hasLive = host.audio.getSpectrum(specBuf);
      for (let x = 0; x < WATERFALL_W; x++) {
        let energy = 0;
        if (hasLive) {
          // Focus on 0..4.5 kHz telecom voiceband (first ~20% of 2048-point FFT bins)
          const bin = Math.min(specBuf.length - 1, Math.floor((x / WATERFALL_W) * 96));
          energy = specBuf[bin] / 255;
        }
        // Blend procedural carrier highlight when AudioContext is silent/blocked
        energy = Math.max(energy, synthEnergyBins[x]);

        const r = Math.min(255, Math.floor(energy * 320));
        const g = Math.min(255, Math.floor(Math.max(0, energy - 0.15) * 280));
        const b = Math.min(255, Math.floor(24 + energy * 220));
        wCtx.fillStyle = `rgb(${r},${g},${b})`;
        wCtx.fillRect(x, 0, 1, 2);
      }
    }

    function spawnQamBurst(): void {
      const gridDim = qamOrder === '64qam' ? 8 : 4;
      const noiseScale = 0.03 + lineNoise * 0.24;
      const active = handshakeActive || handshakeConnected || fskActive || activeKey !== null;
      const count = active ? 6 : 2;
      for (let k = 0; k < count; k++) {
        const ix = Math.floor(Math.random() * gridDim);
        const iy = Math.floor(Math.random() * gridDim);
        const normI = ((ix + 0.5) / gridDim) * 2 - 1;
        const normQ = ((iy + 0.5) / gridDim) * 2 - 1;
        // Box-Muller approximation via sum of uniforms
        const nI = ((Math.random() + Math.random() + Math.random()) / 3 - 0.5) * 2 * noiseScale;
        const nQ = ((Math.random() + Math.random() + Math.random()) / 3 - 0.5) * 2 * noiseScale;
        qamPoints.push({ i: normI + nI, q: normQ + nQ, alpha: 1 });
      }
      while (qamPoints.length > 180) qamPoints.shift();
    }

    host.setStatus('ON HOOK', 'cyan');

    return {
      resize(next) {
        width = Math.max(0, next.width);
        height = Math.max(0, next.height);
      },

      onControl(id, value) {
        switch (id) {
          case 'fskStandard': {
            const raw = String(value) as FskStandardId;
            if (VALID_FSK.has(raw)) {
              fskStd = raw;
              const std = FSK_STANDARDS[fskStd];
              host.setReadout('carrierOut', `${std.markHz}/${std.spaceHz}`, 'yellow');
              host.setReadout('baudOut', `${std.baud} Bd`, 'cyan');
            }
            break;
          }
          case 'qamOrder': {
            const raw = String(value) as QamOrder;
            if (VALID_QAM.has(raw)) qamOrder = raw;
            break;
          }
          case 'txMessage':
            txMessage = String(value ?? '').slice(0, 96);
            break;
          case 'lineNoise':
            lineNoise = clampFinite(value, 0, 1, 0.16);
            break;
        }
      },

      onAction(id) {
        if (id === 'handshake') startHandshake();
        else if (id === 'transmitFsk') startFskTransmit();
        else if (id === 'dialSequence') startDialSequence();
        else if (id === 'hangup') hangup();
      },

      onReset() {
        hangup();
        lineNoise = 0.16;
        host.setParam('lineNoise', lineNoise);
      },

      onPointerDown(p: PointerInput) {
        if (width <= 0 || height <= 0) return;
        const key = hitTestKeypad(p.x, p.y);
        if (key) {
          triggerDtmfKey(key, 0.16);
          return;
        }
        // Clicking waterfall triggers 56k handshake if idle
        const L = getLayout();
        if (p.x >= L.rightX && p.y <= L.wfY + L.wfH && !handshakeActive) {
          startHandshake();
        }
      },

      onKeyDown(k: KeyInput) {
        if (k.ctrlKey || k.metaKey || k.altKey) return;
        if (k.repeat) return;
        const upper = k.key.toUpperCase();
        if (DTMF_MAP.has(upper)) {
          triggerDtmfKey(upper, 0.14);
        } else if (k.key === 'm' || k.key === 'M') {
          host.audio.toggleMute();
        } else if (k.key === 'Escape') {
          hangup();
        }
      },

      update(dt, elapsed) {
        // Decay synthetic spectrum helper bins
        for (let i = 0; i < WATERFALL_W; i++) {
          synthEnergyBins[i] = Math.max(0.02, synthEnergyBins[i] * 0.72 + Math.random() * lineNoise * 0.08);
        }

        const injectPeak = (hz: number, strength = 0.88) => {
          const idx = Math.floor((clampFinite(hz, 0, 4200, 1000) / 4200) * (WATERFALL_W - 1));
          for (let d = -2; d <= 2; d++) {
            const p = idx + d;
            if (p >= 0 && p < WATERFALL_W) {
              synthEnergyBins[p] = Math.max(synthEnergyBins[p], strength * (1 - Math.abs(d) * 0.28));
            }
          }
        };

        if (activeKeyTimer > 0) {
          activeKeyTimer -= dt;
          if (activeKey) {
            const spec = DTMF_MAP.get(activeKey);
            if (spec) {
              injectPeak(spec.f1, 0.92);
              injectPeak(spec.f2, 0.92);
            }
          }
          if (activeKeyTimer <= 0) activeKey = null;
        }

        // Sequential DTMF Dialer
        if (dialQueue.length > 0) {
          dialTimer -= dt;
          if (dialTimer <= 0) {
            const nextDigit = dialQueue.shift();
            if (nextDigit) triggerDtmfKey(nextDigit, 0.09);
            dialTimer = 0.14;
            if (dialQueue.length === 0) host.setStatus('DIALED', 'cyan');
          }
        }

        // FSK ASCII visual bit stream tracker
        if (fskActive) {
          const std = FSK_STANDARDS[fskStd];
          fskElapsed += dt;
          fskBitIdx = Math.floor(fskElapsed * std.baud);
          if (fskBitIdx >= fskBits.length || fskElapsed >= 4.05) {
            fskActive = false;
            host.setStatus('TX DONE', 'cyan');
            host.setReadout('stageOut', 'TX DONE', 'cyan');
          } else {
            const bit = fskBits[fskBitIdx];
            injectPeak(bit === 1 ? std.markHz : std.spaceHz, 0.95);
          }
        }

        // V.90 56k Handshake Timeline
        if (handshakeActive) {
          handshakeTime += dt;
          const stageIdx = HANDSHAKE_STAGES.findIndex(
            (s) => handshakeTime >= s.startSec && handshakeTime < s.endSec
          );
          if (stageIdx >= 0 && stageIdx !== handshakeLastStageIdx) {
            handshakeLastStageIdx = stageIdx;
            const st = HANDSHAKE_STAGES[stageIdx];
            host.setReadout('stageOut', st.label, 'pink');
            host.setReadout('carrierOut', st.carrierDesc, 'yellow');
            playHandshakeStageAudio(st.id);
          }
          if (stageIdx >= 0) {
            const st = HANDSHAKE_STAGES[stageIdx];
            if (st.id === 'dialtone') {
              injectPeak(350, 0.8);
              injectPeak(440, 0.8);
            } else if (st.id === 'ansam') {
              injectPeak(2100, 0.95);
            } else if (st.id === 'v8') {
              injectPeak(Math.sin(elapsed * 45) > 0 ? 1180 : 1650, 0.9);
            } else if (st.id === 'probe') {
              for (let k = 2; k <= 16; k += 2) injectPeak(k * 150, 0.72);
            } else if (st.id === 'qam') {
              for (let x = 25; x < WATERFALL_W - 25; x++) {
                synthEnergyBins[x] = Math.max(synthEnergyBins[x], 0.35 + Math.random() * 0.48);
              }
            }
          }
          if (handshakeTime >= HANDSHAKE_TOTAL_SEC) {
            handshakeActive = false;
            handshakeConnected = true;
            host.setStatus('CONNECT 56000', 'lime');
            host.setReadout('stageOut', '56000 bps', 'lime');
            host.setReadout('baudOut', '56k V.90', 'lime');
          }
        }

        pushWaterfallRow();
        spawnQamBurst();
        for (const pt of qamPoints) pt.alpha = Math.max(0.12, pt.alpha - dt * 0.75);

        if (elapsed - lastReadoutTime >= 0.15) {
          lastReadoutTime = elapsed;
        }
      },

      render() {
        const ctx = host.ctx2d;
        if (!ctx || width <= 0 || height <= 0) return;

        ctx.fillStyle = '#060a10';
        ctx.fillRect(0, 0, width, height);

        const L = getLayout();

        // 1. Left Pane: Interactive 4x4 DTMF Keypad
        ctx.fillStyle = '#0d131d';
        ctx.fillRect(L.pad, L.pad, L.keypadW, L.keypadH);
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 2;
        ctx.strokeRect(L.pad, L.pad, L.keypadW, L.keypadH);

        ctx.fillStyle = '#ffe600';
        ctx.font = '900 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText('DTMF Q.23 KEYPAD', L.pad + 8, L.pad + 22);

        const gridX = L.pad + 6;
        const gridY = L.pad + 34;
        const gridW = L.keypadW - 12;
        const gridH = L.keypadH - 42;
        const keyW = gridW / 4;
        const keyH = gridH / 4;

        for (let r = 0; r < 4; r++) {
          for (let c = 0; c < 4; c++) {
            const label = DTMF_KEYS[r][c];
            const isPressed = activeKey === label;
            const kx = gridX + c * keyW + 2;
            const ky = gridY + r * keyH + 2;
            const kw = Math.max(8, keyW - 4);
            const kh = Math.max(8, keyH - 4);

            ctx.fillStyle = isPressed ? '#ffe600' : c === 3 ? '#1c1528' : '#162030';
            ctx.fillRect(kx, ky, kw, kh);
            ctx.strokeStyle = isPressed ? '#ff2a85' : 'rgba(0, 240, 255, 0.45)';
            ctx.lineWidth = isPressed ? 2 : 1;
            ctx.strokeRect(kx, ky, kw, kh);

            ctx.fillStyle = isPressed ? '#000' : c === 3 ? '#ff2a85' : '#ffffff';
            ctx.font = '900 15px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(label, kx + kw * 0.5, ky + kh * 0.54);

            if (kw >= 34 && kh >= 36) {
              ctx.fillStyle = isPressed ? '#222' : 'rgba(255,255,255,0.42)';
              ctx.font = '700 8px "JetBrains Mono", monospace';
              ctx.fillText(`${DTMF_ROWS[r]}/${DTMF_COLS[c]}`, kx + kw * 0.5, ky + kh - 6);
            }
          }
        }

        // 2. Top-Right Pane: Live Dual-Tone FFT Waterfall Spectrogram
        ctx.fillStyle = '#090e16';
        ctx.fillRect(L.rightX, L.wfY, L.rightW, L.wfH);
        if (waterfallAux) {
          ctx.drawImage(waterfallAux.canvas, L.rightX, L.wfY, L.rightW, L.wfH);
        }
        ctx.strokeStyle = '#ffe600';
        ctx.lineWidth = 2;
        ctx.strokeRect(L.rightX, L.wfY, L.rightW, L.wfH);

        // Frequency markers along waterfall bottom
        ctx.fillStyle = 'rgba(0,0,0,0.72)';
        ctx.fillRect(L.rightX + 2, L.wfY + 2, Math.min(230, L.rightW - 4), 20);
        ctx.fillStyle = '#00f0ff';
        ctx.font = '900 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText('VOICEBAND FFT WATERFALL (0-4.2kHz)', L.rightX + 8, L.wfY + 15);

        ctx.fillStyle = 'rgba(255, 230, 0, 0.8)';
        ctx.font = '700 9px "JetBrains Mono", monospace';
        for (const hz of [500, 1200, 2100, 3000]) {
          const fx = L.rightX + (hz / 4200) * L.rightW;
          ctx.strokeStyle = 'rgba(255, 230, 0, 0.22)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(fx, L.wfY + 22);
          ctx.lineTo(fx, L.wfY + L.wfH);
          ctx.stroke();
          ctx.fillText(`${hz}`, fx + 3, L.wfY + L.wfH - 6);
        }

        // 3. Bottom-Right Pane: 16/64-QAM Phase Constellation + Live FSK Bitstream
        ctx.fillStyle = '#090e16';
        ctx.fillRect(L.rightX, L.qamY, L.rightW, L.qamH);
        ctx.strokeStyle = '#a3e635';
        ctx.lineWidth = 2;
        ctx.strokeRect(L.rightX, L.qamY, L.rightW, L.qamH);

        const scopeSize = Math.min(L.rightW * 0.56, L.qamH - 22);
        const qcx = L.rightX + 16 + scopeSize * 0.5;
        const qcy = L.qamY + L.qamH * 0.5 + 4;
        const half = Math.max(24, scopeSize * 0.44);

        // I/Q axes
        ctx.strokeStyle = 'rgba(163, 230, 53, 0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(qcx - half, qcy);
        ctx.lineTo(qcx + half, qcy);
        ctx.moveTo(qcx, qcy - half);
        ctx.lineTo(qcx, qcy + half);
        ctx.stroke();

        // Ideal QAM lattice reference targets
        const gridDim = qamOrder === '64qam' ? 8 : 4;
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        for (let ix = 0; ix < gridDim; ix++) {
          for (let iy = 0; iy < gridDim; iy++) {
            const ni = ((ix + 0.5) / gridDim) * 2 - 1;
            const nq = ((iy + 0.5) / gridDim) * 2 - 1;
            ctx.fillRect(qcx + ni * half - 1.5, qcy - nq * half - 1.5, 3, 3);
          }
        }

        // Live noisy received symbols
        for (const pt of qamPoints) {
          const px = qcx + clampFinite(pt.i, -1.15, 1.15, 0) * half;
          const py = qcy - clampFinite(pt.q, -1.15, 1.15, 0) * half;
          ctx.fillStyle = handshakeConnected
            ? `rgba(163, 230, 53, ${pt.alpha.toFixed(2)})`
            : `rgba(0, 240, 255, ${pt.alpha.toFixed(2)})`;
          ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
        }

        // Right-side telemetry panel inside QAM pane
        const infoX = qcx + half + 18;
        if (infoX < L.rightX + L.rightW - 60) {
          ctx.textAlign = 'left';
          ctx.fillStyle = '#a3e635';
          ctx.font = '900 10px "JetBrains Mono", monospace';
          ctx.fillText(`${qamOrder.toUpperCase()} I/Q SCOPE`, infoX, L.qamY + 22);

          const snrDb = Math.round(34 - lineNoise * 24);
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.fillText(`SNR: ${snrDb} dB`, infoX, L.qamY + 40);
          ctx.fillText(`STD: ${FSK_STANDARDS[fskStd].label}`, infoX, L.qamY + 56);

          if (fskActive && fskBits.length > 0) {
            const start = Math.max(0, fskBitIdx - 12);
            const slice = Array.from(fskBits.slice(start, start + 18)).join('');
            ctx.fillStyle = '#ffe600';
            ctx.fillText(`BITS: ${slice}`, infoX, L.qamY + 76);
          } else if (handshakeActive) {
            const pct = Math.min(100, Math.round((handshakeTime / HANDSHAKE_TOTAL_SEC) * 100));
            ctx.fillStyle = '#ff2a85';
            ctx.fillText(`TRAIN: ${pct}%`, infoX, L.qamY + 76);
          } else if (handshakeConnected) {
            ctx.fillStyle = '#a3e635';
            ctx.fillText('CARRIER LOCKED', infoX, L.qamY + 76);
          } else {
            ctx.fillStyle = 'rgba(255, 230, 0, 0.72)';
            ctx.fillText('CLICK WATERFALL', infoX, L.qamY + 76);
            ctx.fillText('FOR 56K HANDSHAKE', infoX, L.qamY + 90);
          }
        }
      },

      dispose() {
        hangup();
        noiseBuffer = null;
        qamPoints.length = 0;
      },
    };
  },
};

export default modemPlugin;
