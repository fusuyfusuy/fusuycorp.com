/**
 * Greenroom Automata Lab — Generalized Multi-State Langton's Ant.
 * Ground-up pure TypedArray 2D Universal Turing Machine:
 * - Custom L/R/N/U rule string compiler (2..16 states) with strict input validation
 * - Curated Rule Vault: RL Highway, RLR Chaos, LLRR Symmetric, LRRL Squares,
 *   LRRRRRLLR Castle Wall, LLRRRLRLRLLR Labyrinth
 * - Multi-ant colony collisions (up to 12 simultaneous ants sharing one toroidal tape)
 * - Interactive Spawn-Ant vs Flip-Cell pointer tools + fast-forward batching & +10K burst
 * - Direct Uint32Array ImageData blitting at 60 FPS
 */

import { clampFinite, warnOnce } from '../engine/diagnostics.ts';
import type {
  AuxCanvasHandle,
  ControlSpec,
  PointerInput,
  SandboxHostApi,
  SandboxPlugin,
} from '../engine/types.ts';

type ClickMode = 'spawn' | 'flip';

interface ParsedAntRule {
  valid: boolean;
  canonical: string;
  turns: Uint8Array; // 0=straight(N), 1=right(R), 2=uturn(U), 3=left(L)
  length: number;
}

const GRID_W = 220;
const GRID_H = 160;
const GRID_N = GRID_W * GRID_H;
const MAX_ANTS = 12;

function packRGBA(r: number, g: number, b: number, a = 255): number {
  return ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
}

// 16-state high-contrast brutalist neon palette
const STATE_PALETTE = new Uint32Array([
  packRGBA(7, 9, 15),     // 0: empty dark stage
  packRGBA(255, 42, 133), // 1: hot magenta
  packRGBA(0, 240, 255),  // 2: electric cyan
  packRGBA(255, 230, 0),  // 3: brutalist yellow
  packRGBA(163, 230, 53), // 4: bio lime
  packRGBA(168, 85, 247), // 5: vivid purple
  packRGBA(255, 115, 36), // 6: neon orange
  packRGBA(56, 189, 248), // 7: sky blue
  packRGBA(244, 63, 94),  // 8: crimson
  packRGBA(45, 212, 191), // 9: teal
  packRGBA(250, 204, 21), // 10: gold
  packRGBA(192, 132, 252),// 11: lavender
  packRGBA(74, 222, 128), // 12: mint
  packRGBA(251, 146, 60), // 13: amber
  packRGBA(226, 232, 240),// 14: ice white
  packRGBA(148, 163, 184),// 15: steel
]);

const ANT_COLORS = [
  '#ffffff',
  '#ffe600',
  '#00f0ff',
  '#a3e635',
  '#ff2a85',
  '#fb923c',
] as const;

const RULE_VAULT: Record<string, string> = {
  highway: 'RL',
  chaos: 'RLR',
  llrr: 'LLRR',
  lrrl: 'LRRL',
  castle: 'LRRRRRLLR',
  labyrinth: 'LLRRRLRLRLLR',
};

/**
 * Strictly validates generalized Langton's Ant rule strings.
 * Accepts L (left), R (right), N (no turn), U (u-turn), length 2..16.
 * Never throws; rejects empty, non-string, or invalid-character inputs safely.
 */
export function parseAntRule(rawInput: unknown): ParsedAntRule {
  const fallbackTurns = new Uint8Array([1, 3]); // RL
  if (typeof rawInput !== 'string') {
    return { valid: false, canonical: 'RL', turns: fallbackTurns, length: 2 };
  }
  const cleaned = rawInput.trim().slice(0, 64).toUpperCase().replace(/\s+/g, '');
  if (cleaned.length < 2 || cleaned.length > 16) {
    return { valid: false, canonical: 'RL', turns: fallbackTurns, length: 2 };
  }
  if (!/^[LRNU]+$/.test(cleaned)) {
    return { valid: false, canonical: 'RL', turns: fallbackTurns, length: 2 };
  }

  const turns = new Uint8Array(cleaned.length);
  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (ch === 'R') turns[i] = 1;
    else if (ch === 'L') turns[i] = 3;
    else if (ch === 'U') turns[i] = 2;
    else turns[i] = 0; // N
  }
  return { valid: true, canonical: cleaned, turns, length: cleaned.length };
}

