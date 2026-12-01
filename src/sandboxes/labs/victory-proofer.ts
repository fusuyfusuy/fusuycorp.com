/**
 * Greenroom Esoteric Lab — Victory Proofer Cryptographic Token Verifier (`victory-proofer`).
 * - Preserves 100% compatibility with the terminal `rabbithole` easter egg protocol
 *   (`../../utils/terminal/rabbithole.ts`: XOR-0x5A derived `SECRET_SALT`, RFC-2104
 *   HMAC-SHA256 `RABBITHOLE-<TS>-<NONCE>-<SIG>` tokens, and `_sys_vt_7a` localStorage key).
 * - ADR-005 REVISION HONEST FRAMING: Strictly framed as a **self-reported, tamper-evident**
 *   format + checksum verifier (the signing key ships inside the client bundle, so anyone
 *   can mint a token; it is a keepsake, not an identity or privilege proof).
 * - Zero-GC Canvas2D cryptographic ring & confetti/shockwave animation behind a crisp
 *   Creative Brutalist `stageSlotMode: 'overlay'` Vault UI + avalanche bit-flip matrix.
 * - Nyquist-clamped WebAudio confirmation chime & tamper buzzer via `host.audio`
 *   (`untrackNode` in `osc.onended`), with full `AbortController` teardown.
 */

import { clampFinite, warnOnce } from '../engine/diagnostics.ts';
import type {
  CanvasSize,
  ControlSpec,
  ControlValue,
  SandboxHostApi,
  SandboxPlugin,
  SandboxPluginInstance,
} from '../engine/types.ts';
import {
  RABBITHOLE_STORAGE_KEYS,
  SECRET_SALT,
  generateVictoryToken,
  hmacSha256,
  verifyVictoryToken,
} from '../../utils/terminal/rabbithole.ts';

type TamperMode = 'bitflip' | 'timestamp' | 'nonce';
type VisualMode = 'idle' | 'valid' | 'invalid';

interface TokenEnvelope {
  raw: string;
  timestampHex: string;
  nonceHex: string;
  signatureHex: string;
  entropyBitsPerByte: number;
  fnv1aHex: string;
}

interface AvalancheDiff {
  bitDiffs: number;
  totalBits: number;
  hammingRatio: number;
  bitFlags: Uint8Array;
}

const VALID_TOKEN_PATTERN = /^RABBITHOLE-([0-9A-Fa-f]{8})-([0-9A-Fa-f]{8})-([0-9A-Fa-f]{8})$/;

const NUM_PARTICLES = 160;
const PARTICLE_STRIDE = 8; // x, y, vx, vy, size, rot, rotSpeed, colorIdx
const PARTICLE_COLORS = ['#ffe600', '#00f0ff', '#ff2a85', '#10b981', '#ffffff', '#a855f7'] as const;

const VICTORY_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'telemetry',
    columns: 3,
    items: [
      { id: 'verdict', label: { tr: 'KARAR', en: 'VERDICT' }, value: 'READY', tone: 'yellow' },
      { id: 'hamming', label: { tr: 'HAMMİNG', en: 'HAMMING' }, value: '0/32', tone: 'cyan' },
      { id: 'entropy', label: { tr: 'ENTROPİ', en: 'ENTROPY' }, value: '--', tone: 'lime' },
    ],
  },
  {
    kind: 'text',
    id: 'token',
    label: { tr: 'ZAFER JETONU', en: 'VICTORY TOKEN' },
    value: '',
    monospace: true,
    placeholder: { tr: 'RABBITHOLE-XXXXXXXX-XXXXXXXX-XXXXXXXX', en: 'RABBITHOLE-XXXXXXXX-XXXXXXXX-XXXXXXXX' },
  },
  {
    kind: 'button',
    id: 'verify',
    label: { tr: '🔍 JETONU DOĞRULA', en: '🔍 VERIFY TOKEN' },
    variant: 'primary',
  },
  {
    kind: 'button',
    id: 'mintDemo',
    label: { tr: '🧪 ÖRNEK JETON BAS', en: '🧪 MINT DEMO TOKEN' },
    variant: 'accent',
  },
  {
    kind: 'button',
    id: 'autofill',
    label: { tr: '⚡ KAYITLI JETONU YÜKLE', en: '⚡ AUTO-FILL STORED' },
    variant: 'default',
  },
  {
    kind: 'button',
    id: 'tamperBitflip',
    label: { tr: '⚡ 1-BİT İMZA ÇEVİR', en: '⚡ FLIP 1 SIG BIT' },
    variant: 'danger',
  },
  {
    kind: 'button',
    id: 'tamperTimestamp',
    label: { tr: '⏱ ZAMAN DAMGASI SAHTELE', en: '⏱ FORGE TIMESTAMP' },
    variant: 'danger',
  },
  {
    kind: 'button',
    id: 'tamperNonce',
    label: { tr: '🎲 NONCE DEĞİŞTİR', en: '🎲 SUBSTITUTE NONCE' },
    variant: 'danger',
  },
];

/* -------------------------------------------------------------------------- */
/* Pure Cryptographic Telemetry & Tamper Helpers (Zero External Sandbox Deps) */
/* -------------------------------------------------------------------------- */

