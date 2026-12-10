/**
 * Greenroom Audio Lab — Bytebeat Algorithmic Code Synthesizer.
 * Ground-up WebAudio DSP + Canvas2D visualizer built on the Greenroom Engine:
 * - Zero eval / zero `new Function`: pure recursive-descent JS/C bitwise expression compiler
 *   with strict token allowlist, bounded AST complexity, and zero crashes on malformed formulas
 * - Curated classic bytebeat formula vault (Viznut 42, Sierpinski Harmony, The Crowd, Tejeez, etc.)
 * - Real-time 8kHz / 11kHz / 16kHz / 22kHz PCM synthesis via clean ring-buffered
 *   `AudioBufferSourceNode` lookahead scheduler with O(1) `untrackNode` + disconnect on `onended`
 * - Split live Oscilloscope + 256x256 Bitwise Byte-Plot carpet + 8-bit LED register visualizer
 * - Client-side RIFF/WAVE 16-bit PCM Blob export
 * - Preserves curated No-Plus Notice contract (ZERO plusOnly controls / no fake Plus Mode)
 */

import { clampFinite, warnOnce } from '../engine/diagnostics.ts';
import type { ControlSpec, KeyInput, SandboxHostApi, SandboxPlugin } from '../engine/types.ts';
import {
  compileBytebeatFormula,
  decodeFormulaHash,
  type EvalFn,
} from '../../utils/punk/bytebeat-core.ts';

type SynthMode = 'bytebeat' | 'signed' | 'floatbeat';
type VisMode = 'split' | 'scope' | 'bitplot';
type VaultId =
  | 'viznut_42'
  | 'sierpinski'
  | 'crowd'
  | 'tejeez'
  | 'xpansive'
  | 'lunar_arp'
  | 'acid_sine'
  | 'cyber_chase';

interface VaultEntry {
  formula: string;
  sampleRate: number;
  mode: SynthMode;
}

const FORMULA_VAULT: Record<VaultId, VaultEntry> = {
  viznut_42: {
    formula: 't * ((t >> 12 | t >> 8) & 63 & t >> 4)',
    sampleRate: 8000,
    mode: 'bytebeat',
  },
  sierpinski: {
    formula: 't & t >> 8',
    sampleRate: 8000,
    mode: 'bytebeat',
  },
  crowd: {
    formula: '((t << 1) ^ ((t << 1) + (t >> 7) & t >> 12)) | t >> (4 - (1 ^ 7 & (t >> 19))) | t >> 7',
    sampleRate: 8000,
    mode: 'bytebeat',
  },
  tejeez: {
    formula: '(t * (t >> 5 | t >> 8)) >> (t >> 16)',
    sampleRate: 8000,
    mode: 'bytebeat',
  },
  xpansive: {
    formula: '((t * (t >> 8 | t >> 9) & 46 & t >> 8)) ^ (t & t >> 13 | t >> 6)',
    sampleRate: 8000,
    mode: 'bytebeat',
  },
  lunar_arp: {
    formula: 't * ((t >> 9 | t >> 13) & 25 & t >> 6)',
    sampleRate: 11025,
    mode: 'bytebeat',
  },
  acid_sine: {
    formula: 'sin(t * 0.05) * 64 + ((t * (t >> 11 & t >> 8 & 123 & t >> 3)) & 127)',
    sampleRate: 11025,
    mode: 'bytebeat',
  },
  cyber_chase: {
    formula: '(t >> 6 | t | t >> (t >> 16)) * 10 + ((t >> 11) & 7)',
    sampleRate: 8000,
    mode: 'bytebeat',
  },
};

const ALLOWED_SAMPLE_RATES = new Set<number>([8000, 11025, 16000, 22050]);
const ALLOWED_MODES = new Set<SynthMode>(['bytebeat', 'signed', 'floatbeat']);
const ALLOWED_VIS = new Set<VisMode>(['split', 'scope', 'bitplot']);