const ANT_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'telemetry',
    columns: 3,
    items: [
      { id: 'steps', label: { tr: 'ADIM', en: 'STEPS' }, value: '0', tone: 'cyan' },
      { id: 'ants', label: { tr: 'KARINCA', en: 'ANTS' }, value: '1', tone: 'pink' },
      { id: 'ruleBadge', label: { tr: 'KURAL', en: 'RULE' }, value: 'RL', tone: 'yellow' },
    ],
  },
  {
    kind: 'preset',
    id: 'ruleVault',
    label: { tr: 'KURAL KASASI', en: 'CURATED RULE VAULT' },
    activeId: 'highway',
    columns: 2,
    options: [
      { id: 'highway', label: { tr: 'RL OTOYOL', en: 'RL HIGHWAY' } },
      { id: 'chaos', label: { tr: 'RLR KAOS', en: 'RLR CHAOS' } },
      { id: 'llrr', label: { tr: 'LLRR SİMETRİ', en: 'LLRR CRYSTAL' } },
      { id: 'lrrl', label: { tr: 'LRRL KARE', en: 'LRRL SQUARE' } },
      { id: 'castle', label: { tr: 'KALE DUVARI', en: 'CASTLE WALL' } },
      { id: 'labyrinth', label: { tr: 'LABİRENT', en: 'LABYRINTH' } },
    ],
  },
  {
    kind: 'text',
    id: 'customRule',
    label: { tr: 'ÖZEL L/R KURALI (2-16)', en: 'CUSTOM L/R RULE (2-16)' },
    value: 'RL',
    placeholder: { tr: 'örn. RL, LLRR, LRRRRRLLR', en: 'e.g. RL, LLRR, LRRRRRLLR' },
    monospace: true,
  },
  {
    kind: 'select',
    id: 'clickMode',
    label: { tr: 'TIKLAMA MODU', en: 'CLICK MODE' },
    value: 'spawn',
    options: [
      { value: 'spawn', label: { tr: '🐜 Yeni Karınca Doğur', en: '🐜 Spawn New Ant' } },
      { value: 'flip', label: { tr: '🎨 Hücre Rengi Çevir', en: '🎨 Flip Cell State' } },
    ],
  },
  {
    kind: 'slider',
    id: 'stepsPerFrame',
    label: { tr: 'ADIM / KARE', en: 'STEPS / FRAME' },
    min: 1,
    max: 1500,
    step: 1,
    value: 180,
  },
  {
    kind: 'slider',
    id: 'colonySize',
    label: { tr: 'BAŞLANGIÇ KOLONİSİ', en: 'INITIAL COLONY' },
    min: 1,
    max: MAX_ANTS,
    step: 1,
    value: 1,
  },
  {
    kind: 'button',
    id: 'fastForward',
    label: { tr: '⏩ +10.000 ADIM İLERLE', en: '⏩ +10,000 STEPS BURST' },
    variant: 'primary',
  },
  {
    kind: 'button',
    id: 'clearTape',
    label: { tr: '🧹 TUVALİ SIFIRLA', en: '🧹 RESET TAPE' },
    variant: 'danger',
  },
];

