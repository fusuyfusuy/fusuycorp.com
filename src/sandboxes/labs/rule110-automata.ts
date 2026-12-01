/**
 * Greenroom Automata Lab — Elementary Cellular Automaton & Rule 110 Turing Collider.
 * Ground-up pure TypedArray implementation (Wolfram / Matthew Cook 2004):
 * - Full 256-rule elementary CA selector (Rule 110, 30, 90, 184, 54, 73, or any 0..255)
 * - Live interactive 8-bit lookup table bar rendered at top of canvas (click any bit to toggle!)
 * - Exact 14-cell toroidal ether tiling (TAPE_W = 224 = 16 * 14) with phase-invariant
 *   ether background filter highlighting gliders, spaceships, and collision sparks
 * - Glider-gun / colliding spaceship injection (A-glider & B-glider packets)
 * - Ambient row-entropy WebAudio sonification via host.audio (Nyquist-clamped, O(1) cleanup)
 */

import { clampFinite, warnOnce } from '../engine/diagnostics.ts';
import type {
  AuxCanvasHandle,
  ControlSpec,
  PointerInput,
  SandboxHostApi,
  SandboxPlugin,
} from '../engine/types.ts';

type InitMode = 'collider' | 'single' | 'random' | 'gun';

const TAPE_W = 224; // Exact multiple of 14 (16 * 14) for seamless Rule 110 ether tiling
const HISTORY_H = 168;
const RULE_BAR_H = 56;

// Exact spatial period-14 Rule 110 ether pattern (temporal period 7, shift +4/gen)
const ETHER_TILE = new Uint8Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 1, 1, 1]);

// Precompute all 14 phase-shifted 7-bit windows of the Rule 110 ether for O(1) local matching
const ETHER_WINDOW_7 = new Uint8Array(128);
for (let phase = 0; phase < 14; phase++) {
  let bits = 0;
  for (let k = 0; k < 7; k++) {
    bits = (bits << 1) | ETHER_TILE[(phase + k) % 14];
  }
  ETHER_WINDOW_7[bits] = 1;
}

// Ambient minor pentatonic frequencies for row-entropy WebAudio sonification
const AMBIENT_SCALE_HZ = [
  146.83, 174.61, 196.0, 220.0, 261.63, 293.66, 349.23, 392.0, 440.0, 523.25, 587.33,
];

function packRGBA(r: number, g: number, b: number, a = 255): number {
  return ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
}

const COL_BG = packRGBA(7, 9, 15);
const COL_CELL_STD = packRGBA(255, 230, 0);      // Classic yellow active cell
const COL_ETHER_ON = packRGBA(28, 36, 52);       // Dimmed Rule 110 ether (1)
const COL_ETHER_OFF = packRGBA(8, 11, 18);       // Dimmed Rule 110 ether (0)
const COL_GLIDER_ON = packRGBA(255, 230, 0);     // Bright neon yellow spaceship bit
const COL_GLIDER_CYAN = packRGBA(0, 245, 255);   // High-energy collision / left glider
const COL_GLIDER_PINK = packRGBA(255, 42, 133);  // Structural defect / reaction core

