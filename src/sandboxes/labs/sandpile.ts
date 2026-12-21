/**
 * Greenroom Automata Lab — Abelian Sandpile (Bak-Tang-Wiesenfeld 1987).
 * Ground-up pure TypedArray implementation of Self-Organized Criticality (SOC):
 * - 141x141 odd-centered lattice with open absorbing boundaries
 * - Preallocated O(active) ping-pong Int32Array toppling queue with bulk spills (z >> 2)
 * - Live avalanche heatmap front & log2-binned power-law distribution telemetry overlay
 * - Exact two-phase Abelian Identity Element builder: e = stab(6 - stab(6))
 * - Multi-pile drop tools (+1, +1K, +10K) and steady-state SOC drip mode
 */

import { clampFinite } from '../engine/diagnostics.ts';
import type {
  AuxCanvasHandle,
  ControlSpec,
  PointerInput,
  SandboxHostApi,
  SandboxPlugin,
} from '../engine/types.ts';

type DropTool = 'drop1k' | 'drop10k' | 'drop1' | 'sink';
type PaletteId = 'classic' | 'thermal' | 'cyber' | 'monolith';

const GRID_SIZE = 141;
const GRID_N = GRID_SIZE * GRID_SIZE;
const CENTER = (GRID_SIZE - 1) >> 1;
const HIST_BINS = 14;

function packRGBA(r: number, g: number, b: number, a = 255): number {
  return ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
}

// Color palettes for stable grain counts z = 0, 1, 2, 3 and unstable z >= 4
const PALETTES: Record<PaletteId, readonly [number, number, number, number, number]> = {
  classic: [
    packRGBA(8, 10, 18),     // 0: deep slate
    packRGBA(0, 185, 225),   // 1: cyan
    packRGBA(255, 230, 0),   // 2: brutalist yellow
    packRGBA(255, 42, 133),  // 3: hot magenta
    packRGBA(255, 255, 255), // 4+: active peak
  ],
  thermal: [
    packRGBA(10, 6, 16),
    packRGBA(95, 24, 127),
    packRGBA(225, 86, 48),
    packRGBA(252, 235, 118),
    packRGBA(255, 255, 255),
  ],
  cyber: [
    packRGBA(6, 11, 14),
    packRGBA(16, 112, 148),
    packRGBA(163, 230, 53),
    packRGBA(0, 245, 255),
    packRGBA(255, 230, 0),
  ],
  monolith: [
    packRGBA(10, 10, 12),
    packRGBA(64, 68, 76),
    packRGBA(148, 154, 164),
    packRGBA(240, 244, 250),
    packRGBA(255, 230, 0),
  ],
};

const SANDPILE_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'telemetry',
    columns: 3,
    items: [
      { id: 'grains', label: { tr: 'TANE', en: 'GRAINS' }, value: '50.0K', tone: 'yellow' },
      { id: 'avalanche', label: { tr: 'ÇIĞ', en: 'AVALANCHE' }, value: '0', tone: 'pink' },
      { id: 'active', label: { tr: 'KARARSIZ', en: 'UNSTABLE' }, value: '0', tone: 'cyan' },
    ],
  },
  {
    kind: 'preset',
    id: 'preset',
    label: { tr: 'KUM YIĞINI PRESETLERİ', en: 'SANDPILE PRESETS' },
    activeId: 'center50k',
    columns: 2,
    options: [
      { id: 'center50k', label: { tr: '50K MANDALA', en: '50K MANDALA' } },
      { id: 'twin', label: { tr: 'İKİZ KULE', en: 'TWIN TOWERS' } },
      { id: 'quad', label: { tr: '4-KÖŞE GİRİŞİM', en: 'QUAD INTERFERE' } },
      { id: 'identity', label: { tr: 'BİRİM ELEMAN (e)', en: 'IDENTITY (e)' } },
    ],
  },
  {
    kind: 'select',
    id: 'tool',
    label: { tr: 'DAMLA ARACI', en: 'DROP TOOL' },
    value: 'drop1k',
    options: [
      { value: 'drop1k', label: { tr: '⏳ +1.000 Tane Bırak', en: '⏳ Drop +1,000 Grains' } },
      { value: 'drop10k', label: { tr: '🌋 +10.000 Kule Bırak', en: '🌋 Drop +10,000 Tower' } },
      { value: 'drop1', label: { tr: '🔹 +1 Tek Tane (SOC)', en: '🔹 Drop +1 Grain (SOC)' } },
      { value: 'sink', label: { tr: '🕳️ Yerel Çukur (Sıfırla)', en: '🕳️ Carve Local Sink' } },
    ],
  },
  {
    kind: 'slider',
    id: 'sweepsPerFrame',
    label: { tr: 'DEVİRME HIZI', en: 'TOPPLE BATCH' },
    min: 1,
    max: 400,
    step: 1,
    value: 60,
  },
  {
    kind: 'select',
    id: 'palette',
    label: { tr: 'RENK PALETİ', en: 'PALETTE' },
    value: 'classic',
    options: [
      { value: 'classic', label: { tr: 'Klasik BTW', en: 'Classic BTW' } },
      { value: 'thermal', label: { tr: 'Magma Termal', en: 'Magma Thermal' } },
      { value: 'cyber', label: { tr: 'Siber Asit', en: 'Cyber Acid' } },
      { value: 'monolith', label: { tr: 'Monolit Gri', en: 'Monolith Gray' } },
    ],
  },
  {
    kind: 'toggle',
    id: 'heatmap',
    label: { tr: 'ÇIĞ ISI HARİTASI', en: 'AVALANCHE HEATMAP' },
    value: true,
  },
  {
    kind: 'toggle',
    id: 'powerLawPlot',
    label: { tr: 'GÜÇ YASASI GRAFİĞİ', en: 'POWER-LAW PLOT' },
    value: true,
  },
  {
    kind: 'toggle',
    id: 'autoDrip',
    label: { tr: 'SÜREKLİ SOC DAMLAMA', en: 'AUTO SOC DRIP' },
    value: false,
  },
  {
    kind: 'button',
    id: 'dropCenter25k',
    label: { tr: '⚡ MERKEZE +25K EKLE', en: '⚡ DROP +25K CENTER' },
    variant: 'primary',
  },
  {
    kind: 'button',
    id: 'clearSand',
    label: { tr: '🧹 IZGARAYI TEMİZLE', en: '🧹 CLEAR LATTICE' },
    variant: 'danger',
  },
];