function evalSample(fn: EvalFn, t: number, mode: SynthMode): { sample: number; byteVal: number } {
  let raw = 0;
  try {
    raw = fn(t);
  } catch (err) {
    warnOnce('bytebeat-eval-runtime', 'Bytebeat formula threw during evaluation', err);
    return { sample: 0, byteVal: 128 };
  }
  if (!Number.isFinite(raw)) return { sample: 0, byteVal: 128 };

  if (mode === 'floatbeat') {
    const s = clampFinite(raw, -1, 1, 0);
    return { sample: s, byteVal: Math.floor((s * 0.5 + 0.5) * 255) & 255 };
  }
  if (mode === 'signed') {
    const b = ((Math.floor(raw) + 128) & 255);
    return { sample: b / 127.5 - 1, byteVal: b };
  }
  const b = Math.floor(raw) & 255;
  return { sample: b / 127.5 - 1, byteVal: b };
}

function buildWavBlob(fn: EvalFn, mode: SynthMode, sampleRate: number, durationSec = 8): Blob {
  const sr = clampFinite(sampleRate, 8000, 44100, 8000);
  const numSamples = Math.floor(sr * durationSec);
  const dataSize = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sr, true);
  view.setUint32(28, sr * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  for (let i = 0; i < numSamples; i++) {
    const { sample } = evalSample(fn, i, mode);
    const pcm = Math.max(-32768, Math.min(32767, Math.round(sample * 30000)));
    view.setInt16(44 + i * 2, pcm, true);
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

/* -------------------------------------------------------------------------- */
/* Declarative Controls (ZERO plusOnly — curated No-Plus Notice preserved!)   */
/* -------------------------------------------------------------------------- */

const BYTEBEAT_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'bbTelemetry',
    columns: 3,
    items: [
      { id: 'tCounter', label: { tr: 'ZAMAN (t)', en: 'TIME (t)' }, value: '0', tone: 'yellow' },
      { id: 'rateOut', label: { tr: 'ÖRNEKLEME', en: 'RATE' }, value: '8000 Hz', tone: 'cyan' },
      { id: 'compileOut', label: { tr: 'DURUM', en: 'STATUS' }, value: 'OK', tone: 'lime' },
    ],
  },
  {
    kind: 'preset',
    id: 'vault',
    label: { tr: 'KLASİK FORMÜL KASASI', en: 'CLASSIC FORMULA VAULT' },
    activeId: 'viznut_42',
    columns: 2,
    options: [
      { id: 'viznut_42', label: { tr: 'Viznut 42', en: 'Viznut 42' } },
      { id: 'sierpinski', label: { tr: 'Sierpinski', en: 'Sierpinski' } },
      { id: 'crowd', label: { tr: 'The Crowd', en: 'The Crowd' } },
      { id: 'tejeez', label: { tr: 'Tejeez Pulse', en: 'Tejeez Pulse' } },
      { id: 'xpansive', label: { tr: 'Xpansive', en: 'Xpansive' } },
      { id: 'lunar_arp', label: { tr: 'Lunar Arp', en: 'Lunar Arp' } },
      { id: 'acid_sine', label: { tr: 'Acid Sine', en: 'Acid Sine' } },
      { id: 'cyber_chase', label: { tr: 'Cyber Chase', en: 'Cyber Chase' } },
    ],
  },
  {
    kind: 'text',
    id: 'formula',
    label: { tr: 'BYTEBEAT FORMÜLÜ f(t)', en: 'BYTEBEAT FORMULA f(t)' },
    value: FORMULA_VAULT.viznut_42.formula,
    placeholder: { tr: 'Örn: t * ((t >> 12 | t >> 8) & 63 & t >> 4)', en: 'e.g. t * ((t >> 12 | t >> 8) & 63 & t >> 4)' },
    multiline: true,
    rows: 3,
    monospace: true,
  },
  {
    kind: 'select',
    id: 'sampleRate',
    label: { tr: 'SAAT HIZI (SAMPLE RATE)', en: 'CLOCK SAMPLE RATE' },
    value: '8000',
    options: [
      { value: '8000', label: { tr: '8.000 Hz (Klasik 8-Bit)', en: '8,000 Hz (Classic 8-Bit)' } },
      { value: '11025', label: { tr: '11.025 Hz (Demoscene)', en: '11,025 Hz (Demoscene)' } },
      { value: '16000', label: { tr: '16.000 Hz (Parlak)', en: '16,000 Hz (Crisp)' } },
      { value: '22050', label: { tr: '22.050 Hz (Hi-Speed)', en: '22,050 Hz (Hi-Speed)' } },
    ],
  },
  {
    kind: 'select',
    id: 'mode',
    label: { tr: 'DALGA KODLAMA', en: 'PCM ENCODING' },
    value: 'bytebeat',
    options: [
      { value: 'bytebeat', label: { tr: 'Bytebeat (0..255)', en: 'Bytebeat (0..255)' } },
      { value: 'signed', label: { tr: 'İşaretli (-128..127)', en: 'Signed (-128..127)' } },
      { value: 'floatbeat', label: { tr: 'Floatbeat (-1..+1)', en: 'Floatbeat (-1..+1)' } },
    ],
  },
  {
    kind: 'select',
    id: 'visMode',
    label: { tr: 'GÖRSELLEŞTİRME', en: 'VISUALIZER' },
    value: 'split',
    options: [
      { value: 'split', label: { tr: 'Bölünmüş (Halı + Skop)', en: 'Split (Bit-Plot + Scope)' } },
      { value: 'scope', label: { tr: 'Canlı Osiloskop', en: 'Live Oscilloscope' } },
      { value: 'bitplot', label: { tr: '2D Bitwise Halı', en: '2D Bitwise Carpet' } },
    ],
  },
  {
    kind: 'button',
    id: 'togglePlay',
    label: { tr: '▶ SENTEZLE / DURDUR (SPACE)', en: '▶ SYNTHESIZE / STOP (SPACE)' },
    variant: 'primary',
  },
  {
    kind: 'button',
    id: 'resetT',
    label: { tr: '↺ t = 0 SIFIRLA', en: '↺ RESET t = 0' },
    variant: 'default',
  },
  {
    kind: 'button',
    id: 'exportWav',
    label: { tr: '⬇ 8s WAV İNDİR', en: '⬇ EXPORT 8s WAV' },
    variant: 'accent',
  },
];