const langtonsAntPlugin: SandboxPlugin = {
  slug: 'langtons-ant',
  backend: 'canvas2d',
  hudTitle: { tr: 'LANGTON KARINCASI HUD', en: "LANGTON'S ANT HUD" },
  tip: {
    tr: '💡 İPUCU: RL kuralı ~10.000 adımda 104-adımlı otoyola girer! Tıklayarak yeni karınca ekleyin veya hücre çevirin.',
    en: '💡 TIP: Classic RL builds a 104-step highway after ~10,000 steps! Click to spawn ants or perturb cells.',
  },
  accentColor: '#ff2a85',
  controls: ANT_CONTROLS,
  cursor: 'crosshair',
  maxDpr: 2,
  maxDt: 0.05,
  showTransport: true,
  showAudioToggle: false,

  create(host: SandboxHostApi) {
    const grid = new Uint8Array(GRID_N);
    const antX = new Int32Array(MAX_ANTS);
    const antY = new Int32Array(MAX_ANTS);
    const antDir = new Uint8Array(MAX_ANTS);
    const antColor = new Uint8Array(MAX_ANTS);

    const aux: AuxCanvasHandle | null = host.createAuxCanvas(GRID_W, GRID_H);
    const imgData: ImageData | null = aux ? aux.ctx.createImageData(GRID_W, GRID_H) : null;
    const pixels: Uint32Array | null = imgData ? new Uint32Array(imgData.data.buffer) : null;

    let width = Math.max(0, host.getSize().width || 0);
    let height = Math.max(0, host.getSize().height || 0);

    let rule = parseAntRule('RL');
    let antCount = 1;
    let initialColony = 1;
    let stepsPerFrame = 180;
    let clickMode: ClickMode = 'spawn';
    let totalSteps = 0;
    let lastReadoutTime = -1;

    function formatSteps(n: number): string {
      if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
      if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
      return String(n);
    }

    function updateTelemetry(force = false, elapsed = 0): void {
      if (!force && elapsed - lastReadoutTime < 0.12) return;
      lastReadoutTime = elapsed;
      host.setReadout('steps', formatSteps(totalSteps), 'cyan');
      host.setReadout('ants', String(antCount), 'pink');
      host.setReadout('ruleBadge', rule.canonical, 'yellow');
    }

    function resetSimulation(): void {
      grid.fill(0);
      totalSteps = 0;
      antCount = Math.min(MAX_ANTS, Math.max(1, initialColony));
      const cx = GRID_W >> 1;
      const cy = GRID_H >> 1;

      if (antCount === 1) {
        antX[0] = cx;
        antY[0] = cy;
        antDir[0] = 0;
        antColor[0] = 0;
      } else {
        const radius = Math.min(GRID_W, GRID_H) * 0.16;
        for (let i = 0; i < antCount; i++) {
          const a = (i / antCount) * Math.PI * 2;
          antX[i] = Math.round(cx + Math.cos(a) * radius);
          antY[i] = Math.round(cy + Math.sin(a) * radius);
          antDir[i] = i & 3;
          antColor[i] = i % ANT_COLORS.length;
        }
      }
      updateTelemetry(true, 0);
    }

    function stepColony(iterations: number): void {
      const turns = rule.turns;
      const numStates = rule.length;
      const nAnts = antCount;

      for (let it = 0; it < iterations; it++) {
        for (let a = 0; a < nAnts; a++) {
          const x = antX[a];
          const y = antY[a];
          const idx = y * GRID_W + x;
          const st = grid[idx] % numStates;

          // Turn according to rule[state]
          const dir = (antDir[a] + turns[st]) & 3;
          antDir[a] = dir;

          // Cycle cell state mod numStates
          const nextSt = st + 1;
          grid[idx] = nextSt >= numStates ? 0 : nextSt;

          // Advance forward on toroidal lattice
          if (dir === 0) {
            antY[a] = y === 0 ? GRID_H - 1 : y - 1;
          } else if (dir === 1) {
            antX[a] = x === GRID_W - 1 ? 0 : x + 1;
          } else if (dir === 2) {
            antY[a] = y === GRID_H - 1 ? 0 : y + 1;
          } else {
            antX[a] = x === 0 ? GRID_W - 1 : x - 1;
          }
        }
        totalSteps++;
      }
    }

    function handleCanvasClick(p: PointerInput, isClick: boolean): void {
      if (width <= 0 || height <= 0) return;
      const gx = Math.min(GRID_W - 1, Math.max(0, Math.floor(clampFinite(p.u, 0, 0.9999, 0.5) * GRID_W)));
      const gy = Math.min(GRID_H - 1, Math.max(0, Math.floor(clampFinite(p.v, 0, 0.9999, 0.5) * GRID_H)));

      if (clickMode === 'spawn' && isClick) {
        const slot = antCount < MAX_ANTS ? antCount++ : totalSteps % MAX_ANTS;
        antX[slot] = gx;
        antY[slot] = gy;
        antDir[slot] = (slot + totalSteps) & 3;
        antColor[slot] = slot % ANT_COLORS.length;
        updateTelemetry(true, 0);
      } else if (clickMode === 'flip') {
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const x = ((gx + dx) % GRID_W + GRID_W) % GRID_W;
            const y = ((gy + dy) % GRID_H + GRID_H) % GRID_H;
            const idx = y * GRID_W + x;
            grid[idx] = (grid[idx] + 1) % rule.length;
          }
        }
      }
    }

    resetSimulation();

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
          case 'customRule': {
            const parsed = parseAntRule(value);
            if (parsed.valid) {
              rule = parsed;
              resetSimulation();
            } else {
              warnOnce('ant-invalid-rule', `Ignored invalid Langton Ant rule: ${String(value).slice(0, 32)}`);
            }
            break;
          }
          case 'clickMode': {
            const raw = String(value);
            if (raw === 'spawn' || raw === 'flip') {
              clickMode = raw;
            }
            break;
          }
          case 'stepsPerFrame':
            stepsPerFrame = Math.round(clampFinite(value, 1, 1500, 180));
            break;
          case 'colonySize':
            initialColony = Math.round(clampFinite(value, 1, MAX_ANTS, 1));
            resetSimulation();
            break;
        }
      },

      onPreset(controlId, presetId) {
        if (controlId === 'ruleVault') {
          const nextRuleStr = RULE_VAULT[presetId];
          if (nextRuleStr) {
            const parsed = parseAntRule(nextRuleStr);
            if (parsed.valid) {
              rule = parsed;
              host.setParam('customRule', rule.canonical);
              resetSimulation();
            }
          }
        }
      },

      onAction(id) {
        if (id === 'fastForward') {
          stepColony(10_000);
          updateTelemetry(true, 0);
        } else if (id === 'clearTape') {
          resetSimulation();
        }
      },

      onReset() {
        resetSimulation();
      },

      onPointerDown(p) {
        handleCanvasClick(p, true);
      },

      onPointerMove(p) {
        if (p.down && clickMode === 'flip') {
          handleCanvasClick(p, false);
        }
      },

      onKeyDown(k) {
        if (k.code === 'Space') {
          k.preventDefault();
          host.setPaused(!host.isPaused());
        } else if (k.key === 'r' || k.key === 'R') {
          resetSimulation();
        } else if (k.key === 'f' || k.key === 'F') {
          stepColony(10_000);
          updateTelemetry(true, 0);
        }
      },

      update(_dt, elapsed) {
        if (host.isPaused()) {
          // Crisp single-step: advance exactly 1 Turing transition per ant
          stepColony(1);
          updateTelemetry(true, elapsed);
          return;
        }

        stepColony(stepsPerFrame);
        updateTelemetry(false, elapsed);
      },

      render() {
        const ctx = host.ctx2d;
        if (!ctx || width <= 0 || height <= 0) return;

        if (aux && imgData && pixels) {
          for (let i = 0; i < GRID_N; i++) {
            pixels[i] = STATE_PALETTE[grid[i] & 15];
          }
          aux.ctx.putImageData(imgData, 0, 0);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(aux.canvas, 0, 0, width, height);
        } else {
          ctx.fillStyle = '#07090f';
          ctx.fillRect(0, 0, width, height);
        }

        // Draw directional ant markers with subtle glow halo
        const cw = width / GRID_W;
        const ch = height / GRID_H;
        const r = Math.max(4, Math.min(cw, ch) * 1.15);

        for (let a = 0; a < antCount; a++) {
          const px = (antX[a] + 0.5) * cw;
          const py = (antY[a] + 0.5) * ch;
          const dir = antDir[a];
          const angleRad = (dir - 1) * (Math.PI * 0.5);

          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(angleRad);

          ctx.fillStyle = ANT_COLORS[antColor[a] % ANT_COLORS.length];
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = 1.5;

          ctx.beginPath();
          ctx.moveTo(r * 1.25, 0);
          ctx.lineTo(-r * 0.85, -r * 0.78);
          ctx.lineTo(-r * 0.35, 0);
          ctx.lineTo(-r * 0.85, r * 0.78);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      },

      dispose() {
        grid.fill(0);
      },
    };
  },
};

export default langtonsAntPlugin;