function computeFnv1a32(str: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).toUpperCase().padStart(8, '0');
}

function computeShannonEntropy(str: string): number {
  if (!str.length) return 0;
  const freq = new Map<number, number>();
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    freq.set(code, (freq.get(code) ?? 0) + 1);
  }
  let entropy = 0;
  const invLen = 1 / str.length;
  for (const count of freq.values()) {
    const p = count * invLen;
    entropy -= p * Math.log2(p);
  }
  return entropy;
}

function inspectTokenEnvelope(rawInput: string): TokenEnvelope {
  const raw = rawInput.trim();
  const match = VALID_TOKEN_PATTERN.exec(raw);
  const timestampHex = match ? match[1].toUpperCase() : '';
  const nonceHex = match ? match[2].toUpperCase() : '';
  const signatureHex = match ? match[3].toUpperCase() : '';
  return {
    raw,
    timestampHex,
    nonceHex,
    signatureHex,
    entropyBitsPerByte: computeShannonEntropy(raw),
    fnv1aHex: computeFnv1a32(raw),
  };
}

function hexToBits(hex: string, bitCount: number): Uint8Array {
  const out = new Uint8Array(bitCount);
  const clean = hex.replace(/[^0-9A-Fa-f]/g, '').toUpperCase();
  const hexChars = Math.ceil(bitCount / 4);
  const padded = clean.padEnd(hexChars, '0');
  for (let i = 0; i < bitCount; i++) {
    const nib = parseInt(padded[i >> 2] || '0', 16);
    const shift = 3 - (i & 3);
    out[i] = (nib >> shift) & 1;
  }
  return out;
}

function computeAvalancheDiff(expectedHex: string, providedHex: string, totalBits = 32): AvalancheDiff {
  const a = hexToBits(expectedHex, totalBits);
  const b = hexToBits(providedHex, totalBits);
  const flags = new Uint8Array(totalBits);
  let diffs = 0;
  for (let i = 0; i < totalBits; i++) {
    if (a[i] !== b[i]) {
      flags[i] = 1;
      diffs++;
    }
  }
  return {
    bitDiffs: diffs,
    totalBits,
    hammingRatio: totalBits > 0 ? diffs / totalBits : 0,
    bitFlags: flags,
  };
}

function applyTamperMutation(token: string, mode: TamperMode, step: number): string {
  const env = inspectTokenEnvelope(token);
  const ts = env.timestampHex || Math.floor(Date.now() / 1000).toString(16).toUpperCase().padStart(8, '0');
  const nonce = env.nonceHex || '475F1F80';
  const sig = env.signatureHex || hmacSha256(SECRET_SALT, `${ts}:${nonce}`).slice(0, 8);

  if (mode === 'bitflip') {
    const sigNum = parseInt(sig, 16) >>> 0;
    const bitPos = Math.abs(step) % 32;
    const flipped = (sigNum ^ (1 << bitPos)) >>> 0;
    return `RABBITHOLE-${ts}-${nonce}-${flipped.toString(16).toUpperCase().padStart(8, '0')}`;
  }
  if (mode === 'timestamp') {
    const tsNum = ((parseInt(ts, 16) >>> 0) + 3600) >>> 0;
    return `RABBITHOLE-${tsNum.toString(16).toUpperCase().padStart(8, '0')}-${nonce}-${sig}`;
  }
  const nonceNum = ((parseInt(nonce, 16) >>> 0) ^ (0x01010101 + (step & 0xff))) >>> 0;
  return `RABBITHOLE-${ts}-${nonceNum.toString(16).toUpperCase().padStart(8, '0')}-${sig}`;
}

