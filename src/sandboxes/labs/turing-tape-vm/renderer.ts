/**
 * High-craft Canvas2D Renderer for Universal 1D Turing Machine & Busy Beaver Lab.
 * - Top Viewport: Live zooming/panning 1D infinite tape with glowing read/write head carriage.
 * - Bottom Viewport: Zero-GC Uint32Array ImageData 2D space-time diagram revealing BB(5)
 *   highway/tree fractals, with hover crosshair telemetry and Plus Mode Hunter overlay.
 */

import {
  EMPTY_CELL_COLOR,
  HEAD_MARKER_COLOR,
  STATE_COLORS,
  STATE_LABELS,
  TAPE_CAPACITY,
  TAPE_ORIGIN,
  computeTapeEntropy,
  type BbHunterSession,
  type SpacetimeBuffer,
  type TuringVmState,
} from './core.ts';

export interface TapeCamera {
  centerCell: number; // floating-point absolute tape index
  cellWidth: number; // logical px per cell [14..56]
  followHead: boolean;
  writeFlash: number; // 0..1 decaying flash intensity
}

export interface CanvasHover {
  active: boolean;
  x: number;
  y: number;
}

export interface StageLayout {
  width: number;
  height: number;
  tapeTop: number;
  tapeHeight: number;
  stTop: number;
  stHeight: number;
  stLeft: number;
  stWidth: number;
}

export interface RenderOptions {
  locale: 'tr' | 'en';
  warping: boolean;
  expectedSteps: number | null;
  plusActive: boolean;
  hunterRunning: boolean;
  hunterSession: BbHunterSession | null;
  hunterRate: number; // trials/sec
}

/** Pre-packed ABGR uint32 palette for little-endian ImageData blitting. */
function hexToAbgr(hex: string): number {
  const clean = hex.startsWith('#') ? hex.slice(1) : hex;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
}

const SPACETIME_PALETTE_ABGR = new Uint32Array([
  hexToAbgr(EMPTY_CELL_COLOR), // 0: zero
  hexToAbgr(STATE_COLORS[0]), // 1: A
  hexToAbgr(STATE_COLORS[1]), // 2: B
  hexToAbgr(STATE_COLORS[2]), // 3: C
  hexToAbgr(STATE_COLORS[3]), // 4: D
  hexToAbgr(STATE_COLORS[4]), // 5: E
  hexToAbgr(STATE_COLORS[5]), // 6: F
  hexToAbgr(STATE_COLORS[6]), // 7: G
  hexToAbgr(STATE_COLORS[7]), // 8: H
  hexToAbgr(HEAD_MARKER_COLOR), // 9: head marker
]);

export function computeStageLayout(width: number, height: number): StageLayout {
  const tapeHeight = Math.max(108, Math.min(148, Math.round(height * 0.24)));
  const stTop = tapeHeight + 2;
  const stHeight = Math.max(1, height - stTop);
  return {
    width,
    height,
    tapeTop: 0,
    tapeHeight,
    stTop,
    stHeight,
    stLeft: 0,
    stWidth: width,
  };
}

export function hitTestTapeCell(
  x: number,
  y: number,
  layout: StageLayout,
  camera: TapeCamera
): number | null {
  if (y < layout.tapeTop || y > layout.tapeTop + layout.tapeHeight) return null;
  const dx = x - layout.width * 0.5;
  const cell = Math.round(camera.centerCell + dx / camera.cellWidth);
  if (cell < 1 || cell >= TAPE_CAPACITY - 1) return null;
  return cell;
}

