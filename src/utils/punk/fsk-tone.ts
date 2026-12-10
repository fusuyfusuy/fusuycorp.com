/**
 * Compact Bell-202 Acoustic FSK Modem Tone Burst Synthesizer.
 * Modulates ASCII bytes (8N1 UART framing) into phase-continuous 1200/2200 Hz tones.
 * Zero network I/O; runs 100% locally in WebAudio with clean disconnect teardown.
 */

const MARK_HZ = 1200;
const SPACE_HZ = 2200;
const MAX_FSK_CHARS = 48;

export function encodeAsciiUartBits(text: string): Uint8Array {
  const clipped = text.slice(0, MAX_FSK_CHARS);
  const preamble = 10;
  const postamble = 8;
  const bits = new Uint8Array(preamble + clipped.length * 10 + postamble);
  let idx = 0;

  for (let i = 0; i < preamble; i++) bits[idx++] = 1;
  for (let c = 0; c < clipped.length; c++) {
    const code = clipped.charCodeAt(c) & 0xff;
    bits[idx++] = 0; // Start bit
    for (let b = 0; b < 8; b++) {
      bits[idx++] = (code >> b) & 1; // LSB-first
    }
    bits[idx++] = 1; // Stop bit
  }
  for (let i = 0; i < postamble; i++) bits[idx++] = 1;
  return bits;
}

export interface FskPlaybackHandle {
  durationSec: number;
  bitsCount: number;
  samples: Float32Array;
  stop: () => void;
}

export function playBell202Burst(
  ctx: AudioContext,
  text: string,
  opts: { baud?: number; gain?: number; onEnded?: () => void } = {}
): FskPlaybackHandle {
  const baud = opts.baud ?? 600;
  const gainLevel = opts.gain ?? 0.22;
  const payload = text.trim() || 'NO CARRIER';
  const bits = encodeAsciiUartBits(payload);
  const sampleRate = ctx.sampleRate;
  const samplesPerBit = Math.max(1, Math.round(sampleRate / baud));
  const totalSamples = bits.length * samplesPerBit;

  const buffer = ctx.createBuffer(1, totalSamples, sampleRate);
  const data = buffer.getChannelData(0);

  let phase = 0;
  const twoPi = Math.PI * 2;
  const fadeSamples = Math.min(Math.floor(sampleRate * 0.008), Math.floor(totalSamples / 4));

  for (let b = 0; b < bits.length; b++) {
    const freq = bits[b] === 1 ? MARK_HZ : SPACE_HZ;
    const step = (twoPi * freq) / sampleRate;
    const base = b * samplesPerBit;
    for (let s = 0; s < samplesPerBit; s++) {
      const i = base + s;
      let env = 1;
      if (i < fadeSamples) env = i / fadeSamples;
      else if (i > totalSamples - fadeSamples) env = (totalSamples - i) / fadeSamples;
      data[i] = Math.sin(phase) * env;
      phase += step;
      if (phase >= twoPi) phase -= twoPi;
    }
  }

  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const gainNode = ctx.createGain();
  gainNode.gain.value = gainLevel;

  src.connect(gainNode);
  gainNode.connect(ctx.destination);

  let stopped = false;
  const cleanup = () => {
    if (stopped) return;
    stopped = true;
    try {
      src.onended = null;
      src.stop();
    } catch {
      // Already stopped
    }
    try {
      src.disconnect();
      gainNode.disconnect();
    } catch {
      // Already disconnected
    }
  };

  src.onended = () => {
    cleanup();
    opts.onEnded?.();
  };

  src.start();

  return {
    durationSec: totalSamples / sampleRate,
    bitsCount: bits.length,
    samples: data,
    stop: cleanup,
  };
}