const BITPLOT_W = 256;
const BITPLOT_H = 128;

const bytebeatPlugin: SandboxPlugin = {
  slug: 'bytebeat',
  backend: 'canvas2d',
  hudTitle: { tr: 'BYTEBEAT KOD SENTEZLEYİCİ', en: 'BYTEBEAT CODE SYNTH' },
  tip: {
    tr: '💡 İPUCU: t değişkeniyle bitwise (+ - * / % & | ^ ~ << >> ? :) veya sin/cos yazın. Tuvale tıklayarak sesi başlatın.',
    en: '💡 TIP: Write bitwise math (+ - * / % & | ^ ~ << >> ? :) or sin/cos over t. Click stage or press Space to play.',
  },
  accentColor: '#ffe600',
  controls: BYTEBEAT_CONTROLS,
  cursor: 'pointer',
  maxDpr: 2,
  maxDt: 0.05,
  showTransport: true,
  showAudioToggle: true,

  create(host: SandboxHostApi) {
    let width = Math.max(320, host.getSize().width || 800);
    let height = Math.max(240, host.getSize().height || 600);

    let formulaText = FORMULA_VAULT.viznut_42.formula;
    let compiledFn: EvalFn = (t) => (t * (((t >> 12) | (t >> 8)) & 63 & (t >> 4)));
    let compileError: string | null = null;

    let sampleRate = 8000;
    let mode: SynthMode = 'bytebeat';
    let visMode: VisMode = 'split';

    let playing = false;
    let sampleCursor = 0;
    let visualCursor = 0;
    let nextChunkAudioTime = 0;
    let lastByte = 128;
    let lastReadoutTime = 0;

    let outFilter: BiquadFilterNode | null = null;
    let activeSources = new Set<AudioBufferSourceNode>();
    const pendingBlobUrls = new Set<string>();

    // Ring buffer for live waveform + 2D bitplot carpet
    const scopeRing = new Float32Array(512);
    let scopeHead = 0;
    const bitPlotAux = host.createAuxCanvas(BITPLOT_W, BITPLOT_H);
    let bitPlotCol = 0;
    let bitPlotImg: ImageData | null = null;
    if (bitPlotAux) {
      bitPlotImg = bitPlotAux.ctx.createImageData(BITPLOT_W, BITPLOT_H);
    }

    function applyFormula(nextFormula: string): void {
      formulaText = nextFormula;
      const res = compileBytebeatFormula(nextFormula);
      if (res.ok) {
        compiledFn = res.fn;
        compileError = null;
        host.setReadout('compileOut', 'OK', 'lime');
      } else {
        compileError = res.error;
        host.setReadout('compileOut', 'ERR', 'pink');
      }
    }

    function loadVault(id: VaultId): void {
      const entry = FORMULA_VAULT[id];
      if (!entry) return;
      sampleRate = entry.sampleRate;
      mode = entry.mode;
      sampleCursor = 0;
      visualCursor = 0;
      host.setParam('formula', entry.formula);
      host.setParam('sampleRate', String(entry.sampleRate));
      host.setParam('mode', entry.mode);
      host.setActivePreset('vault', id);
      applyFormula(entry.formula);
      host.setReadout('rateOut', `${sampleRate} Hz`, 'cyan');
    }

    function stopAllScheduledChunks(): void {
      for (const src of activeSources) {
        host.audio.untrackNode(src);
        try {
          src.stop();
        } catch (err) {
          warnOnce('bytebeat-stop-chunk', 'Stopping bytebeat chunk failed', err);
        }
        try {
          src.disconnect();
        } catch (err) {
          warnOnce('bytebeat-disc-chunk', 'Disconnecting bytebeat chunk failed', err);
        }
      }
      activeSources.clear();
      nextChunkAudioTime = 0;
    }

    async function ensureFilterBus(): Promise<BiquadFilterNode | null> {
      const ctx = await host.audio.unlock();
      if (!ctx || !host.audio.masterGain || host.audio.isDisposed) return null;
      if (!outFilter) {
        outFilter = host.audio.createFilter('lowpass', host.audio.clampFreq(sampleRate * 0.48, 400), 0.7);
        if (!outFilter) return null;
        outFilter.connect(host.audio.masterGain);
      }
      host.audio.rampParam(outFilter.frequency, host.audio.clampFreq(sampleRate * 0.48, 400), 0.02);
      return outFilter;
    }

    function pushVisualSample(sample: number, byteVal: number): void {
      scopeRing[scopeHead] = sample;
      scopeHead = (scopeHead + 1) & (scopeRing.length - 1);
      lastByte = byteVal;

      if (bitPlotImg) {
        const y = Math.min(BITPLOT_H - 1, Math.max(0, Math.floor((byteVal / 255) * (BITPLOT_H - 1))));
        const data = bitPlotImg.data;
        // Clear column slightly before plotting
        for (let row = 0; row < BITPLOT_H; row++) {
          const p = (row * BITPLOT_W + bitPlotCol) * 4;
          const dist = Math.abs(row - y);
          if (dist === 0) {
            data[p] = 255;
            data[p + 1] = 230;
            data[p + 2] = 0;
            data[p + 3] = 255;
          } else if (dist <= 2) {
            data[p] = 0;
            data[p + 1] = 240;
            data[p + 2] = 255;
            data[p + 3] = 170;
          } else {
            data[p] = (byteVal >> 1) & 63;
            data[p + 1] = (byteVal >> 2) & 48;
            data[p + 2] = (byteVal & 31) + 18;
            data[p + 3] = 255;
          }
        }
        bitPlotCol = (bitPlotCol + 1) % BITPLOT_W;
      }
    }

    /** Schedule contiguous ~64ms PCM buffers ahead of ctx.currentTime (ring-buffered AudioBufferSourceNode). */
    function pumpAudioChunks(): void {
      const ctx = host.audio.ctx;
      if (!ctx || !outFilter || !playing || host.audio.isDisposed) return;

      const ctxSr = Math.max(8000, Math.round(ctx.sampleRate || 44100));
      const chunkSec = 0.064;
      const chunkFrames = Math.max(512, Math.floor(ctxSr * chunkSec));
      const lookaheadSec = 0.16;
      const now = ctx.currentTime;

      if (nextChunkAudioTime < now + 0.01) {
        nextChunkAudioTime = now + 0.02;
      }

      let chunksQueued = 0;
      while (nextChunkAudioTime < now + lookaheadSec && chunksQueued < 4 && activeSources.size < 8) {
        const buf = ctx.createBuffer(1, chunkFrames, ctxSr);
        const chData = buf.getChannelData(0);
        const stepRatio = sampleRate / ctxSr;
        let lastT = -1;
        let heldSample = 0;
        let heldByte = 128;

        for (let i = 0; i < chunkFrames; i++) {
          const tInt = Math.floor(sampleCursor);
          if (tInt !== lastT) {
            lastT = tInt;
            const res = evalSample(compiledFn, tInt, mode);
            heldSample = res.sample;
            heldByte = res.byteVal;
            if ((tInt & 3) === 0) {
              pushVisualSample(heldSample, heldByte);
            }
          }
          chData[i] = heldSample * 0.42;
          sampleCursor += stepRatio;
        }

        const src = host.audio.trackNode(ctx.createBufferSource());
        src.buffer = buf;
        src.connect(outFilter);
        activeSources.add(src);
        src.onended = () => {
          activeSources.delete(src);
          host.audio.untrackNode(src);
          try {
            src.disconnect();
          } catch (err) {
            warnOnce('bytebeat-onended', 'Bytebeat buffer source disconnect failed', err);
          }
        };
        src.start(nextChunkAudioTime);
        nextChunkAudioTime += chunkFrames / ctxSr;
        chunksQueued++;
      }
    }

    function togglePlay(): void {
      playing = !playing;
      if (playing) {
        void ensureFilterBus().then((ready) => {
          if (ready && playing) {
            nextChunkAudioTime = 0;
            pumpAudioChunks();
          }
        });
        host.setStatus('SYNTHESIZING', 'lime');
      } else {
        stopAllScheduledChunks();
        host.setStatus('STOPPED', 'cyan');
      }
    }

    function triggerWavExport(): void {
      if (typeof Blob === 'undefined' || typeof URL === 'undefined' || typeof document === 'undefined') {
        warnOnce('bytebeat-export-headless', 'WAV export skipped in non-DOM environment');
        return;
      }
      try {
        const blob = buildWavBlob(compiledFn, mode, sampleRate, 8);
        const url = URL.createObjectURL(blob);
        pendingBlobUrls.add(url);
        const a = document.createElement('a');
        a.href = url;
        a.download = `bytebeat-${sampleRate}hz.wav`;
        a.click();
        host.setTimeout(() => {
          if (pendingBlobUrls.delete(url)) {
            URL.revokeObjectURL(url);
          }
        }, 2000);
        host.setStatus('WAV SAVED', 'yellow');
      } catch (err) {
        warnOnce('bytebeat-export-fail', 'WAV export failed', err);
      }
    }

    // Hydrate #bb=<base64url> handoff if launched from home BootlegDeck or terminal remix
    const hashFormula = typeof window !== 'undefined' ? decodeFormulaHash(window.location.hash) : null;
    if (hashFormula) {
      formulaText = hashFormula;
      host.setParam('formula', hashFormula);
    }

    // Initial compile & seed visual carpet
    applyFormula(formulaText);
    for (let i = 0; i < 256; i++) {
      const res = evalSample(compiledFn, i * 8, mode);
      pushVisualSample(res.sample, res.byteVal);
    }
    host.setStatus('STANDBY', 'cyan');

    return {
      resize(next) {
        width = Math.max(0, next.width);
        height = Math.max(0, next.height);
      },

      onControl(id, value) {
        switch (id) {
          case 'formula':
            applyFormula(String(value ?? ''));
            break;
          case 'sampleRate': {
            const parsed = Math.round(clampFinite(value, 8000, 22050, 8000));
            if (ALLOWED_SAMPLE_RATES.has(parsed)) {
              sampleRate = parsed;
              host.setReadout('rateOut', `${sampleRate} Hz`, 'cyan');
              if (outFilter) {
                host.audio.rampParam(outFilter.frequency, host.audio.clampFreq(sampleRate * 0.48, 400), 0.02);
              }
            }
            break;
          }
          case 'mode': {
            const raw = String(value) as SynthMode;
            if (ALLOWED_MODES.has(raw)) mode = raw;
            break;
          }
          case 'visMode': {
            const raw = String(value) as VisMode;
            if (ALLOWED_VIS.has(raw)) visMode = raw;
            break;
          }
        }
      },

      onPreset(controlId, presetId) {
        if (controlId === 'vault' && Object.prototype.hasOwnProperty.call(FORMULA_VAULT, presetId)) {
          loadVault(presetId as VaultId);
        }
      },

      onAction(id) {
        if (id === 'togglePlay') {
          togglePlay();
        } else if (id === 'resetT') {
          sampleCursor = 0;
          visualCursor = 0;
        } else if (id === 'exportWav') {
          triggerWavExport();
        }
      },

      onReset() {
        stopAllScheduledChunks();
        playing = false;
        loadVault('viznut_42');
        host.setStatus('STANDBY', 'cyan');
      },

      onPointerDown() {
        togglePlay();
      },

      onKeyDown(k: KeyInput) {
        if (k.ctrlKey || k.metaKey || k.altKey) return;
        if (k.repeat) return;
        if (k.code === 'Space') {
          k.preventDefault();
          togglePlay();
        } else if (k.key === 'm' || k.key === 'M') {
          host.audio.toggleMute();
        }
      },

      update(dt, elapsed) {
        if (playing) {
          if (host.audio.ctx && outFilter) {
            pumpAudioChunks();
          } else {
            // Headless / blocked AudioContext visual advance fallback
            const steps = Math.min(128, Math.max(8, Math.floor(dt * sampleRate * 0.25)));
            for (let i = 0; i < steps; i++) {
              const tInt = Math.floor(sampleCursor);
              const res = evalSample(compiledFn, tInt, mode);
              pushVisualSample(res.sample, res.byteVal);
              sampleCursor += 4;
            }
          }
        } else {
          // Gentle preview scan when idle so the stage is never dead
          visualCursor += dt * 40;
          const res = evalSample(compiledFn, Math.floor(visualCursor) * 16, mode);
          pushVisualSample(res.sample, res.byteVal);
        }

        if (bitPlotAux && bitPlotImg) {
          bitPlotAux.ctx.putImageData(bitPlotImg, 0, 0);
        }

        if (elapsed - lastReadoutTime >= 0.08) {
          lastReadoutTime = elapsed;
          const displayT = Math.floor(playing ? sampleCursor : visualCursor * 16);
          host.setReadout('tCounter', String(displayT), 'yellow');
          host.setReadout('rateOut', `${sampleRate} Hz`, 'cyan');
        }
      },

      render() {
        const ctx = host.ctx2d;
        if (!ctx || width <= 0 || height <= 0) return;

        ctx.fillStyle = '#07070c';
        ctx.fillRect(0, 0, width, height);

        const pad = 14;
        const innerW = Math.max(40, width - pad * 2);
        const footerH = 44;
        const usableH = Math.max(80, height - pad * 2 - footerH - 8);

        const showBitplot = visMode === 'split' || visMode === 'bitplot';
        const showScope = visMode === 'split' || visMode === 'scope';
        const plotH = visMode === 'split' ? Math.floor(usableH * 0.52) : usableH;
        const scopeY = visMode === 'split' ? pad + plotH + 10 : pad;
        const scopeH = visMode === 'split' ? usableH - plotH - 10 : usableH;

        // 1. 2D Bitwise Carpet
        if (showBitplot) {
          ctx.fillStyle = '#0d0c16';
          ctx.fillRect(pad, pad, innerW, plotH);
          if (bitPlotAux) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(bitPlotAux.canvas, pad, pad, innerW, plotH);
            ctx.imageSmoothingEnabled = true;
          }
          // Scanline cursor
          const scanX = pad + (bitPlotCol / BITPLOT_W) * innerW;
          ctx.strokeStyle = '#ff2a85';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(scanX, pad);
          ctx.lineTo(scanX, pad + plotH);
          ctx.stroke();

          ctx.strokeStyle = '#ffe600';
          ctx.lineWidth = 2;
          ctx.strokeRect(pad, pad, innerW, plotH);

          ctx.fillStyle = 'rgba(0,0,0,0.72)';
          ctx.fillRect(pad + 8, pad + 8, 176, 20);
          ctx.fillStyle = '#ffe600';
          ctx.font = '900 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'left';
          ctx.fillText('2D BITWISE BYTE-PLOT', pad + 14, pad + 21);
        }

        // 2. Live Oscilloscope Ribbon
        if (showScope) {
          ctx.fillStyle = '#0c0e14';
          ctx.fillRect(pad, scopeY, innerW, scopeH);

          // Center hairline
          const midY = scopeY + scopeH * 0.5;
          ctx.strokeStyle = 'rgba(0, 240, 255, 0.16)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(pad, midY);
          ctx.lineTo(pad + innerW, midY);
          ctx.stroke();

          // Waveform trace
          ctx.strokeStyle = playing ? '#00f0ff' : '#ffe600';
          ctx.lineWidth = 2;
          ctx.beginPath();
          const len = scopeRing.length;
          for (let i = 0; i < len; i++) {
            const idx = (scopeHead + i) & (len - 1);
            const sx = pad + (i / (len - 1)) * innerW;
            const sy = midY - scopeRing[idx] * (scopeH * 0.42);
            if (i === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.stroke();

          ctx.strokeStyle = '#00f0ff';
          ctx.lineWidth = 2;
          ctx.strokeRect(pad, scopeY, innerW, scopeH);

          // 8-Bit Register LED Strip (b7..b0)
          const ledSize = 14;
          const stripW = 8 * (ledSize + 4);
          const ledX0 = pad + innerW - stripW - 8;
          const ledY = scopeY + 8;
          for (let bit = 7; bit >= 0; bit--) {
            const on = ((lastByte >> bit) & 1) === 1;
            const lx = ledX0 + (7 - bit) * (ledSize + 4);
            ctx.fillStyle = on ? '#ffe600' : '#1b1d28';
            ctx.fillRect(lx, ledY, ledSize, ledSize);
            ctx.strokeStyle = on ? '#000' : 'rgba(255,255,255,0.22)';
            ctx.lineWidth = 1;
            ctx.strokeRect(lx, ledY, ledSize, ledSize);
          }
        }

        // 3. Formula Status & Error Footer Bar
        const footerY = height - pad - footerH;
        ctx.fillStyle = compileError ? '#2a0d19' : '#11131c';
        ctx.fillRect(pad, footerY, innerW, footerH);
        ctx.strokeStyle = compileError ? '#ff2a85' : playing ? '#a3e635' : '#ffe600';
        ctx.lineWidth = 2;
        ctx.strokeRect(pad, footerY, innerW, footerH);

        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        if (compileError) {
          ctx.fillStyle = '#ff2a85';
          ctx.fillText(`ERR: ${compileError.slice(0, 88)}`, pad + 10, footerY + 26);
        } else {
          ctx.fillStyle = '#a3e635';
          const statusPrefix = playing ? '▶ LIVE: ' : '⏸ READY: ';
          const preview = `${statusPrefix}${formulaText.replace(/\s+/g, ' ').slice(0, 74)}`;
          ctx.fillText(preview, pad + 10, footerY + 26);
        }
      },

      dispose() {
        playing = false;
        stopAllScheduledChunks();
        for (const url of pendingBlobUrls) {
          URL.revokeObjectURL(url);
        }
        pendingBlobUrls.clear();
        outFilter = null;
      },
    };
  },
};

export default bytebeatPlugin;