function formatCompactInt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}k`;
  return n.toLocaleString('en-US');
}

export class TuringStageRenderer {
  private offscreen: HTMLCanvasElement | null = null;
  private offCtx: CanvasRenderingContext2D | null = null;
  private imgData: ImageData | null = null;
  private imgU32: Uint32Array | null = null;
  private offW = 0;
  private offH = 0;

  private ensureOffscreen(w: number, h: number): boolean {
    if (typeof document === 'undefined') return false;
    if (this.offscreen && this.offW === w && this.offH === h && this.imgData && this.imgU32) {
      return true;
    }
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) return false;
    const img = ctx.createImageData(w, h);
    this.offscreen = c;
    this.offCtx = ctx;
    this.imgData = img;
    this.imgU32 = new Uint32Array(img.data.buffer);
    this.offW = w;
    this.offH = h;
    return true;
  }

  public dispose(): void {
    this.offscreen = null;
    this.offCtx = null;
    this.imgData = null;
    this.imgU32 = null;
    this.offW = 0;
    this.offH = 0;
  }

  public render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    vm: TuringVmState,
    buf: SpacetimeBuffer,
    camera: TapeCamera,
    hover: CanvasHover,
    opts: RenderOptions
  ): StageLayout {
    const layout = computeStageLayout(width, height);
    if (width < 32 || height < 32) return layout;

    // Background fill
    ctx.fillStyle = '#09090B';
    ctx.fillRect(0, 0, width, height);

    this.renderTapeStrip(ctx, layout, vm, camera, hover, opts);
    this.renderSpacetimeDiagram(ctx, layout, vm, buf, hover, opts);

    // Hard brutalist divider between 1D tape and 2D space-time
    ctx.fillStyle = '#27272A';
    ctx.fillRect(0, layout.tapeHeight, width, 2);

    return layout;
  }

  private renderTapeStrip(
    ctx: CanvasRenderingContext2D,
    layout: StageLayout,
    vm: TuringVmState,
    camera: TapeCamera,
    hover: CanvasHover,
    opts: RenderOptions
  ): void {
    const { width, tapeHeight } = layout;
    const cw = camera.cellWidth;
    const cellH = Math.min(48, Math.max(30, tapeHeight - 58));
    const cellTop = Math.round(tapeHeight - cellH - 22);
    const centerX = width * 0.5;
    const halfVisible = Math.ceil(width / (2 * cw)) + 2;
    const centerInt = Math.floor(camera.centerCell);
    const startCell = Math.max(0, centerInt - halfVisible);
    const endCell = Math.min(TAPE_CAPACITY - 1, centerInt + halfVisible);

    // Subtle recessed track backdrop
    ctx.fillStyle = '#111115';
    ctx.fillRect(0, 0, width, tapeHeight);

    // Subtle track rail lines
    ctx.fillStyle = '#27272A';
    ctx.fillRect(0, cellTop - 3, width, 1);
    ctx.fillRect(0, cellTop + cellH + 2, width, 1);

    const hoveredCell = hover.active ? hitTestTapeCell(hover.x, hover.y, layout, camera) : null;
    const activeStateIdx = Math.max(0, Math.min(7, vm.state));
    const activeColor = STATE_COLORS[activeStateIdx] ?? STATE_COLORS[0];

    // Draw visible tape cells
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const labelStep = cw < 20 ? 5 : cw < 30 ? 2 : 1;

    for (let idx = startCell; idx <= endCell; idx++) {
      const cx = centerX + (idx - camera.centerCell) * cw;
      const x0 = cx - cw * 0.5;
      const bit = vm.tape[idx];
      const colorIdx = vm.tapeColor[idx];
      const isHead = idx === vm.head;
      const isOrigin = idx === TAPE_ORIGIN;
      const isHovered = idx === hoveredCell;

      // Cell fill
      if (bit === 1) {
        const fill = STATE_COLORS[(colorIdx > 0 ? colorIdx - 1 : 0) % STATE_COLORS.length];
        ctx.fillStyle = fill;
        ctx.fillRect(x0 + 1, cellTop, cw - 2, cellH);
        // Subtle top bevel
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(x0 + 1, cellTop, cw - 2, 3);
      } else {
        ctx.fillStyle = isHovered ? '#27272A' : '#18181B';
        ctx.fillRect(x0 + 1, cellTop, cw - 2, cellH);
      }

      // Cell border
      ctx.strokeStyle = isHead ? '#FFFFFF' : isHovered ? '#A1A1AA' : '#2E2E35';
      ctx.lineWidth = isHead ? 2 : 1;
      ctx.strokeRect(x0 + 1.5, cellTop + 0.5, cw - 3, cellH - 1);

      // Symbol glyph
      if (cw >= 16) {
        ctx.font = `700 ${Math.min(20, Math.max(11, Math.round(cw * 0.5)))}px "JetBrains Mono", ui-monospace, monospace`;
        ctx.fillStyle = bit === 1 ? '#09090B' : '#52525B';
        ctx.fillText(bit === 1 ? '1' : '0', cx, cellTop + cellH * 0.5 + 1);
      }

      // Coordinate tick below cell
      const rel = idx - TAPE_ORIGIN;
      if (isOrigin) {
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(cx - 2, cellTop + cellH + 5, 4, 4);
      }
      if (rel % labelStep === 0 || isOrigin || isHead) {
        ctx.font = '600 9px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillStyle = isHead ? '#FFFFFF' : isOrigin ? '#F59E0B' : '#71717A';
        ctx.fillText(rel === 0 ? '0' : rel > 0 ? `+${rel}` : String(rel), cx, cellTop + cellH + 14);
      }
    }

    // Draw Read/Write Head Carriage if visible (or directional indicator if offscreen)
    const headX = centerX + (vm.head - camera.centerCell) * cw;
    const headVisible = headX >= -cw && headX <= width + cw;

    if (headVisible) {
      // Glowing halo behind head
      const flashBoost = camera.writeFlash * 14;
      ctx.save();
      ctx.shadowColor = activeColor;
      ctx.shadowBlur = 12 + flashBoost;

      // Downward pointer chevron into active cell
      ctx.fillStyle = activeColor;
      ctx.beginPath();
      ctx.moveTo(headX, cellTop - 3);
      ctx.lineTo(headX - 8, cellTop - 13);
      ctx.lineTo(headX + 8, cellTop - 13);
      ctx.closePath();
      ctx.fill();

      // Head carriage box
      const badgeW = 104;
      const badgeH = 22;
      const badgeX = Math.max(8, Math.min(width - badgeW - 8, headX - badgeW * 0.5));
      const badgeY = Math.max(8, cellTop - 37);

      ctx.fillStyle = vm.status === 'halted' ? '#22C55E' : vm.status === 'tape_overflow' ? '#EF4444' : activeColor;
      ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 2;
      ctx.strokeRect(badgeX, badgeY, badgeW, badgeH);
      ctx.restore();

      const isTr = opts.locale === 'tr';
      const stateLabel =
        vm.status === 'halted'
          ? isTr ? 'DURDU' : 'HALT'
          : vm.status === 'tape_overflow'
            ? isTr ? 'TAŞMA' : 'OVFL'
            : vm.status === 'undefined_transition'
              ? isTr ? 'TANIMSIZ' : 'UNDEF'
              : `${isTr ? 'DURUM' : 'STATE'} ${STATE_LABELS[activeStateIdx]}`;
      const dirGlyph = vm.lastDir === 1 ? '→' : '←';

      ctx.font = '800 11px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillStyle = '#09090B';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${stateLabel} ${dirGlyph}`, badgeX + badgeW * 0.5, badgeY + badgeH * 0.5 + 0.5);
    } else {
      // Off-screen head indicator pill
      const onLeft = headX < 0;
      const pillX = onLeft ? 10 : width - 116;
      const pillY = 10;
      ctx.fillStyle = activeColor;
      ctx.fillRect(pillX, pillY, 106, 20);
      ctx.font = '800 10px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillStyle = '#09090B';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const relH = vm.head - TAPE_ORIGIN;
      const headWord = opts.locale === 'tr' ? 'KAFA' : 'HEAD';
      ctx.fillText(onLeft ? `← ${headWord} (${relH})` : `${headWord} (${relH}) →`, pillX + 53, pillY + 10);
    }

    // Top-left mini tape hint
    ctx.font = '600 10px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = '#71717A';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const tapeTitle =
      opts.locale === 'tr'
        ? `1D SONSUZ BANT · TIKLA: 0↔1 · KAYDIR/YAKINLAŞTIR`
        : `1D INFINITE TAPE · CLICK: 0↔1 · DRAG/WHEEL ZOOM`;
    ctx.fillText(tapeTitle, 12, 8);

    // Top-right quick metrics
    ctx.textAlign = 'right';
    ctx.fillStyle = '#E4E4E7';
    const span = vm.maxHead - vm.minHead + 1;
    const metricText = `t=${vm.stepCount.toLocaleString('en-US')}  Σ=${vm.onesCount.toLocaleString('en-US')}  SPAN=${span.toLocaleString('en-US')}`;
    ctx.fillText(metricText, width - 12, 8);
  }

  private renderSpacetimeDiagram(
    ctx: CanvasRenderingContext2D,
    layout: StageLayout,
    vm: TuringVmState,
    buf: SpacetimeBuffer,
    hover: CanvasHover,
    opts: RenderOptions
  ): void {
    const { width, stTop, stHeight } = layout;
    if (stHeight < 16) return;

    // Blit SpacetimeBuffer ring via Uint32Array ImageData
    if (this.ensureOffscreen(buf.width, buf.height) && this.offCtx && this.imgData && this.imgU32 && this.offscreen) {
      const dst = this.imgU32;
      const src = buf.pixels;
      const w = buf.width;
      const h = buf.height;
      const count = buf.filledRows;
      const emptyColor = SPACETIME_PALETTE_ABGR[0];

      if (count === 0) {
        dst.fill(emptyColor);
      } else {
        const startRow = count < h ? 0 : buf.headRow;
        for (let y = 0; y < h; y++) {
          const dstOff = y * w;
          if (y < count) {
            const ringRow = (startRow + y) % h;
            const srcOff = ringRow * w;
            for (let x = 0; x < w; x++) {
              const code = src[srcOff + x];
              dst[dstOff + x] = SPACETIME_PALETTE_ABGR[code < 10 ? code : 1];
            }
          } else {
            dst.fill(emptyColor, dstOff, dstOff + w);
          }
        }
      }

      this.offCtx.putImageData(this.imgData, 0, 0);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.offscreen, 0, 0, w, h, 0, stTop, width, stHeight);
      ctx.restore();
    }

    // Subtle origin x=0 vertical hairline
    const span = Math.max(1, buf.viewMax - buf.viewMin + 1);
    const originX = ((TAPE_ORIGIN - buf.viewMin + 0.5) / span) * width;
    if (originX >= 0 && originX <= width) {
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(Math.round(originX) + 0.5, stTop);
      ctx.lineTo(Math.round(originX) + 0.5, stTop + stHeight);
      ctx.stroke();
    }

    // Top-left space-time header label
    ctx.font = '700 10px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = 'rgba(9, 9, 11, 0.78)';
    ctx.fillRect(8, stTop + 8, 250, 18);
    ctx.fillStyle = '#A1A1AA';
    const stLabel =
      opts.locale === 'tr'
        ? `2D UZAY-ZAMAN · [${buf.viewMin - TAPE_ORIGIN} .. +${buf.viewMax - TAPE_ORIGIN}]`
        : `2D SPACE-TIME · [${buf.viewMin - TAPE_ORIGIN} .. +${buf.viewMax - TAPE_ORIGIN}]`;
    ctx.fillText(stLabel, 13, stTop + 12);

    // Step axis ticks on left edge
    if (buf.filledRows > 2) {
      const oldestRingIdx = buf.filledRows < buf.height ? 0 : buf.headRow;
      const newestRingIdx = (buf.headRow - 1 + buf.height) % buf.height;
      const tTop = buf.rowSteps[oldestRingIdx];
      const tBot = buf.rowSteps[newestRingIdx];
      const botY = stTop + Math.min(stHeight - 28, Math.max(36, (buf.filledRows / buf.height) * stHeight));

      ctx.fillStyle = 'rgba(9, 9, 11, 0.75)';
      ctx.fillRect(8, stTop + 28, 86, 15);
      ctx.fillRect(8, botY - 14, 96, 15);

      ctx.font = '600 9px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillStyle = '#71717A';
      ctx.fillText(`t₀=${formatCompactInt(tTop)}`, 12, stTop + 31);
      ctx.fillStyle = '#E4E4E7';
      ctx.fillText(`t=${formatCompactInt(tBot)}`, 12, botY - 11);
    }

    // Status seal (Halted / Overflow / Undefined / Warping) in top-right of space-time panel
    if (opts.warping) {
      const pct =
        opts.expectedSteps && opts.expectedSteps > 0
          ? Math.min(100, (vm.stepCount / opts.expectedSteps) * 100)
          : null;
      const txt =
        pct !== null
          ? `⚡ WARP ${formatCompactInt(vm.stepCount)} (${pct.toFixed(1)}%)`
          : `⚡ WARP ${formatCompactInt(vm.stepCount)}`;
      this.drawSeal(ctx, width - 12, stTop + 10, txt, '#F59E0B', '#09090B');
    } else if (vm.status === 'halted') {
      const txt =
        opts.locale === 'tr'
          ? `■ DURDU · S=${vm.stepCount.toLocaleString('en-US')} · Σ=${vm.onesCount.toLocaleString('en-US')}`
          : `■ HALTED · S=${vm.stepCount.toLocaleString('en-US')} · Σ=${vm.onesCount.toLocaleString('en-US')}`;
      this.drawSeal(ctx, width - 12, stTop + 10, txt, '#22C55E', '#09090B');
    } else if (vm.status === 'tape_overflow') {
      const txt = opts.locale === 'tr' ? '■ BANT SINIRI (65K)' : '■ TAPE BOUNDARY (65K)';
      this.drawSeal(ctx, width - 12, stTop + 10, txt, '#EF4444', '#FFFFFF');
    } else if (vm.status === 'undefined_transition') {
      const txt = opts.locale === 'tr' ? '■ TANIMSIZ GEÇİŞ (---)' : '■ UNDEFINED RULE (---)';
      this.drawSeal(ctx, width - 12, stTop + 10, txt, '#EC4899', '#FFFFFF');
    }

    // Hover crosshair + inspection pill on space-time diagram
    if (hover.active && hover.y >= stTop && hover.y <= stTop + stHeight && buf.filledRows > 0) {
      const relY = (hover.y - stTop) / stHeight;
      const rowOffset = Math.floor(relY * buf.height);
      if (rowOffset >= 0 && rowOffset < buf.filledRows) {
        const startRow = buf.filledRows < buf.height ? 0 : buf.headRow;
        const ringRow = (startRow + rowOffset) % buf.height;
        const stepAtRow = buf.rowSteps[ringRow];
        const stateAtRow = buf.rowStates[ringRow];
        const cellAtX = buf.viewMin + Math.floor((hover.x / width) * span) - TAPE_ORIGIN;

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(0, Math.round(hover.y) + 0.5);
        ctx.lineTo(width, Math.round(hover.y) + 0.5);
        ctx.moveTo(Math.round(hover.x) + 0.5, stTop);
        ctx.lineTo(Math.round(hover.x) + 0.5, stTop + stHeight);
        ctx.stroke();
        ctx.setLineDash([]);

        const pillText = `t=${Math.round(stepAtRow).toLocaleString('en-US')} · x=${cellAtX >= 0 ? `+${cellAtX}` : cellAtX} · ${STATE_LABELS[stateAtRow] ?? 'A'}`;
        ctx.font = '700 10px "JetBrains Mono", ui-monospace, monospace';
        const tw = ctx.measureText(pillText).width + 14;
        const px = Math.max(8, Math.min(width - tw - 8, hover.x + 12));
        const py = Math.max(stTop + 8, hover.y - 26);

        ctx.fillStyle = '#09090B';
        ctx.fillRect(px, py, tw, 20);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(px, py, tw, 20);
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(pillText, px + 7, py + 10);
      }
    }

    // Bottom telemetry footer bar (Entropy + Plus Mode Hunter ribbon when active)
    const barH = opts.plusActive && opts.hunterSession ? 26 : 20;
    const barY = stTop + stHeight - barH;
    ctx.fillStyle = 'rgba(9, 9, 11, 0.86)';
    ctx.fillRect(0, barY, width, barH);
    ctx.fillStyle = '#27272A';
    ctx.fillRect(0, barY, width, 1);

    ctx.font = '600 10px "JetBrains Mono", ui-monospace, monospace';
    ctx.textBaseline = 'middle';

    if (opts.plusActive && opts.hunterSession) {
      const hs = opts.hunterSession;
      const isTr = opts.locale === 'tr';
      const bestS = hs.bestSteps ? `S=${hs.bestSteps.steps}` : 'S=—';
      const bestSig = hs.bestOnes ? `Σ=${hs.bestOnes.ones}` : 'Σ=—';
      const rateStr = opts.hunterRunning
        ? `${formatCompactInt(Math.round(opts.hunterRate))}/s`
        : isTr
          ? 'DURAKLATILDI'
          : 'PAUSED';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#F59E0B';
      ctx.fillText(
        isTr
          ? `⚡ AVCI [${hs.numStates}Q · ${rateStr}]  TEST=${formatCompactInt(hs.totalTested)}  DURAN=${formatCompactInt(hs.haltedCount)}  EN İYİ ${bestS} / ${bestSig}`
          : `⚡ HUNTER [${hs.numStates}Q · ${rateStr}]  TESTED=${formatCompactInt(hs.totalTested)}  HALT=${formatCompactInt(hs.haltedCount)}  BEST ${bestS} / ${bestSig}`,
        12,
        barY + barH * 0.5
      );
      if (hs.bestSteps) {
        ctx.textAlign = 'right';
        ctx.fillStyle = '#22C55E';
        ctx.fillText(hs.bestSteps.tnf, width - 12, barY + barH * 0.5);
      }
    } else {
      const isTr = opts.locale === 'tr';
      const entropy = computeTapeEntropy(vm);
      const activeSpan = vm.maxHead - vm.minHead + 1;
      const relHead = vm.head - TAPE_ORIGIN;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#A1A1AA';
      ctx.fillText(
        isTr
          ? `H(bant)=${entropy.toFixed(3)} bit  ·  KAFA=${relHead >= 0 ? `+${relHead}` : relHead}  ·  ARALIK=${activeSpan.toLocaleString('en-US')}`
          : `H(tape)=${entropy.toFixed(3)} bits  ·  HEAD=${relHead >= 0 ? `+${relHead}` : relHead}  ·  SPAN=${activeSpan.toLocaleString('en-US')}`,
        12,
        barY + barH * 0.5
      );
      ctx.textAlign = 'right';
      ctx.fillStyle = '#71717A';
      ctx.fillText(
        isTr ? '65.536 HÜCRELİ SINIRLI BANT' : '65,536-CELL BOUNDED TAPE',
        width - 12,
        barY + barH * 0.5
      );
    }
  }

  private drawSeal(
    ctx: CanvasRenderingContext2D,
    rightX: number,
    topY: number,
    text: string,
    bg: string,
    fg: string
  ): void {
    ctx.font = '800 11px "JetBrains Mono", ui-monospace, monospace';
    const w = ctx.measureText(text).width + 18;
    const x = Math.max(8, rightX - w);
    ctx.fillStyle = bg;
    ctx.fillRect(x, topY, w, 22);
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, topY, w, 22);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + w * 0.5, topY + 11.5);
  }
}