async function verifyWebCryptoHmacSha256(keyStr: string, payloadStr: string): Promise<string | null> {
  if (typeof crypto === 'undefined' || !crypto.subtle) return null;
  try {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      enc.encode(keyStr),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(payloadStr));
    return Array.from(new Uint8Array(sigBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
  } catch (err) {
    warnOnce('victory-proofer:webcrypto', 'WebCrypto HMAC-SHA256 unavailable; using sync RFC-2104 engine', err);
    return null;
  }
}

/* -------------------------------------------------------------------------- */
/* Plugin Factory                                                             */
/* -------------------------------------------------------------------------- */

function createVictoryProoferInstance(host: SandboxHostApi): SandboxPluginInstance {
  const tr = host.locale === 'tr';
  const ac = new AbortController();

  let currentToken = '';
  let lastValidPayload = '66E1A8C0:475F1F80';
  let currentCertText = '';
  let bitflipStep = 0;
  let verifySeq = 0;
  let disposed = false;

  // Canvas visual telemetry state
  let viewW = 0;
  let viewH = 0;
  let visualMode: VisualMode = 'idle';
  let pulseEnergy = 0;
  let simTime = 0;
  const particles = new Float32Array(NUM_PARTICLES * PARTICLE_STRIDE);
  let particlesActive = 0;

  // StageSlot DOM refs
  let inputEl: HTMLInputElement | null = null;
  let noticeEl: HTMLDivElement | null = null;
  let resultBoxEl: HTMLDivElement | null = null;
  let successBoxEl: HTMLDivElement | null = null;
  let errorBoxEl: HTMLDivElement | null = null;
  let errorMsgEl: HTMLDivElement | null = null;
  let certLocalEl: HTMLDivElement | null = null;
  let certIsoEl: HTMLDivElement | null = null;
  let certNonceEl: HTMLDivElement | null = null;
  let certEntropyEl: HTMLDivElement | null = null;
  let certFnvEl: HTMLDivElement | null = null;
  let copyCertBtn: HTMLButtonElement | null = null;
  let avExpectedEl: HTMLDivElement | null = null;
  let avProvidedEl: HTMLDivElement | null = null;
  let avHammingEl: HTMLDivElement | null = null;
  let avEngineEl: HTMLDivElement | null = null;
  let avBitsEl: HTMLDivElement | null = null;

  function playVictoryChime(): void {
    if (host.audio.isMuted || host.audio.isDisposed) return;
    const ctx = host.audio.ctx;
    const master = host.audio.masterGain;
    if (!ctx || !master || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < freqs.length; i++) {
      const freq = host.audio.clampFreq(freqs[i], 80);
      const osc = host.audio.createOscillator('triangle', freq);
      if (!osc) continue;
      const gain = host.audio.trackNode(ctx.createGain());
      const t0 = now + i * 0.085;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.11, t0 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.85);

      osc.connect(gain);
      gain.connect(master);

      osc.onended = () => {
        osc.onended = null;
        host.audio.untrackNode(osc);
        host.audio.untrackNode(gain);
        try {
          osc.disconnect();
          gain.disconnect();
        } catch (err) {
          warnOnce('victory-proofer:audio-disconnect', 'Error disconnecting victory chime nodes', err);
        }
      };

      osc.start(t0);
      osc.stop(t0 + 0.9);
    }
  }

  function playTamperBuzzer(): void {
    if (host.audio.isMuted || host.audio.isDisposed) return;
    const ctx = host.audio.ctx;
    const master = host.audio.masterGain;
    if (!ctx || !master || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const fStart = host.audio.clampFreq(165, 40);
    const fEnd = host.audio.clampFreq(92, 40);
    const osc = host.audio.createOscillator('sawtooth', fStart);
    if (!osc) return;
    const gain = host.audio.trackNode(ctx.createGain());

    osc.frequency.setValueAtTime(fStart, now);
    osc.frequency.linearRampToValueAtTime(fEnd, now + 0.22);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

    osc.connect(gain);
    gain.connect(master);

    osc.onended = () => {
      osc.onended = null;
      host.audio.untrackNode(osc);
      host.audio.untrackNode(gain);
      try {
        osc.disconnect();
        gain.disconnect();
      } catch (err) {
        warnOnce('victory-proofer:buzzer-disconnect', 'Error disconnecting tamper buzzer nodes', err);
      }
    };

    osc.start(now);
    osc.stop(now + 0.27);
  }

  function spawnParticleBurst(valid: boolean): void {
    const cx = Math.max(120, viewW * 0.5);
    const cy = Math.max(100, viewH * 0.42);
    particlesActive = 1.0;
    for (let i = 0; i < NUM_PARTICLES; i++) {
      const b = i * PARTICLE_STRIDE;
      const angle = (i / NUM_PARTICLES) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const spd = valid ? 80 + Math.random() * 280 : 120 + Math.random() * 220;
      particles[b + 0] = cx + (Math.random() - 0.5) * 80;
      particles[b + 1] = cy + (Math.random() - 0.5) * 40;
      particles[b + 2] = Math.cos(angle) * spd;
      particles[b + 3] = valid ? Math.sin(angle) * spd - 140 : Math.sin(angle) * spd;
      particles[b + 4] = 4 + Math.random() * 7;
      particles[b + 5] = Math.random() * Math.PI * 2;
      particles[b + 6] = (Math.random() - 0.5) * 8;
      particles[b + 7] = valid ? i % PARTICLE_COLORS.length : 2; // magenta/crimson on tamper
    }
  }

  function showNotice(msg: string): void {
    if (!noticeEl) return;
    noticeEl.textContent = msg;
    noticeEl.style.display = msg ? 'block' : 'none';
  }

  function renderAvalanche(val: string): void {
    const env = inspectTokenEnvelope(val);
    const currentPayload =
      env.timestampHex && env.nonceHex ? `${env.timestampHex}:${env.nonceHex}` : lastValidPayload;

    const fullExpectedHmac = hmacSha256(SECRET_SALT, currentPayload);
    const expectedSig = fullExpectedHmac.slice(0, 8);
    const providedSig = env.signatureHex || '00000000';

    const refFullHmac = hmacSha256(SECRET_SALT, lastValidPayload);
    const isPayloadMutated = currentPayload !== lastValidPayload && providedSig === refFullHmac.slice(0, 8);
    const cmp = isPayloadMutated
      ? computeAvalancheDiff(refFullHmac, fullExpectedHmac, 32)
      : computeAvalancheDiff(expectedSig, providedSig, 32);

    const pct = (cmp.hammingRatio * 100).toFixed(1);
    host.setReadout('hamming', `${cmp.bitDiffs}/32 (${pct}%)`, cmp.bitDiffs === 0 ? 'lime' : 'pink');
    host.setReadout('entropy', `${env.entropyBitsPerByte.toFixed(2)} b/B`, 'cyan');

    if (avExpectedEl) avExpectedEl.textContent = expectedSig;
    if (avProvidedEl) {
      avProvidedEl.textContent = isPayloadMutated
        ? `${providedSig} (STALE vs ${expectedSig})`
        : providedSig;
    }
    if (avHammingEl) {
      avHammingEl.textContent = `${cmp.bitDiffs} / ${cmp.totalBits} bits (${pct}% diff)`;
    }

    if (avBitsEl) {
      avBitsEl.innerHTML = '';
      for (let i = 0; i < cmp.bitFlags.length; i++) {
        const cell = document.createElement('div');
        const flipped = cmp.bitFlags[i] === 1;
        cell.style.cssText = flipped
          ? 'height:10px;background:#ff2a85;border:1px solid #000;'
          : 'height:10px;background:rgba(16,185,129,0.68);border:1px solid #000;';
        cell.title = `Bit ${i}: ${flipped ? 'FLIPPED (1)' : 'MATCH (0)'}`;
        avBitsEl.appendChild(cell);
      }
    }

    const seq = ++verifySeq;
    void verifyWebCryptoHmacSha256(SECRET_SALT, currentPayload).then((webHex) => {
      if (disposed || seq !== verifySeq || !avEngineEl) return;
      avEngineEl.textContent =
        webHex && webHex === fullExpectedHmac ? 'WEBCRYPTO + RFC-2104 MATCH' : 'RFC-2104 SYNC ENGINE';
    });
  }

  function runVerification(rawToken: string): void {
    const val = rawToken.trim().slice(0, 160);
    currentToken = val;
    if (inputEl && inputEl.value !== val) inputEl.value = val;
    host.setParam('token', val);
    showNotice('');

    if (!val) {
      visualMode = 'idle';
      host.setReadout('verdict', 'READY', 'yellow');
      host.setStatus(tr ? 'HAZIR' : 'READY', 'yellow');
      if (resultBoxEl) resultBoxEl.style.display = 'none';
      return;
    }

    const env = inspectTokenEnvelope(val);
    const res = verifyVictoryToken(val);
    if (resultBoxEl) resultBoxEl.style.display = 'block';

    if (res.valid) {
      visualMode = 'valid';
      pulseEnergy = 1.0;
      if (env.timestampHex && env.nonceHex) {
        lastValidPayload = `${env.timestampHex}:${env.nonceHex}`;
      }

      const dateLocal = res.solveDateLocal || 'Verified';
      const dateIso = res.solveDateIso || 'Verified';
      const nonce = res.nonce || '0x475F1F80';
      const entropyStr = `${env.entropyBitsPerByte.toFixed(2)} bits/byte`;

      currentCertText = [
        '╔════════════════════════════════════════════════════════════╗',
        '║         FUSUYCORP VICTORY CERTIFICATE (SELF-REPORTED)      ║',
        '╠════════════════════════════════════════════════════════════╣',
        '║ SCOPE:      FORMAT + CHECKSUM ONLY (TAMPER-EVIDENT)        ║',
        `║ DATE LOCAL: ${dateLocal.padEnd(46)} ║`,
        `║ DATE ISO:   ${dateIso.padEnd(46)} ║`,
        `║ NONCE:      ${nonce.padEnd(46)} ║`,
        `║ ENTROPY:    ${entropyStr.padEnd(46)} ║`,
        `║ TOKEN:      ${val.padEnd(46)} ║`,
        '║ VALIDATION: HMAC-SHA256 CHECKSUM VERIFIED (EXIT 0)         ║',
        '║ NOTE: key ships in the page bundle - anyone can mint one.  ║',
        '╚════════════════════════════════════════════════════════════╝',
      ].join('\n');

      if (successBoxEl) successBoxEl.style.display = 'block';
      if (errorBoxEl) errorBoxEl.style.display = 'none';
      if (certLocalEl) certLocalEl.textContent = dateLocal;
      if (certIsoEl) certIsoEl.textContent = dateIso;
      if (certNonceEl) certNonceEl.textContent = nonce;
      if (certEntropyEl) certEntropyEl.textContent = entropyStr;
      if (certFnvEl) certFnvEl.textContent = `0x${env.fnv1aHex}`;

      host.setReadout('verdict', tr ? 'GEÇERLİ' : 'VALID', 'lime');
      host.setStatus(tr ? 'HMAC-SHA256 GEÇERLİ' : 'HMAC-SHA256 VALID', 'lime');

      renderAvalanche(val);
      spawnParticleBurst(true);
      playVictoryChime();
    } else {
      visualMode = 'invalid';
      pulseEnergy = 1.0;
      currentCertText = '';

      if (successBoxEl) successBoxEl.style.display = 'none';
      if (errorBoxEl) errorBoxEl.style.display = 'block';
      if (errorMsgEl) {
        errorMsgEl.textContent =
          res.error ||
          (tr
            ? 'Girdiğiniz jetonun HMAC-SHA256 imzası veya biçimi geçersiz.'
            : 'The HMAC-SHA256 signature or structure of the entered token is invalid.');
      }

      host.setReadout('verdict', tr ? 'UYUŞMAZ' : 'INVALID', 'pink');
      host.setStatus(tr ? 'İMZA UYUŞMAZLIĞI' : 'SIG MISMATCH', 'pink');

      renderAvalanche(val);
      spawnParticleBurst(false);
      playTamperBuzzer();
    }
  }

  function autofillStoredToken(): void {
    let stored: string | null = null;
    try {
      if (typeof localStorage !== 'undefined') {
        stored = localStorage.getItem(RABBITHOLE_STORAGE_KEYS.VICTORY_TOKEN);
      }
    } catch (err) {
      warnOnce('victory-proofer:storage', 'localStorage read failed', err);
    }

    if (stored) {
      runVerification(stored);
    } else {
      showNotice(
        tr
          ? 'Tarayıcıda kayıtlı zafer jetonu bulunamadı. Terminalde rabbithole görevini tamamlayın veya Örnek Jeton Bas butonunu kullanın.'
          : 'No stored victory token found in browser. Complete the terminal rabbithole quest or click Mint Demo Token.'
      );
    }
  }

  function runTamper(mode: TamperMode): void {
    const base =
      currentToken.trim().startsWith('RABBITHOLE-') ? currentToken.trim() : generateVictoryToken();
    const env = inspectTokenEnvelope(base);
    if (env.timestampHex && env.nonceHex) {
      lastValidPayload = `${env.timestampHex}:${env.nonceHex}`;
    }
    const mutated = applyTamperMutation(base, mode, bitflipStep++);
    runVerification(mutated);
  }

  function buildVaultUi(): void {
    if (typeof document === 'undefined' || !host.stageSlot) return;
    const signal = ac.signal;
    host.stageSlot.innerHTML = '';

    const overlay = document.createElement('div');
    overlay.style.cssText =
      'width:100%;height:100%;display:flex;align-items:center;justify-content:center;padding:16px;overflow-y:auto;box-sizing:border-box;pointer-events:none;';

    const card = document.createElement('div');
    card.style.cssText =
      'pointer-events:auto;width:100%;max-width:640px;background:rgba(10,11,15,0.93);border:3px solid #ffe600;box-shadow:6px 6px 0 #ffe600;color:#fff;font-family:"JetBrains Mono",ui-monospace,monospace;padding:18px;display:flex;flex-direction:column;gap:12px;';
    card.addEventListener('pointerdown', (e) => e.stopPropagation(), { signal });
    card.addEventListener('wheel', (e) => e.stopPropagation(), { signal, passive: true });

    // Header
    const head = document.createElement('div');
    head.style.cssText =
      'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;border-bottom:2px solid #27272a;padding-bottom:10px;';

    const title = document.createElement('div');
    title.textContent = tr ? 'VICTORY PROOFER // DOĞRULAYICI' : 'VICTORY PROOFER // VERIFIER';
    title.style.cssText = 'font-size:14px;font-weight:900;color:#ffe600;letter-spacing:0.06em;';

    const badge = document.createElement('span');
    badge.textContent = tr ? 'ÖZ-BEYAN · HMAC-SHA256' : 'SELF-REPORTED · HMAC-SHA256';
    badge.style.cssText =
      'font-size:10px;font-weight:800;color:#00f0ff;background:#000;border:1px solid #3f3f46;padding:2px 7px;';
    head.append(title, badge);

    // Input Row
    const inputRow = document.createElement('div');
    inputRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;';

    inputEl = document.createElement('input');
    inputEl.type = 'text';
    inputEl.maxLength = 160;
    inputEl.placeholder = 'RABBITHOLE-XXXXXXXX-XXXXXXXX-XXXXXXXX';
    inputEl.spellcheck = false;
    inputEl.autocomplete = 'off';
    inputEl.setAttribute('aria-label', tr ? 'Zafer jetonu girişi' : 'Victory token input');
    inputEl.style.cssText =
      'flex:1;min-width:220px;padding:9px 11px;background:#000;border:2px solid #52525b;color:#ffe600;font-family:inherit;font-size:12px;font-weight:700;outline:none;';
    inputEl.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Enter') {
          void host.audio.unlock();
          runVerification(inputEl?.value ?? '');
        }
      },
      { signal }
    );

    const verifyBtn = document.createElement('button');
    verifyBtn.type = 'button';
    verifyBtn.textContent = tr ? '🔍 JETONU DOĞRULA' : '🔍 VERIFY TOKEN';
    verifyBtn.style.cssText =
      'padding:9px 14px;background:#ffe600;color:#000;border:2px solid #000;font-weight:900;font-size:12px;cursor:pointer;';
    verifyBtn.addEventListener(
      'click',
      () => {
        void host.audio.unlock();
        runVerification(inputEl?.value ?? '');
      },
      { signal }
    );
    inputRow.append(inputEl, verifyBtn);

    // Quick utility row
    const utilRow = document.createElement('div');
    utilRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;';

    const mkBtn = (label: string, fg: string, onClick: () => void): HTMLButtonElement => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.style.cssText = `padding:5px 9px;background:#141418;color:${fg};border:1px solid #3f3f46;font-family:inherit;font-size:11px;font-weight:700;cursor:pointer;`;
      b.addEventListener(
        'click',
        () => {
          void host.audio.unlock();
          onClick();
        },
        { signal }
      );
      return b;
    };

    utilRow.append(
      mkBtn(tr ? '⚡ Kayıtlı Jeton' : '⚡ Auto-Fill Stored', '#00f0ff', () => autofillStoredToken()),
      mkBtn(tr ? '📋 Panodan Yapıştır' : '📋 Paste Clipboard', '#d4d4d8', async () => {
        try {
          if (typeof navigator !== 'undefined' && navigator.clipboard?.readText) {
            const txt = await navigator.clipboard.readText();
            const trimmed = txt.trim().slice(0, 160);
            if (!disposed && trimmed) runVerification(trimmed);
          } else {
            showNotice(tr ? 'Pano okuma izni yok.' : 'Clipboard API unavailable.');
          }
        } catch (err) {
          warnOnce('victory-proofer:clipboard-read', 'Clipboard readText denied', err);
          if (!disposed) {
            showNotice(
              tr
                ? 'Pano okuma izni verilmedi. Jetonu doğrudan kutuya yapıştırın.'
                : 'Clipboard read denied. Paste your token directly into the input box.'
            );
          }
        }
      }),
      mkBtn(tr ? '🧪 Örnek Jeton Bas' : '🧪 Mint Demo Token', '#ffe600', () => {
        runVerification(generateVictoryToken());
      }),
      mkBtn(tr ? '⚡ 1-Bit Çevir' : '⚡ 1-Bit Flip', '#ff2a85', () => runTamper('bitflip')),
      mkBtn(tr ? '⏱ Zaman Sahtele' : '⏱ Forge Timestamp', '#ff2a85', () => runTamper('timestamp')),
      mkBtn(tr ? '🎲 Nonce Değiştir' : '🎲 Swap Nonce', '#ff2a85', () => runTamper('nonce'))
    );

    // Honest ADR-005 REVISION disclosure (tamper-evident, self-reported)
    const disclaimer = document.createElement('p');
    disclaimer.style.cssText =
      'margin:0;font-size:10.5px;line-height:1.4;color:#a1a1aa;border-left:2px solid #52525b;padding-left:8px;';
    disclaimer.textContent = tr
      ? 'Bu doğrulayıcı yalnızca jetonun biçimini ve kurcalamaya duyarlı (tamper-evident) HMAC-SHA256 özetini denetler. İmzalama anahtarı sayfa paketiyle tarayıcıya gönderildiği için herkes jeton basabilir: öz-beyanlı bir hatıradır, kimlik veya yetki kanıtı değildir.'
      : 'This verifier checks token format and its tamper-evident HMAC-SHA256 checksum only. Because the signing key ships inside this page bundle, anyone can mint a token: it is a self-reported keepsake, not a proof of solving or privilege.';

    noticeEl = document.createElement('div');
    noticeEl.style.cssText =
      'display:none;padding:8px 10px;background:#ff2a85;color:#fff;border:2px solid #000;font-size:11px;font-weight:700;';

    // Result container
    resultBoxEl = document.createElement('div');
    resultBoxEl.style.cssText = 'display:none;flex-direction:column;gap:10px;';

    // Success certificate box
    successBoxEl = document.createElement('div');
    successBoxEl.style.cssText =
      'display:none;padding:12px;background:rgba(6,44,30,0.65);border:2px solid #10b981;font-size:11px;';

    const sHead = document.createElement('div');
    sHead.style.cssText =
      'display:flex;align-items:center;justify-content:space-between;gap:8px;border-bottom:1px solid #065f46;padding-bottom:6px;margin-bottom:8px;';

    const sTitle = document.createElement('strong');
    sTitle.textContent = tr ? '✔ ZAFER SERTİFİKASI (ÖZ-BEYAN)' : '✔ VICTORY CERTIFICATE (SELF-REPORTED)';
    sTitle.style.cssText = 'color:#34d399;font-size:12px;';

    copyCertBtn = document.createElement('button');
    copyCertBtn.type = 'button';
    copyCertBtn.textContent = tr ? '📜 Sertifikayı Kopyala' : '📜 Copy Certificate';
    copyCertBtn.style.cssText =
      'padding:3px 7px;background:#ffe600;color:#000;border:1px solid #000;font-weight:900;font-size:10px;cursor:pointer;';
    copyCertBtn.addEventListener(
      'click',
      async () => {
        if (!currentCertText) return;
        try {
          if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(currentCertText);
            if (disposed || !copyCertBtn) return;
            const orig = tr ? '📜 Sertifikayı Kopyala' : '📜 Copy Certificate';
            copyCertBtn.textContent = tr ? '✔ Kopyalandı!' : '✔ Copied!';
            host.setTimeout(() => {
              if (!disposed && copyCertBtn) copyCertBtn.textContent = orig;
            }, 1600);
          } else if (!disposed) {
            showNotice(tr ? 'Pano yazma API\'si kullanılamıyor.' : 'Clipboard write API unavailable.');
          }
        } catch (err) {
          warnOnce('victory-proofer:copy-cert', 'Clipboard writeText denied for certificate', err);
          if (!disposed) {
            showNotice(tr ? 'Pano yazma izni reddedildi.' : 'Clipboard write permission denied.');
          }
        }
      },
      { signal }
    );
    sHead.append(sTitle, copyCertBtn);

    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:6px;';

    const mkField = (lbl: string, color: string): HTMLDivElement => {
      const box = document.createElement('div');
      const l = document.createElement('div');
      l.textContent = lbl;
      l.style.cssText = 'color:#a1a1aa;font-size:10px;';
      const v = document.createElement('div');
      v.textContent = '--';
      v.style.cssText = `color:${color};font-weight:700;word-break:break-all;`;
      box.append(l, v);
      grid.appendChild(box);
      return v;
    };

    certLocalEl = mkField(tr ? 'Çözüm Zamanı (Yerel)' : 'Solved At (Local)', '#ffffff');
    certIsoEl = mkField(tr ? 'Zaman Damgası (UTC)' : 'Timestamp (UTC ISO)', '#00f0ff');
    certNonceEl = mkField(tr ? 'Entropi Nonce' : 'Entropy Nonce', '#ff2a85');
    certEntropyEl = mkField(tr ? 'Shannon Entropisi' : 'Shannon Entropy', '#ffe600');
    certFnvEl = mkField('FNV-1a (32-bit)', '#c084fc');
    const scopeEl = mkField(tr ? 'Doğrulama Kapsamı' : 'Verification Scope', '#34d399');
    scopeEl.textContent = tr
      ? 'YALNIZCA BİÇİM + ÖZET (YETKİ YOK)'
      : 'FORMAT + CHECKSUM ONLY (NO PRIVILEGE)';

    successBoxEl.append(sHead, grid);

    // Error box
    errorBoxEl = document.createElement('div');
    errorBoxEl.style.cssText =
      'display:none;padding:10px;background:rgba(69,10,10,0.65);border:2px solid #ef4444;color:#fca5a5;font-size:11px;';
    const errTitle = document.createElement('div');
    errTitle.textContent = tr ? '❌ KRİPTOGRAFİK İMZA UYUŞMAZLIĞI' : '❌ CRYPTOGRAPHIC SIGNATURE MISMATCH';
    errTitle.style.cssText = 'font-weight:900;color:#f87171;margin-bottom:4px;';
    errorMsgEl = document.createElement('div');
    errorMsgEl.style.cssText = 'color:#e4e4e7;';
    errorBoxEl.append(errTitle, errorMsgEl);

    // Avalanche bit matrix panel
    const avBox = document.createElement('div');
    avBox.style.cssText =
      'margin-top:8px;padding:10px;background:#111319;border:1px solid #3f3f46;font-size:10.5px;display:flex;flex-direction:column;gap:6px;';
    const avGrid = document.createElement('div');
    avGrid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:6px;';

    const mkAv = (lbl: string, color: string): HTMLDivElement => {
      const w = document.createElement('div');
      const l = document.createElement('div');
      l.textContent = lbl;
      l.style.cssText = 'color:#a1a1aa;font-size:9.5px;';
      const v = document.createElement('div');
      v.textContent = '--';
      v.style.cssText = `color:${color};font-weight:700;word-break:break-all;`;
      w.append(l, v);
      avGrid.appendChild(w);
      return v;
    };

    avExpectedEl = mkAv(tr ? 'Beklenen HMAC-SHA256:' : 'Expected HMAC-SHA256:', '#10b981');
    avProvidedEl = mkAv(tr ? 'Girdi Özeti:' : 'Provided Digest:', '#ff2a85');
    avHammingEl = mkAv(tr ? 'Hamming / Çığ Etkisi:' : 'Hamming / Avalanche:', '#ffe600');
    avEngineEl = mkAv(tr ? 'Kripto Motoru:' : 'Crypto Engine:', '#00f0ff');
    avEngineEl.textContent = 'RFC-2104 SYNC ENGINE';

    avBitsEl = document.createElement('div');
    avBitsEl.style.cssText = 'display:grid;grid-template-columns:repeat(16,minmax(0,1fr));gap:2px;';

    avBox.append(avGrid, avBitsEl);
    resultBoxEl.append(successBoxEl, errorBoxEl, avBox);

    card.append(head, inputRow, utilRow, disclaimer, noticeEl, resultBoxEl);
    overlay.appendChild(card);
    host.stageSlot.appendChild(overlay);

    // Pre-fill stored token silently if present
    try {
      if (typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem(RABBITHOLE_STORAGE_KEYS.VICTORY_TOKEN);
        if (stored && inputEl && !inputEl.value) {
          inputEl.value = stored;
          currentToken = stored;
          host.setParam('token', stored);
        }
      }
    } catch (err) {
      warnOnce('victory-proofer:init-storage', 'Unable to read stored victory token on mount', err);
    }
  }

  function renderBackdrop(ctx: CanvasRenderingContext2D): void {
    if (viewW <= 0 || viewH <= 0) return;

    ctx.fillStyle = '#050609';
    ctx.fillRect(0, 0, viewW, viewH);

    const cx = viewW * 0.5;
    const cy = viewH * 0.5;
    const baseR = Math.min(viewW, viewH) * 0.38;

    const ringColor =
      visualMode === 'valid'
        ? '#10b981'
        : visualMode === 'invalid'
          ? '#ff2a85'
          : '#ffe600';

    // Rotating cryptographic hash rings
    ctx.save();
    for (let ring = 0; ring < 3; ring++) {
      const r = baseR * (0.65 + ring * 0.24) + pulseEnergy * 18 * (ring + 1);
      const speed = (ring % 2 === 0 ? 1 : -1) * (0.25 + ring * 0.12);
      ctx.strokeStyle = ringColor;
      ctx.globalAlpha = 0.14 + pulseEnergy * 0.22;
      ctx.lineWidth = ring === 1 ? 2 : 1.2;
      ctx.setLineDash(ring === 1 ? [14, 10] : [6, 12]);
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(12, r), simTime * speed, simTime * speed + Math.PI * 1.65);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Active confetti / avalanche shockwave particles
    if (particlesActive > 0.01) {
      ctx.globalAlpha = Math.min(1, particlesActive);
      for (let i = 0; i < NUM_PARTICLES; i++) {
        const b = i * PARTICLE_STRIDE;
        const size = particles[b + 4];
        ctx.save();
        ctx.translate(particles[b + 0], particles[b + 1]);
        ctx.rotate(particles[b + 5]);
        ctx.fillStyle = PARTICLE_COLORS[particles[b + 7] | 0] || '#ffe600';
        ctx.fillRect(-size * 0.5, -size * 0.25, size, size * 0.5);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  buildVaultUi();
  host.setStatus(tr ? 'HAZIR' : 'READY', 'yellow');

  return {
    resize(size: CanvasSize) {
      viewW = size.width;
      viewH = size.height;
    },

    update(dt: number) {
      const safeDt = clampFinite(dt, 0, 0.1, 1 / 60);
      simTime += safeDt;
      pulseEnergy = Math.max(0, pulseEnergy - safeDt * 0.85);

      if (particlesActive > 0) {
        particlesActive = Math.max(0, particlesActive - safeDt * 0.28);
        const grav = visualMode === 'valid' ? 360 : 80;
        for (let i = 0; i < NUM_PARTICLES; i++) {
          const b = i * PARTICLE_STRIDE;
          particles[b + 0] += particles[b + 2] * safeDt;
          particles[b + 1] += particles[b + 3] * safeDt;
          particles[b + 3] += grav * safeDt;
          particles[b + 5] += particles[b + 6] * safeDt;
        }
      }
    },

    render() {
      const ctx = host.ctx2d;
      if (!ctx) return;
      renderBackdrop(ctx);
    },

    onControl(id: string, value: ControlValue) {
      if (id === 'token' && typeof value === 'string') {
        currentToken = value.slice(0, 160);
        if (inputEl && inputEl.value !== currentToken) {
          inputEl.value = currentToken;
        }
      }
    },

    onAction(id: string) {
      void host.audio.unlock();
      if (id === 'verify') {
        runVerification(inputEl ? inputEl.value : currentToken);
      } else if (id === 'mintDemo') {
        runVerification(generateVictoryToken());
      } else if (id === 'autofill') {
        autofillStoredToken();
      } else if (id === 'tamperBitflip') {
        runTamper('bitflip');
      } else if (id === 'tamperTimestamp') {
        runTamper('timestamp');
      } else if (id === 'tamperNonce') {
        runTamper('nonce');
      }
    },

    onReset() {
      currentToken = '';
      visualMode = 'idle';
      particlesActive = 0;
      pulseEnergy = 0;
      if (inputEl) inputEl.value = '';
      if (resultBoxEl) resultBoxEl.style.display = 'none';
      showNotice('');
      host.setParam('token', '');
      host.setReadout('verdict', 'READY', 'yellow');
      host.setReadout('hamming', '0/32', 'cyan');
      host.setReadout('entropy', '--', 'lime');
      host.setStatus(tr ? 'HAZIR' : 'READY', 'yellow');
    },

    dispose() {
      disposed = true;
      ac.abort();
      if (host.stageSlot) {
        host.stageSlot.innerHTML = '';
      }
      inputEl = null;
      noticeEl = null;
      resultBoxEl = null;
      successBoxEl = null;
      errorBoxEl = null;
      errorMsgEl = null;
      certLocalEl = null;
      certIsoEl = null;
      certNonceEl = null;
      certEntropyEl = null;
      certFnvEl = null;
      copyCertBtn = null;
      avExpectedEl = null;
      avProvidedEl = null;
      avHammingEl = null;
      avEngineEl = null;
      avBitsEl = null;
    },
  };
}

const victoryProoferPlugin: SandboxPlugin = {
  slug: 'victory-proofer',
  backend: 'canvas2d',
  hudTitle: { tr: 'VICTORY PROOFER // DOĞRULAYICI', en: 'VICTORY PROOFER // VERIFIER' },
  tip: {
    tr: 'Öz-beyanlı, kurcalamaya duyarlı HMAC-SHA256 jeton doğrulayıcı · Çığ etkisini test edin',
    en: 'Self-reported, tamper-evident HMAC-SHA256 token verifier · Test avalanche sensitivity',
  },
  accentColor: '#ffe600',
  controls: VICTORY_CONTROLS,
  context2dOptions: { alpha: false },
  maxDpr: 2,
  showTransport: false,
  showAudioToggle: true,
  stageSlotMode: 'overlay',
  cursor: 'default',
  create: createVictoryProoferInstance,
};

export default victoryProoferPlugin;