const RULE110_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'telemetry',
    columns: 3,
    items: [
      { id: 'ruleBin', label: { tr: 'KURAL', en: 'RULE' }, value: '110', tone: 'yellow' },
      { id: 'gen', label: { tr: 'SATIR', en: 'GEN' }, value: '0', tone: 'cyan' },
      { id: 'entropy', label: { tr: 'ENTROPİ', en: 'ENTROPY' }, value: '0.00', tone: 'pink' },
    ],
  },
  {
    kind: 'preset',
    id: 'rulePreset',
    label: { tr: 'WOLFRAM KURAL KASASI', en: 'WOLFRAM RULE VAULT' },
    activeId: 'r110',
    columns: 3,
    options: [
      { id: 'r110', label: { tr: 'RULE 110', en: 'RULE 110' } },
      { id: 'r30', label: { tr: 'RULE 30', en: 'RULE 30' } },
      { id: 'r90', label: { tr: 'RULE 90', en: 'RULE 90' } },
      { id: 'r184', label: { tr: 'RULE 184', en: 'RULE 184' } },
      { id: 'r54', label: { tr: 'RULE 54', en: 'RULE 54' } },
      { id: 'r73', label: { tr: 'RULE 73', en: 'RULE 73' } },
    ],
  },
  {
    kind: 'slider',
    id: 'ruleNumber',
    label: { tr: 'KURAL NUMARASI (0–255)', en: 'RULE NUMBER (0–255)' },
    min: 0,
    max: 255,
    step: 1,
    value: 110,
  },
  {
    kind: 'slider',
    id: 'rowsPerSec',
    label: { tr: 'EVRİM HIZI (SATIR/SN)', en: 'EVOLUTION RATE' },
    min: 2,
    max: 60,
    step: 1,
    value: 24,
    unit: 'Hz',
  },
  {
    kind: 'select',
    id: 'initMode',
    label: { tr: 'BAŞLANGIÇ KONFİGÜRASYONU', en: 'INITIAL STATE' },
    value: 'collider',
    options: [
      { value: 'collider', label: { tr: '⚡ Eter + Planör Çarpıştırıcı', en: '⚡ Ether + Glider Collider' } },
      { value: 'gun', label: { tr: '🔫 Periyodik Planör Tabancası', en: '🔫 Periodic Glider Gun' } },
      { value: 'single', label: { tr: '🔹 Tek Merkez Hücre', en: '🔹 Single Center Impulse' } },
      { value: 'random', label: { tr: '🎲 Rastgele Bit Çorbası', en: '🎲 Random Bit Soup' } },
    ],
  },
  {
    kind: 'toggle',
    id: 'etherFilter',
    label: { tr: 'ETER ARKA PLAN FİLTRESİ', en: 'ETHER BACKGROUND FILTER' },
    value: true,
  },
  {
    kind: 'button',
    id: 'injectGliders',
    label: { tr: '🛸 PLANÖR ÇİFTİ ATEŞLE', en: '🛸 INJECT GLIDER PAIR' },
    variant: 'primary',
  },
  {
    kind: 'button',
    id: 'reseed',
    label: { tr: '🔄 YENİDEN BAŞLAT', en: '🔄 RESEED TAPE' },
    variant: 'default',
  },
];