const sandpilePlugin: SandboxPlugin = {
  slug: 'sandpile',
  backend: 'canvas2d',
  hudTitle: { tr: 'ABELIAN KUM YIĞINI HUD', en: 'ABELIAN SANDPILE HUD' },
  tip: {
    tr: '💡 İPUCU: Tuvale tıklayarak yeni kum kuleleri bırakın; Birim Eleman e = stab(6 - stab(6)) fraktalını üretir.',
    en: '💡 TIP: Click anywhere to drop grain piles; Identity computes e = stab(6 - stab(6)) live.',
  },
  accentColor: '#ffe600',
  controls: SANDPILE_CONTROLS,
  cursor: 'crosshair',
  maxDpr: 2,
  maxDt: 0.05,
  showTransport: true,
  showAudioToggle: false,

  create(host: SandboxHostApi) {
    const grid = new Int32Array(GRID_N);
    const heat = new Float32Array(GRID_N);
    let activeA = new Int32Array(GRID_N);
    let activeB = new Int32Array(GRID_N);
    const inQueue = new Uint8Array(GRID_N);
    const histBins = new Uint32Array(HIST_BINS);

    const aux: AuxCanvasHandle | null = host.createAuxCanvas(GRID_SIZE, GRID_SIZE);
    const imgData: ImageData | null = aux ? aux.ctx.createImageData(GRID_SIZE, GRID_SIZE) : null;
    const pixels: Uint32Array | null = imgData ? new Uint32Array(imgData.data.buffer) : null;

    let width = Math.max(0, host.getSize().width || 0);
    let height = Math.max(0, host.getSize().height || 0);

    let activeCount = 0;
    let totalGrains = 0;
    let currentAvalanche = 0;
    let lastAvalanche = 0;
    let totalAvalanches = 0;
    // 0 = normal, 1 = identity phase 1 (relaxing 6), 2 = identity phase 2 (relaxing 6 - stab(6))
    let identityPhase: 0 | 1 | 2 = 0;

    let tool: DropTool = 'drop1k';
    let sweepsPerFrame = 60;
    let paletteId: PaletteId = 'classic';
    let showHeatmap = true;
    let showPowerLaw = true;
    let autoDrip = false;
    let lastReadoutTime = -1;

    function enqueueCell(idx: number): void {
      if (idx < 0 || idx >= GRID_N) return;
      if (grid[idx] >= 4 && !inQueue[idx]) {
        inQueue[idx] = 1;
        activeA[activeCount++] = idx;
      }
    }

    function addGrains(gx: number, gy: number, count: number): void {
      if (gx < 0 || gx >= GRID_SIZE || gy < 0 || gy >= GRID_SIZE) return;
      const safeCount = Math.max(0, Math.floor(clampFinite(count, 0, 500_000, 0)));
      if (safeCount === 0) return;
      const idx = gy * GRID_SIZE + gx;
      grid[idx] += safeCount;
      totalGrains += safeCount;
      enqueueCell(idx);
    }

    function clearLattice(): void {
      grid.fill(0);
      heat.fill(0);
      inQueue.fill(0);
      histBins.fill(0);
      activeCount = 0;
      totalGrains = 0;
      currentAvalanche = 0;
      lastAvalanche = 0;
      totalAvalanches = 0;
      identityPhase = 0;
    }

    function recordAvalanche(size: number): void {
      if (size <= 0) return;
      lastAvalanche = size;
      totalAvalanches++;
      const bin = Math.min(HIST_BINS - 1, Math.floor(Math.log2(size)));
      histBins[bin]++;
    }

    function formatCompact(n: number): string {
      if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
      if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
      return String(n);
    }

    function updateTelemetry(force = false, elapsed = 0): void {
      if (!force && elapsed - lastReadoutTime < 0.12) return;
      lastReadoutTime = elapsed;
      host.setReadout('grains', formatCompact(totalGrains), 'yellow');
      host.setReadout('avalanche', formatCompact(currentAvalanche > 0 ? currentAvalanche : lastAvalanche), 'pink');
      host.setReadout(
        'active',
        identityPhase === 1 ? 'ID 1/2' : identityPhase === 2 ? 'ID 2/2' : formatCompact(activeCount),
        activeCount > 0 ? 'cyan' : 'lime'
      );
    }

    function runOneSweep(): boolean {
      if (activeCount === 0) {
        if (currentAvalanche > 0) {
          recordAvalanche(currentAvalanche);
          currentAvalanche = 0;
        }
        if (identityPhase === 1) {
          // Transition to phase 2: compute 6 - stab(6) and relax!
          let sum = 0;
          for (let i = 0; i < GRID_N; i++) {
            const v = 6 - grid[i];
            grid[i] = v;
            sum += v;
            if (v >= 4) {
              inQueue[i] = 1;
              activeA[activeCount++] = i;
            }
          }
          totalGrains = sum;
          identityPhase = 2;
          return true;
        }
        if (identityPhase === 2) {
          identityPhase = 0;
          return false;
        }
        return false;
      }

      let nextCount = 0;
      const curCount = activeCount;

      for (let k = 0; k < curCount; k++) {
        const idx = activeA[k];
        inQueue[idx] = 0;
        const z = grid[idx];
        if (z < 4) continue;

        const spills = z >> 2;
        grid[idx] = z & 3;
        currentAvalanche += spills;
        heat[idx] = 1.0;

        const y = (idx / GRID_SIZE) | 0;
        const x = idx - y * GRID_SIZE;

        // Open absorbing boundary: grains falling off lattice edges exit totalGrains
        if (x > 0) {
          const nIdx = idx - 1;
          grid[nIdx] += spills;
          if (grid[nIdx] >= 4 && !inQueue[nIdx]) {
            inQueue[nIdx] = 1;
            activeB[nextCount++] = nIdx;
          }
        } else {
          totalGrains -= spills;
        }

        if (x < GRID_SIZE - 1) {
          const nIdx = idx + 1;
          grid[nIdx] += spills;
          if (grid[nIdx] >= 4 && !inQueue[nIdx]) {
            inQueue[nIdx] = 1;
            activeB[nextCount++] = nIdx;
          }
        } else {
          totalGrains -= spills;
        }

        if (y > 0) {
          const nIdx = idx - GRID_SIZE;
          grid[nIdx] += spills;
          if (grid[nIdx] >= 4 && !inQueue[nIdx]) {
            inQueue[nIdx] = 1;
            activeB[nextCount++] = nIdx;
          }
        } else {
          totalGrains -= spills;
        }

        if (y < GRID_SIZE - 1) {
          const nIdx = idx + GRID_SIZE;
          grid[nIdx] += spills;
          if (grid[nIdx] >= 4 && !inQueue[nIdx]) {
            inQueue[nIdx] = 1;
            activeB[nextCount++] = nIdx;
          }
        } else {
          totalGrains -= spills;
        }
      }

      const tmp = activeA;
      activeA = activeB;
      activeB = tmp;
      activeCount = nextCount;
      if (totalGrains < 0) totalGrains = 0;

      if (activeCount === 0 && currentAvalanche > 0) {
        recordAvalanche(currentAvalanche);
        currentAvalanche = 0;
      }
      return true;
    }

    function applyPreset(presetId: string): void {
      clearLattice();
      if (presetId === 'center50k') {
        addGrains(CENTER, CENTER, 50_000);
      } else if (presetId === 'twin') {
        addGrains(CENTER - 22, CENTER, 32_000);
        addGrains(CENTER + 22, CENTER, 32_000);
      } else if (presetId === 'quad') {
        const off = 24;
        addGrains(CENTER - off, CENTER - off, 20_000);
        addGrains(CENTER + off, CENTER - off, 20_000);
        addGrains(CENTER - off, CENTER + off, 20_000);
        addGrains(CENTER + off, CENTER + off, 20_000);
      } else if (presetId === 'identity') {
        // Phase 1 of exact Abelian identity e = stab(6 - stab(6))
        for (let i = 0; i < GRID_N; i++) {
          grid[i] = 6;
          inQueue[i] = 1;
          activeA[activeCount++] = i;
        }
        totalGrains = GRID_N * 6;
        identityPhase = 1;
      }
      updateTelemetry(true, 0);
    }

    function screenToLattice(p: PointerInput): { gx: number; gy: number } | null {
      if (width <= 0 || height <= 0) return null;
      const side = Math.min(width, height);
      const ox = (width - side) * 0.5;
      const oy = (height - side) * 0.5;
      const gx = Math.floor(((p.x - ox) / side) * GRID_SIZE);
      const gy = Math.floor(((p.y - oy) / side) * GRID_SIZE);
      if (gx < 0 || gx >= GRID_SIZE || gy < 0 || gy >= GRID_SIZE) return null;
      return { gx, gy };
    }

    function applyToolAt(p: PointerInput): void {
      const cell = screenToLattice(p);
      if (!cell) return;
      if (tool === 'drop1k') {
        addGrains(cell.gx, cell.gy, 1000);
      } else if (tool === 'drop10k') {
        addGrains(cell.gx, cell.gy, 10000);
      } else if (tool === 'drop1') {
        addGrains(cell.gx, cell.gy, 1);
      } else if (tool === 'sink') {
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const x = cell.gx + dx;
            const y = cell.gy + dy;
            if (x >= 0 && x < GRID_SIZE && y >= 0 && y < GRID_SIZE) {
              const idx = y * GRID_SIZE + x;
              totalGrains = Math.max(0, totalGrains - grid[idx]);
              grid[idx] = 0;
              heat[idx] = 0;
            }
          }
        }
      }
      updateTelemetry(true, 0);
    }

    applyPreset('center50k');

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
          case 'tool': {
            const raw = String(value);
            if (raw === 'drop1k' || raw === 'drop10k' || raw === 'drop1' || raw === 'sink') {
              tool = raw;
            }
            break;
          }
          case 'sweepsPerFrame':
            sweepsPerFrame = Math.round(clampFinite(value, 1, 400, 60));
            break;
          case 'palette': {
            const raw = String(value);
            if (raw === 'classic' || raw === 'thermal' || raw === 'cyber' || raw === 'monolith') {
              paletteId = raw;
            }
            break;
          }
          case 'heatmap':
            showHeatmap = Boolean(value);
            break;
          case 'powerLawPlot':
            showPowerLaw = Boolean(value);
            break;
          case 'autoDrip':
            autoDrip = Boolean(value);
            break;
        }
      },

      onPreset(controlId, presetId) {
        if (controlId === 'preset') {
          applyPreset(presetId);
        }
      },

      onAction(id) {
        if (id === 'dropCenter25k') {
          addGrains(CENTER, CENTER, 25_000);
          updateTelemetry(true, 0);
        } else if (id === 'clearSand') {
          clearLattice();
          updateTelemetry(true, 0);
        }
      },

      onReset() {
        applyPreset('center50k');
      },

      onPointerDown(p) {
        applyToolAt(p);
      },

      onPointerMove(p) {
        if (p.down && (tool === 'drop1k' || tool === 'drop1' || tool === 'sink')) {
          applyToolAt(p);
        }
      },

      onKeyDown(k) {
        if (k.code === 'Space') {
          k.preventDefault();
          host.setPaused(!host.isPaused());
        } else if (k.key === 'r' || k.key === 'R') {
          applyPreset('center50k');
        } else if (k.key === 'c' || k.key === 'C') {
          clearLattice();
          updateTelemetry(true, 0);
        }
      },

      update(_dt, elapsed) {
        // Decay heatmap gently
        if (showHeatmap) {
          for (let i = 0; i < GRID_N; i++) {
            const h = heat[i];
            if (h > 0.01) heat[i] = h * 0.9;
            else if (h !== 0) heat[i] = 0;
          }
        }

        if (host.isPaused()) {
          // Crisp single-step: 1 sweep (or drop 1 grain if stable & autoDrip active)
          if (activeCount === 0 && identityPhase === 0 && autoDrip) {
            addGrains(CENTER, CENTER, 1);
          }
          runOneSweep();
          updateTelemetry(true, elapsed);
          return;
        }

        const budget = identityPhase > 0 ? Math.max(sweepsPerFrame, 240) : sweepsPerFrame;
        for (let s = 0; s < budget; s++) {
          if (!runOneSweep()) {
            if (autoDrip) {
              // Random interior grain drop triggers SOC power-law cascades
              const rx = 1 + Math.floor(Math.random() * (GRID_SIZE - 2));
              const ry = 1 + Math.floor(Math.random() * (GRID_SIZE - 2));
              addGrains(rx, ry, 1);
            } else {
              break;
            }
          }
        }

        updateTelemetry(false, elapsed);
      },

      render() {
        const ctx = host.ctx2d;
        if (!ctx || width <= 0 || height <= 0) return;

        ctx.fillStyle = '#06070c';
        ctx.fillRect(0, 0, width, height);

        const pal = PALETTES[paletteId];
        if (aux && imgData && pixels) {
          for (let i = 0; i < GRID_N; i++) {
            const z = grid[i];
            const base = z < 4 ? pal[z] : pal[4];
            if (showHeatmap && heat[i] > 0.05) {
              const alpha = heat[i];
              const br = base & 255;
              const bg = (base >> 8) & 255;
              const bb = (base >> 16) & 255;
              // Hot white-magenta shockwave glow on freshly toppled sites
              const r = Math.min(255, (br + (255 - br) * alpha * 0.85) | 0);
              const g = Math.min(255, (bg + (230 - bg) * alpha * 0.72) | 0);
              const b = Math.min(255, (bb + (255 - bb) * alpha * 0.85) | 0);
              pixels[i] = packRGBA(r, g, b);
            } else {
              pixels[i] = base;
            }
          }
          aux.ctx.putImageData(imgData, 0, 0);

          const side = Math.min(width, height);
          const ox = Math.floor((width - side) * 0.5);
          const oy = Math.floor((height - side) * 0.5);

          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(aux.canvas, ox, oy, side, side);

          ctx.strokeStyle = 'rgba(255, 230, 0, 0.35)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(ox + 0.5, oy + 0.5, side - 1, side - 1);
        }

        // Power-law log-log avalanche histogram inset (bottom-left)
        if (showPowerLaw && width >= 300 && height >= 220) {
          const boxW = 168;
          const boxH = 78;
          const bx = 14;
          const by = height - boxH - 14;

          ctx.fillStyle = 'rgba(6, 8, 14, 0.84)';
          ctx.fillRect(bx, by, boxW, boxH);
          ctx.strokeStyle = 'rgba(255, 230, 0, 0.55)';
          ctx.lineWidth = 1;
          ctx.strokeRect(bx + 0.5, by + 0.5, boxW - 1, boxH - 1);

          ctx.fillStyle = '#ffe600';
          ctx.font = 'bold 9px monospace';
          ctx.fillText(
            host.locale === 'tr'
              ? `LOG-LOG ÇIĞ DAĞILIMI (N=${totalAvalanches})`
              : `LOG-LOG AVALANCHES (N=${totalAvalanches})`,
            bx + 6,
            by + 12
          );

          let maxLog = 1;
          for (let b = 0; b < HIST_BINS; b++) {
            const lv = histBins[b] > 0 ? Math.log10(histBins[b] + 1) : 0;
            if (lv > maxLog) maxLog = lv;
          }

          const plotX = bx + 8;
          const plotY = by + 18;
          const plotW = boxW - 16;
          const plotH = boxH - 26;
          const barW = plotW / HIST_BINS;

          for (let b = 0; b < HIST_BINS; b++) {
            const count = histBins[b];
            const hNorm = count > 0 ? Math.log10(count + 1) / maxLog : 0;
            const bh = Math.max(count > 0 ? 2 : 0, hNorm * plotH);
            ctx.fillStyle = b < 5 ? '#00f0ff' : b < 10 ? '#ffe600' : '#ff2a85';
            ctx.fillRect(plotX + b * barW + 1, plotY + plotH - bh, Math.max(2, barW - 2), bh);
          }
        }
      },

      dispose() {
        clearLattice();
      },
    };
  },
};

export default sandpilePlugin;