const rule110Plugin: SandboxPlugin = {
  slug: 'rule110-automata',
  backend: 'canvas2d',
  hudTitle: { tr: 'RULE 110 TURING HUD', en: 'RULE 110 TURING HUD' },
  tip: {
    tr: '💡 İPUCU: Üstteki 8 bitlik kural tablosuna tıklayarak kural bitlerini canlı değiştirin; aşağıya tıklayıp planör ateşleyin.',
    en: '💡 TIP: Click the 8-bit rule table at the top to flip bits live; click spacetime below to inject gliders.',
  },
  accentColor: '#ffe600',
  controls: RULE110_CONTROLS,
  cursor: 'crosshair',
  maxDpr: 2,
  maxDt: 0.05,
  showTransport: true,
  showAudioToggle: true,

  create(host: SandboxHostApi) {
    // 2D spacetime scrolling history ring buffer
    const history = new Uint8Array(HISTORY_H * TAPE_W);
    const anomaly = new Uint8Array(HISTORY_H * TAPE_W);
    let currentRow = new Uint8Array(TAPE_W);
    let nextRow = new Uint8Array(TAPE_W);

    const aux: AuxCanvasHandle | null = host.createAuxCanvas(TAPE_W, HISTORY_H);
    const imgData: ImageData | null = aux ? aux.ctx.createImageData(TAPE_W, HISTORY_H) : null;
    const pixels: Uint32Array | null = imgData ? new Uint32Array(imgData.data.buffer) : null;

    let width = Math.max(0, host.getSize().width || 0);
    let height = Math.max(0, host.getSize().height || 0);

    let rule = 110;
    let rowsPerSec = 24;
    let initMode: InitMode = 'collider';
    let etherFilter = true;

    let generation = 0;
    let headRow = 0; // Index of most recently written row in ring buffer
    let filledRows = 0;
    let rowEntropy = 0;
    let gliderActivity = 0;
    let stepAccum = 0;
    let lastReadoutTime = -1;
    let lastAudioTime = -1;
    let hoveredRuleBit = -1;

    function clampRuleByte(val: unknown): number {
      return Math.round(clampFinite(val, 0, 255, rule)) & 255;
    }

    function updateTelemetry(force = false, elapsed = 0): void {
      if (!force && elapsed - lastReadoutTime < 0.14) return;
      lastReadoutTime = elapsed;
      host.setReadout('ruleBin', `R${rule}`, 'yellow');
      host.setReadout('gen', String(generation), 'cyan');
      host.setReadout('entropy', rowEntropy.toFixed(2), gliderActivity > 0.12 ? 'pink' : 'lime');
    }

    function triggerEntropyTone(entropy: number, anomRatio: number, isClick = false): void {
      if (!host.audio.isUnlocked || host.audio.isMuted || !host.audio.ctx || !host.audio.masterGain) {
        return;
      }
      const ctx = host.audio.ctx;
      const now = ctx.currentTime;
      const minGap = isClick ? 0.06 : 0.18;
      if (now - lastAudioTime < minGap) return;
      lastAudioTime = now;

      const norm = clampFinite(entropy * 0.65 + anomRatio * 0.6, 0, 0.999, 0.4);
      const idx = Math.min(AMBIENT_SCALE_HZ.length - 1, Math.max(0, Math.floor(norm * AMBIENT_SCALE_HZ.length)));
      const baseHz = AMBIENT_SCALE_HZ[idx] * (isClick ? 1.5 : 1.0);
      const freq = host.audio.clampFreq(baseHz, 60);

      const osc = host.audio.createOscillator(isClick ? 'triangle' : 'sine', freq);
      const filter = host.audio.createFilter('lowpass', host.audio.clampFreq(freq * 2.8, 160), 1.8);
      if (!osc || !filter) return;

      const env = host.audio.trackNode(ctx.createGain());
      const peak = clampFinite(isClick ? 0.06 : 0.015 + anomRatio * 0.045, 0.008, 0.075, 0.03);
      const dur = isClick ? 0.14 : 0.34;

      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(peak, now + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(filter);
      filter.connect(env);
      env.connect(host.audio.masterGain);

      osc.onended = () => {
        try {
          osc.disconnect();
          filter.disconnect();
          env.disconnect();
        } catch (err) {
          warnOnce('rule110-audio-onended', 'Failed disconnecting Rule 110 one-shot audio nodes', err);
        }
        host.audio.untrackNode(osc);
        host.audio.untrackNode(filter);
        host.audio.untrackNode(env);
      };

      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    function fillEther(row: Uint8Array, phaseShift = 0): void {
      for (let x = 0; x < TAPE_W; x++) {
        row[x] = ETHER_TILE[(x + phaseShift) % 14];
      }
    }

    function splicePattern(row: Uint8Array, startX: number, pattern: readonly number[]): void {
      for (let i = 0; i < pattern.length; i++) {
        const x = ((startX + i) % TAPE_W + TAPE_W) % TAPE_W;
        row[x] = pattern[i] & 1;
      }
    }

    // Authentic Rule 110 glider / spaceship packets embedded into the ether
    const GLIDER_A = [0, 0, 0, 1, 1, 1, 0, 1, 1, 1, 0, 0]; // Right-moving A-glider
    const GLIDER_B = [1, 0, 0, 1, 1, 0, 1, 1, 1, 1, 1];    // Left-moving B-glider
    const GLIDER_C = [0, 0, 0, 1, 1, 0, 1, 0, 0, 1, 1, 1]; // Slow colliding C-particle

    function injectGliderPacket(centerX: number, variant = 0): void {
      const pat = variant === 0 ? GLIDER_A : variant === 1 ? GLIDER_B : GLIDER_C;
      splicePattern(currentRow, centerX - (pat.length >> 1), pat);
      // Reflect immediately on latest history row
      const rowOff = headRow * TAPE_W;
      for (let x = 0; x < TAPE_W; x++) {
        history[rowOff + x] = currentRow[x];
      }
    }

    function classifyAndStoreRow(row: Uint8Array): void {
      const rowOff = headRow * TAPE_W;
      let ones = 0;
      let anomCount = 0;

      for (let x = 0; x < TAPE_W; x++) {
        const bit = row[x];
        history[rowOff + x] = bit;
        ones += bit;

        if (rule === 110) {
          // Local 7-cell window test against all 14 ether phases (phase-shift invariant)
          let win = 0;
          for (let dx = -3; dx <= 3; dx++) {
            const nx = (x + dx + TAPE_W) % TAPE_W;
            win = (win << 1) | row[nx];
          }
          if (ETHER_WINDOW_7[win]) {
            anomaly[rowOff + x] = 0;
          } else {
            // Distinguish active glider bits (2) vs void defects (1)
            anomaly[rowOff + x] = bit ? 2 : 1;
            anomCount++;
          }
        } else {
          // For non-110 rules, highlight local spatial transitions (edges / turbulence)
          const l = row[x === 0 ? TAPE_W - 1 : x - 1];
          const r = row[x === TAPE_W - 1 ? 0 : x + 1];
          if (l !== bit || r !== bit) {
            anomaly[rowOff + x] = bit ? 2 : 1;
            anomCount++;
          } else {
            anomaly[rowOff + x] = 0;
          }
        }
      }

      const p = ones / TAPE_W;
      if (p <= 0.0001 || p >= 0.9999) {
        rowEntropy = 0;
      } else {
        rowEntropy = -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
      }
      gliderActivity = anomCount / TAPE_W;
    }

    function seedTape(): void {
      history.fill(0);
      anomaly.fill(0);
      currentRow.fill(0);
      generation = 0;
      headRow = 0;
      filledRows = 1;
      stepAccum = 0;

      if (initMode === 'collider') {
        fillEther(currentRow, 0);
        // Launch colliding right-moving A-gliders and left-moving B-gliders
        splicePattern(currentRow, 28, GLIDER_A);
        splicePattern(currentRow, 74, GLIDER_C);
        splicePattern(currentRow, 118, GLIDER_B);
        splicePattern(currentRow, 156, GLIDER_A);
        splicePattern(currentRow, 196, GLIDER_B);
      } else if (initMode === 'gun') {
        fillEther(currentRow, 0);
        splicePattern(currentRow, 42, GLIDER_A);
        splicePattern(currentRow, 112, GLIDER_B);
        splicePattern(currentRow, 174, GLIDER_C);
      } else if (initMode === 'single') {
        currentRow[TAPE_W >> 1] = 1;
      } else {
        for (let x = 0; x < TAPE_W; x++) {
          currentRow[x] = Math.random() < 0.48 ? 1 : 0;
        }
      }

      classifyAndStoreRow(currentRow);
      updateTelemetry(true, 0);
    }

    function stepGeneration(): void {
      // Periodic glider gun emitter when initMode === 'gun'
      if (initMode === 'gun' && rule === 110 && generation > 0 && generation % 42 === 0) {
        splicePattern(currentRow, 28, GLIDER_A);
        splicePattern(currentRow, 182, GLIDER_B);
      }

      for (let x = 0; x < TAPE_W; x++) {
        const l = currentRow[x === 0 ? TAPE_W - 1 : x - 1];
        const c = currentRow[x];
        const r = currentRow[x === TAPE_W - 1 ? 0 : x + 1];
        const idx = (l << 2) | (c << 1) | r;
        nextRow[x] = (rule >> idx) & 1;
      }

      const tmp = currentRow;
      currentRow = nextRow;
      nextRow = tmp;

      generation++;
      headRow = (headRow + 1) % HISTORY_H;
      if (filledRows < HISTORY_H) filledRows++;
      classifyAndStoreRow(currentRow);
    }

    function getRuleBarHeight(): number {
      return Math.min(RULE_BAR_H, Math.floor(height * 0.28));
    }

    function getRuleBitAtPointer(p: PointerInput): number {
      const barH = getRuleBarHeight();
      if (width <= 0 || height <= 0 || p.y < 0 || p.y > barH) return -1;
      const pad = 8;
      const usableW = Math.max(1, width - pad * 2);
      const slotW = usableW / 8;
      const col = Math.floor((p.x - pad) / slotW);
      if (col < 0 || col > 7) return -1;
      return 7 - col; // Left-to-right: 111 (bit 7) down to 000 (bit 0)
    }

    function applyRulePreset(presetId: string): void {
      const map: Record<string, number> = {
        r110: 110,
        r30: 30,
        r90: 90,
        r184: 184,
        r54: 54,
        r73: 73,
      };
      const target = map[presetId];
      if (target === undefined) return;
      rule = target;
      host.setParam('ruleNumber', rule);
      if (rule === 110) {
        initMode = 'collider';
        etherFilter = true;
        host.setParam('initMode', 'collider');
        host.setParam('etherFilter', true);
      } else if (rule === 30 || rule === 90) {
        initMode = 'single';
        host.setParam('initMode', 'single');
      } else {
        initMode = 'random';
        host.setParam('initMode', 'random');
      }
      seedTape();
    }

    seedTape();

    return {
      resize(next) {
        const w = clampFinite(next.width, 0, 8192, 0);
        const h = clampFinite(next.height, 0, 8192, 0);
        if (w > 0 && h > 0) {
          width = w;
          height = h;
        }
      },

      onControl(id, value) {
        switch (id) {
          case 'ruleNumber':
            rule = clampRuleByte(value);
            updateTelemetry(true, 0);
            break;
          case 'rowsPerSec':
            rowsPerSec = clampFinite(value, 2, 60, 24);
            break;
          case 'initMode': {
            const raw = String(value);
            if (raw === 'collider' || raw === 'single' || raw === 'random' || raw === 'gun') {
              initMode = raw;
              seedTape();
            }
            break;
          }
          case 'etherFilter':
            etherFilter = Boolean(value);
            break;
        }
      },

      onPreset(controlId, presetId) {
        if (controlId === 'rulePreset') {
          applyRulePreset(presetId);
        }
      },

      onAction(id) {
        if (id === 'injectGliders') {
          const leftX = 30 + Math.floor(Math.random() * 50);
          const rightX = 130 + Math.floor(Math.random() * 60);
          injectGliderPacket(leftX, 0);
          injectGliderPacket(rightX, 1);
          triggerEntropyTone(0.85, 0.5, true);
        } else if (id === 'reseed') {
          seedTape();
        }
      },

      onReset() {
        applyRulePreset('r110');
      },

      onPointerDown(p) {
        const bit = getRuleBitAtPointer(p);
        if (bit >= 0) {
          rule = (rule ^ (1 << bit)) & 255;
          host.setParam('ruleNumber', rule);
          updateTelemetry(true, 0);
          triggerEntropyTone(bit / 7, 0.6, true);
          return;
        }

        // Click in spacetime region injects a glider / impulse at X
        if (width > 0 && height > 0 && p.y > getRuleBarHeight()) {
          const gx = Math.min(TAPE_W - 1, Math.max(0, Math.floor(clampFinite(p.u, 0, 0.9999, 0.5) * TAPE_W)));
          if (rule === 110) {
            injectGliderPacket(gx, p.shiftKey ? 1 : 0);
          } else {
            currentRow[gx] = currentRow[gx] ? 0 : 1;
            if (gx + 1 < TAPE_W) currentRow[gx + 1] = 1;
            classifyAndStoreRow(currentRow);
          }
          triggerEntropyTone(p.u, 0.45, true);
        }
      },

      onPointerMove(p) {
        hoveredRuleBit = getRuleBitAtPointer(p);
      },

      onPointerLeave() {
        hoveredRuleBit = -1;
      },

      onKeyDown(k) {
        if (k.code === 'Space') {
          k.preventDefault();
          host.setPaused(!host.isPaused());
        } else if (k.key === 'r' || k.key === 'R') {
          seedTape();
        } else if (k.key === 'g' || k.key === 'G') {
          injectGliderPacket(56, 0);
          injectGliderPacket(168, 1);
          triggerEntropyTone(0.8, 0.5, true);
        }
      },

      update(dt, elapsed) {
        if (host.isPaused()) {
          // Crisp single-step: advance exactly 1 row generation
          stepGeneration();
          updateTelemetry(true, elapsed);
          return;
        }

        const safeDt = clampFinite(dt, 0, 0.1, 1 / 60);
        stepAccum += safeDt * rowsPerSec;
        let steps = 0;
        while (stepAccum >= 1 && steps < 4) {
          stepAccum -= 1;
          stepGeneration();
          steps++;
        }
        if (stepAccum > 2) stepAccum = 0;

        if (steps > 0 && (gliderActivity > 0.06 || rowEntropy > 0.25)) {
          triggerEntropyTone(rowEntropy, gliderActivity, false);
        }

        updateTelemetry(false, elapsed);
      },

      render() {
        const ctx = host.ctx2d;
        if (!ctx || width <= 0 || height <= 0) return;

        ctx.fillStyle = '#07090f';
        ctx.fillRect(0, 0, width, height);

        const stageY = getRuleBarHeight();
        const stageH = Math.max(1, height - stageY);

        // 1. Render spacetime scrolling history via Uint32Array ImageData
        if (aux && imgData && pixels) {
          // Oldest row at top, newest frontier at bottom
          const startIdx = filledRows < HISTORY_H ? 0 : (headRow + 1) % HISTORY_H;
          for (let screenY = 0; screenY < HISTORY_H; screenY++) {
            const dstRowOff = screenY * TAPE_W;
            if (screenY >= filledRows) {
              for (let x = 0; x < TAPE_W; x++) pixels[dstRowOff + x] = COL_BG;
              continue;
            }
            const ringRow = (startIdx + screenY) % HISTORY_H;
            const srcRowOff = ringRow * TAPE_W;

            if (etherFilter) {
              for (let x = 0; x < TAPE_W; x++) {
                const bit = history[srcRowOff + x];
                const an = anomaly[srcRowOff + x];
                if (an === 2) {
                  // Glider / collision active bit: tint by local phase density
                  pixels[dstRowOff + x] = ((x + ringRow) & 3) === 0 ? COL_GLIDER_CYAN : COL_GLIDER_ON;
                } else if (an === 1) {
                  pixels[dstRowOff + x] = COL_GLIDER_PINK;
                } else {
                  pixels[dstRowOff + x] = bit ? COL_ETHER_ON : COL_ETHER_OFF;
                }
              }
            } else {
              for (let x = 0; x < TAPE_W; x++) {
                pixels[dstRowOff + x] = history[srcRowOff + x] ? COL_CELL_STD : COL_BG;
              }
            }
          }

          aux.ctx.putImageData(imgData, 0, 0);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(aux.canvas, 0, stageY, width, stageH);

          // Highlight active frontier line
          const frontierY = stageY + (Math.min(filledRows, HISTORY_H) / HISTORY_H) * stageH;
          ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(0, frontierY);
          ctx.lineTo(width, frontierY);
          ctx.stroke();
        }

        // 2. Render Interactive 8-Bit Rule Lookup Table at top strip
        ctx.fillStyle = '#0d1018';
        ctx.fillRect(0, 0, width, stageY);
        ctx.strokeStyle = '#ffe600';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, stageY);
        ctx.lineTo(width, stageY);
        ctx.stroke();

        const pad = 8;
        const gap = 4;
        const usableW = Math.max(8, width - pad * 2);
        const cardW = Math.max(12, (usableW - gap * 7) / 8);
        const cardH = Math.max(24, stageY - 10);

        for (let col = 0; col < 8; col++) {
          const bit = 7 - col; // 111 down to 000
          const outBit = (rule >> bit) & 1;
          const cx = pad + col * (cardW + gap);
          const cy = 5;
          const isHover = hoveredRuleBit === bit;

          ctx.fillStyle = isHover ? '#1c2436' : outBit ? '#181a10' : '#090b10';
          ctx.fillRect(cx, cy, cardW, cardH);
          ctx.strokeStyle = isHover ? '#00f0ff' : outBit ? '#ffe600' : '#334155';
          ctx.lineWidth = isHover ? 2 : 1;
          ctx.strokeRect(cx + 0.5, cy + 0.5, cardW - 1, cardH - 1);

          // Draw 3-bit input pattern (top row of 3 mini boxes)
          const cellSize = Math.max(4, Math.min(11, Math.floor((cardW - 10) / 3.4)));
          const tripletW = cellSize * 3 + 4;
          const tx = cx + (cardW - tripletW) * 0.5;
          const ty = cy + 6;

          for (let b = 0; b < 3; b++) {
            const inp = (bit >> (2 - b)) & 1;
            const bx = tx + b * (cellSize + 2);
            ctx.fillStyle = inp ? '#e2e8f0' : '#1e293b';
            ctx.fillRect(bx, ty, cellSize, cellSize);
          }

          // Draw output bit box centered below
          const oy = ty + cellSize + 6;
          const ox = cx + (cardW - cellSize - 4) * 0.5;
          ctx.fillStyle = outBit ? '#ffe600' : '#0f172a';
          ctx.fillRect(ox, oy, cellSize + 4, cellSize + 2);
          ctx.strokeStyle = outBit ? '#000000' : '#475569';
          ctx.lineWidth = 1;
          ctx.strokeRect(ox + 0.5, oy + 0.5, cellSize + 3, cellSize + 1);
        }
      },

      dispose() {
        history.fill(0);
        anomaly.fill(0);
        currentRow.fill(0);
        nextRow.fill(0);
      },
    };
  },
};

export default rule110Plugin;
