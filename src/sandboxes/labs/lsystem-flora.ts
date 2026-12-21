/**
 * Greenroom Esoteric Lab — Aristid Lindenmayer (1968) Algorithmic Botany Studio (`lsystem-flora`).
 * - Live declarative `text` inputs for axiom & production rules (supports deterministic and
 *   stochastic multi-branch rules like `F -> F[+F]F | F[-F]F`).
 * - 6 curated presets: Fractal Plant, Barnsley Tree, Dragon Curve, Koch Snowflake,
 *   Hilbert Curve, and Stochastic Willow.
 * - Strict safety bounds (`MAX_STRING_LEN = 120_000`, `MAX_SEGMENTS = 32_000`, `MAX_STACK = 64`)
 *   prevent browser freezes on explosive or malformed user grammars.
 * - Smooth progressive turtle growth animation, depth-coupled wind sway physics,
 *   wheel zoom & pointer pan, compact bottom `stageSlot` grammar bar, and subtle
 *   Nyquist-clamped growth-chime WebAudio via `host.audio` (`untrackNode` on `onended`).
 */

import { clampFinite, warnOnce } from '../engine/diagnostics.ts';
import type {
  CanvasSize,
  ControlSpec,
  ControlValue,
  PointerInput,
  SandboxHostApi,
  SandboxPlugin,
  SandboxPluginInstance,
  WheelInput,
} from '../engine/types.ts';

const MAX_STRING_LEN = 120_000;
const MAX_SEGMENTS = 32_000;
const MAX_STACK = 64;
const MAX_ITERS = 11;
const RENDER_BUCKETS = 12;

const BOTANICAL_COLORS: readonly string[] = Array.from({ length: RENDER_BUCKETS }, (_, b) => {
  const ratio = b / (RENDER_BUCKETS - 1);
  return `hsl(${Math.round(84 + ratio * 56)}, 72%, ${Math.round(32 + ratio * 34)}%)`;
});

const GEOMETRIC_COLORS: readonly string[] = Array.from({ length: RENDER_BUCKETS }, (_, b) => {
  const ratio = b / (RENDER_BUCKETS - 1);
  return `hsl(${Math.round(110 + ratio * 180)}, 88%, 58%)`;
});

interface FloraPreset {
  id: string;
  label: { tr: string; en: string };
  axiom: string;
  rules: string;
  angleDeg: number;
  iterations: number;
  startAngleDeg: number;
  botanical: boolean;
}

const FLORA_PRESETS: readonly FloraPreset[] = [
  {
    id: 'fractal-plant',
    label: { tr: 'Fraktal Bitki', en: 'Fractal Plant' },
    axiom: 'X',
    rules: 'X=F+[[X]-X]-F[-FX]+X\nF=FF',
    angleDeg: 25,
    iterations: 5,
    startAngleDeg: -75,
    botanical: true,
  },
  {
    id: 'barnsley-tree',
    label: { tr: 'Barnsley Ağacı', en: 'Barnsley Tree' },
    axiom: 'F',
    rules: 'F=FF-[-F+F+F]+[+F-F-F]',
    angleDeg: 22.5,
    iterations: 4,
    startAngleDeg: -90,
    botanical: true,
  },
  {
    id: 'dragon-curve',
    label: { tr: 'Ejderha Eğrisi', en: 'Dragon Curve' },
    axiom: 'FX',
    rules: 'X=X+YF+\nY=-FX-Y',
    angleDeg: 90,
    iterations: 10,
    startAngleDeg: 0,
    botanical: false,
  },
  {
    id: 'koch-snowflake',
    label: { tr: 'Koch Kar Tanesi', en: 'Koch Snowflake' },
    axiom: 'F++F++F',
    rules: 'F=F-F++F-F',
    angleDeg: 60,
    iterations: 4,
    startAngleDeg: 0,
    botanical: false,
  },
  {
    id: 'hilbert-curve',
    label: { tr: 'Hilbert Eğrisi', en: 'Hilbert Curve' },
    axiom: 'A',
    rules: 'A=-BF+AFA+FB-\nB=+AF-BFB-FA+',
    angleDeg: 90,
    iterations: 5,
    startAngleDeg: 0,
    botanical: false,
  },
  {
    id: 'stochastic-willow',
    label: { tr: 'Stokastik Söğüt', en: 'Stochastic Willow' },
    axiom: 'F',
    rules: 'F=F[+F]F[-F]F | F[+F]F | F[-F]F[+F]',
    angleDeg: 24,
    iterations: 4,
    startAngleDeg: -90,
    botanical: true,
  },
];

const PRESET_MAP = new Map<string, FloraPreset>(FLORA_PRESETS.map((p) => [p.id, p]));

const FLORA_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'telemetry',
    columns: 3,
    items: [
      { id: 'segments', label: { tr: 'DAL / PARÇA', en: 'SEGMENTS' }, value: '0', tone: 'lime' },
      { id: 'strLen', label: { tr: 'DİZGE BOYU', en: 'STRING LEN' }, value: '0', tone: 'cyan' },
      { id: 'zoomVal', label: { tr: 'YAKINLAŞMA', en: 'ZOOM' }, value: '1.0×', tone: 'yellow' },
    ],
  },
  {
    kind: 'preset',
    id: 'preset',
    label: { tr: 'BOTANİK & FRAKTAL PRESETLER', en: 'BOTANICAL & FRACTAL PRESETS' },
    activeId: 'fractal-plant',
    columns: 2,
    options: FLORA_PRESETS.map((p) => ({ id: p.id, label: p.label })),
  },
  {
    kind: 'text',
    id: 'axiom',
    label: { tr: 'AKSİYOM (BAŞLANGIÇ)', en: 'AXIOM' },
    value: 'X',
    monospace: true,
    placeholder: { tr: 'örn. X veya F', en: 'e.g. X or F' },
  },
  {
    kind: 'text',
    id: 'rules',
    label: { tr: 'ÜRETİM KURALLARI (SATIR BAŞINA 1)', en: 'PRODUCTION RULES (1 PER LINE)' },
    value: 'X=F+[[X]-X]-F[-FX]+X\nF=FF',
    multiline: true,
    rows: 3,
    monospace: true,
    placeholder: { tr: 'F=FF | F[+F]F', en: 'F=FF | F[+F]F' },
  },
  {
    kind: 'slider',
    id: 'iterations',
    label: { tr: 'YİNELEME DERİNLİĞİ', en: 'ITERATIONS' },
    min: 1,
    max: MAX_ITERS,
    step: 1,
    value: 5,
  },
  {
    kind: 'slider',
    id: 'angle',
    label: { tr: 'DÖNÜŞ AÇISI', en: 'TURN ANGLE' },
    min: 5,
    max: 120,
    step: 0.5,
    value: 25,
    unit: '°',
    precision: 1,
  },
  {
    kind: 'slider',
    id: 'wind',
    label: { tr: 'RÜZGAR SALINIMI', en: 'WIND SWAY' },
    min: 0,
    max: 1.5,
    step: 0.05,
    value: 0.45,
    precision: 2,
  },
  {
    kind: 'slider',
    id: 'growSpeed',
    label: { tr: 'BÜYÜME HIZI', en: 'GROWTH SPEED' },
    min: 0.1,
    max: 2.5,
    step: 0.1,
    value: 0.75,
    precision: 1,
  },
  {
    kind: 'button',
    id: 'regrow',
    label: { tr: '🌱 YENİDEN FİLİZLENDİR', en: '🌱 REGROW FLORA' },
    variant: 'primary',
  },
  {
    kind: 'button',
    id: 'recenter',
    label: { tr: '⌖ KADRAJI SIĞDIR', en: '⌖ FIT VIEWPORT' },
    variant: 'default',
  },
];

const CHIME_FREQS = [329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function parseRules(raw: string): Map<string, string[]> {
  const map = new Map<string, string[]>();
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith('#') || line.startsWith('//')) continue;
    const eqIdx = line.indexOf('=');
    const arrowIdx = line.indexOf('->');
    let lhs = '';
    let rhs = '';
    if (arrowIdx > 0 && (eqIdx === -1 || arrowIdx < eqIdx)) {
      lhs = line.slice(0, arrowIdx).trim();
      rhs = line.slice(arrowIdx + 2).trim();
    } else if (eqIdx > 0) {
      lhs = line.slice(0, eqIdx).trim();
      rhs = line.slice(eqIdx + 1).trim();
    } else {
      continue;
    }
    if (lhs.length !== 1 || rhs.length === 0) continue;
    const alts = rhs
      .split('|')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    if (alts.length === 0) continue;
    const existing = map.get(lhs);
    if (existing) existing.push(...alts);
    else map.set(lhs, alts);
  }
  return map;
}

function deriveLSystem(
  axiomRaw: string,
  rules: Map<string, string[]>,
  iterations: number,
  seed: number
): { result: string; capped: boolean } {
  let current = (axiomRaw || 'F').trim().slice(0, 64) || 'F';
  let capped = false;
  const rng = mulberry32(seed);

  for (let iter = 0; iter < iterations; iter++) {
    let next = '';
    for (let i = 0; i < current.length; i++) {
      const ch = current[i];
      const alts = rules.get(ch);
      const expansion = alts
        ? alts.length === 1
          ? alts[0]
          : alts[Math.floor(rng() * alts.length)]
        : ch;

      if (next.length + expansion.length > MAX_STRING_LEN) {
        next += expansion.slice(0, Math.max(0, MAX_STRING_LEN - next.length));
        capped = true;
        break;
      }
      next += expansion;
    }
    current = next;
    if (capped) break;
  }

  return { result: current, capped };
}

function createLSystemInstance(host: SandboxHostApi): SandboxPluginInstance {
  let presetId = 'fractal-plant';
  let axiom = FLORA_PRESETS[0].axiom;
  let rulesText = FLORA_PRESETS[0].rules;
  let iterations = FLORA_PRESETS[0].iterations;
  let angleDeg = FLORA_PRESETS[0].angleDeg;
  let startAngleDeg = FLORA_PRESETS[0].startAngleDeg;
  let botanical = FLORA_PRESETS[0].botanical;
  let windStrength = 0.45;
  let growSpeed = 0.75;
  let seed = 1337;

  // Flat compiled turtle segment buffers (zero-GC during render/wind sway)
  const segX0 = new Float32Array(MAX_SEGMENTS);
  const segY0 = new Float32Array(MAX_SEGMENTS);
  const segX1 = new Float32Array(MAX_SEGMENTS);
  const segY1 = new Float32Array(MAX_SEGMENTS);
  const segDepth = new Uint8Array(MAX_SEGMENTS);
  const segIsLeaf = new Uint8Array(MAX_SEGMENTS);
  const bucketHead = new Int32Array(RENDER_BUCKETS);
  const bucketNext = new Int32Array(MAX_SEGMENTS);
  const leafNext = new Int32Array(MAX_SEGMENTS);

  let segCount = 0;
  let maxDepth = 1;
  let derivedLen = 0;
  let wasCapped = false;
  let minX = -1;
  let maxX = 1;
  let minY = -1;
  let maxY = 1;

  let growth = 0;
  let lastChimeMilestone = 0;
  let windTime = 0;
  let audioCooldown = 0;

  // Viewport camera (pan & zoom)
  let viewW = 0;
  let viewH = 0;
  let zoom = 1;
  let panX = 0;
  let panY = 0;
  let dragging = false;

  // Compact stageSlot footer summary
  let slotSummaryEl: HTMLDivElement | null = null;

  function playGrowthChime(progress: number): void {
    if (audioCooldown > 0 || host.audio.isMuted || host.audio.isDisposed) return;
    const ctx = host.audio.ctx;
    const master = host.audio.masterGain;
    if (!ctx || !master || ctx.state !== 'running') return;

    audioCooldown = 0.14;
    const idx = Math.min(CHIME_FREQS.length - 1, Math.max(0, Math.floor(progress * CHIME_FREQS.length)));
    const freq = host.audio.clampFreq(CHIME_FREQS[idx], 100);
    const osc = host.audio.createOscillator('sine', freq);
    if (!osc) return;

    const gain = host.audio.trackNode(ctx.createGain());
    const now = ctx.currentTime;
    const dur = 0.22;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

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
        warnOnce('lsystem-flora:audio-disconnect', 'Error disconnecting growth chime nodes', err);
      }
    };
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function buildStageSlot(): void {
    if (typeof document === 'undefined' || !host.stageSlot) return;
    const tr = host.locale === 'tr';
    host.stageSlot.innerHTML = '';

    const bar = document.createElement('div');
    bar.style.cssText =
      'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;font-family:"JetBrains Mono",ui-monospace,monospace;font-size:11px;';

    slotSummaryEl = document.createElement('div');
    slotSummaryEl.style.cssText = 'color:#a3e635;font-weight:700;';

    const legend = document.createElement('div');
    legend.style.cssText = 'color:#a1a1aa;font-size:10px;';
    legend.textContent = tr
      ? 'KOMUTLAR: F/G=İleri Çiz · +=Sağa Dön · -=Sola Dön · [=Dal Kaydet · ]=Dala Dön · |=Stokastik Alternatif'
      : 'TURTLE OPS: F/G=Draw Forward · +=Turn Right · -=Turn Left · [=Push Branch · ]=Pop Branch · |=Stochastic Alt';

    bar.append(slotSummaryEl, legend);
    host.stageSlot.appendChild(bar);
  }

  function compileFlora(resetGrowth = true): void {
    const parsed = parseRules(rulesText);
    const derived = deriveLSystem(axiom, parsed, iterations, seed);
    derivedLen = derived.result.length;
    wasCapped = derived.capped;

    const str = derived.result;
    const turnRad = (angleDeg * Math.PI) / 180;
    let x = 0;
    let y = 0;
    let ang = (startAngleDeg * Math.PI) / 180;
    let depth = 0;
    maxDepth = 1;
    segCount = 0;

    minX = 0;
    maxX = 0;
    minY = 0;
    maxY = 0;

    const stackX = new Float64Array(MAX_STACK);
    const stackY = new Float64Array(MAX_STACK);
    const stackA = new Float64Array(MAX_STACK);
    const stackD = new Uint8Array(MAX_STACK);
    let sp = 0;
    let overflowDepth = 0;

    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === 'F' || ch === 'G') {
        if (segCount >= MAX_SEGMENTS) {
          wasCapped = true;
          break;
        }
        const nx = x + Math.cos(ang);
        const ny = y + Math.sin(ang);
        segX0[segCount] = x;
        segY0[segCount] = y;
        segX1[segCount] = nx;
        segY1[segCount] = ny;
        segDepth[segCount] = depth;
        const nextCh = i + 1 < str.length ? str[i + 1] : '';
        segIsLeaf[segCount] = nextCh === ']' || i === str.length - 1 ? 1 : 0;
        segCount++;

        x = nx;
        y = ny;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      } else if (ch === '+') {
        ang += turnRad;
      } else if (ch === '-') {
        ang -= turnRad;
      } else if (ch === '[') {
        if (overflowDepth === 0 && sp < MAX_STACK) {
          stackX[sp] = x;
          stackY[sp] = y;
          stackA[sp] = ang;
          stackD[sp] = depth;
          sp++;
          depth++;
          if (depth > maxDepth) maxDepth = depth;
        } else {
          overflowDepth++;
          wasCapped = true;
        }
      } else if (ch === ']') {
        if (overflowDepth > 0) {
          overflowDepth--;
        } else if (sp > 0) {
          sp--;
          x = stackX[sp];
          y = stackY[sp];
          ang = stackA[sp];
          depth = stackD[sp];
        }
      }
    }

    if (resetGrowth) {
      growth = 0.02;
      lastChimeMilestone = 0;
    }

    host.setReadout('segments', String(segCount), 'lime');
    host.setReadout('strLen', derivedLen > 9999 ? `${(derivedLen / 1000).toFixed(1)}k` : String(derivedLen), 'cyan');
    host.setReadout('zoomVal', `${zoom.toFixed(1)}×`, 'yellow');
    host.setStatus(
      wasCapped
        ? host.locale === 'tr'
          ? 'SINIRLANDI (GÜVENLİ)'
          : 'CAPPED (SAFE)'
        : host.locale === 'tr'
          ? 'BÜYÜYOR'
          : 'GROWING',
      wasCapped ? 'yellow' : 'lime'
    );

    if (slotSummaryEl) {
      const tr = host.locale === 'tr';
      slotSummaryEl.textContent =
        `${tr ? 'AKSİYOM' : 'AXIOM'}: ${axiom || 'F'} · ` +
        `${tr ? 'DERİNLİK' : 'ITER'}: ${iterations} · ` +
        `${tr ? 'DAL' : 'BRANCHES'}: ${segCount}` +
        (wasCapped ? (tr ? ' · [GÜVENLİ LİMİT]' : ' · [SAFETY CAP]') : '');
    }
  }

  function renderFlora(ctx: CanvasRenderingContext2D): void {
    if (viewW <= 0 || viewH <= 0) return;

    ctx.fillStyle = '#060a07';
    ctx.fillRect(0, 0, viewW, viewH);

    if (segCount === 0) return;

    const spanX = Math.max(1e-3, maxX - minX);
    const spanY = Math.max(1e-3, maxY - minY);
    const baseScale = Math.min((viewW * 0.82) / spanX, (viewH * 0.82) / spanY);
    const scale = baseScale * zoom;
    const midX = (minX + maxX) * 0.5;
    const midY = (minY + maxY) * 0.5;
    const cx = viewW * 0.5 + panX;
    const cy = viewH * 0.5 + panY;

    const visibleCount = Math.max(1, Math.min(segCount, Math.floor(segCount * growth)));
    const invMaxDepth = 1 / Math.max(1, maxDepth);
    const gust = Math.sin(windTime * 1.45) + 0.45 * Math.sin(windTime * 3.1);
    const sqrtZoom = Math.sqrt(zoom);
    const tipIndex = growth < 1 ? visibleCount - 1 : -1;
    const tipFrac = tipIndex >= 0 ? segCount * growth - Math.floor(segCount * growth) : 1;

    ctx.lineCap = 'round';

    if (botanical) {
      bucketHead.fill(-1);
      let limeLeafHead = -1;
      let yellowLeafHead = -1;

      for (let i = 0; i < visibleCount; i++) {
        const depthRatio = segDepth[i] * invMaxDepth;
        const b = Math.min(RENDER_BUCKETS - 1, Math.floor(depthRatio * RENDER_BUCKETS));
        bucketNext[i] = bucketHead[b];
        bucketHead[b] = i;

        if (segIsLeaf[i] === 1 && depthRatio > 0.35) {
          if (depthRatio > 0.72) {
            leafNext[i] = yellowLeafHead;
            yellowLeafHead = i;
          } else {
            leafNext[i] = limeLeafHead;
            limeLeafHead = i;
          }
        }
      }

      const swayBase = windStrength * gust * 18 * zoom;
      for (let b = 0; b < RENDER_BUCKETS; b++) {
        let idx = bucketHead[b];
        if (idx === -1) continue;
        const bucketRatio = b / (RENDER_BUCKETS - 1);
        ctx.strokeStyle = BOTANICAL_COLORS[b];
        ctx.lineWidth = Math.max(0.8, (1 - bucketRatio * 0.72) * 3.4 * sqrtZoom);
        ctx.beginPath();
        while (idx !== -1) {
          const depthRatio = segDepth[idx] * invMaxDepth;
          const swayFactor = swayBase * Math.pow(depthRatio, 1.55);
          const x0 = cx + (segX0[idx] - midX) * scale + swayFactor * 0.7;
          const y0 = cy + (segY0[idx] - midY) * scale;
          let tx = cx + (segX1[idx] - midX) * scale + swayFactor;
          let ty = cy + (segY1[idx] - midY) * scale;
          if (idx === tipIndex) {
            tx = x0 + (tx - x0) * tipFrac;
            ty = y0 + (ty - y0) * tipFrac;
          }
          ctx.moveTo(x0, y0);
          ctx.lineTo(tx, ty);
          idx = bucketNext[idx];
        }
        ctx.stroke();
      }

      const leafR = Math.max(1.6, 2.5 * sqrtZoom);
      const drawLeafBatch = (head: number, fillStyle: string): void => {
        if (head === -1) return;
        ctx.fillStyle = fillStyle;
        ctx.beginPath();
        let idx = head;
        while (idx !== -1) {
          const depthRatio = segDepth[idx] * invMaxDepth;
          const swayFactor = swayBase * Math.pow(depthRatio, 1.55);
          const x0 = cx + (segX0[idx] - midX) * scale + swayFactor * 0.7;
          const y0 = cy + (segY0[idx] - midY) * scale;
          let tx = cx + (segX1[idx] - midX) * scale + swayFactor;
          let ty = cy + (segY1[idx] - midY) * scale;
          if (idx === tipIndex) {
            tx = x0 + (tx - x0) * tipFrac;
            ty = y0 + (ty - y0) * tipFrac;
          }
          ctx.moveTo(tx + leafR, ty);
          ctx.arc(tx, ty, leafR, 0, Math.PI * 2);
          idx = leafNext[idx];
        }
        ctx.fill();
      };
      drawLeafBatch(limeLeafHead, '#a3e635');
      drawLeafBatch(yellowLeafHead, '#ffe600');
    } else {
      ctx.lineWidth = Math.max(1.0, Math.min(2.6, 1.5 * sqrtZoom));
      for (let b = 0; b < RENDER_BUCKETS; b++) {
        const start = Math.floor((b * segCount) / RENDER_BUCKETS);
        if (start >= visibleCount) break;
        const end = Math.min(visibleCount, Math.floor(((b + 1) * segCount) / RENDER_BUCKETS));
        if (end <= start) continue;

        ctx.strokeStyle = GEOMETRIC_COLORS[b];
        ctx.beginPath();
        for (let i = start; i < end; i++) {
          const x0 = cx + (segX0[i] - midX) * scale;
          const y0 = cy + (segY0[i] - midY) * scale;
          let tx = cx + (segX1[i] - midX) * scale;
          let ty = cy + (segY1[i] - midY) * scale;
          if (i === tipIndex) {
            tx = x0 + (tx - x0) * tipFrac;
            ty = y0 + (ty - y0) * tipFrac;
          }
          ctx.moveTo(x0, y0);
          ctx.lineTo(tx, ty);
        }
        ctx.stroke();
      }
    }
  }

  buildStageSlot();
  compileFlora(true);

  return {
    resize(size: CanvasSize) {
      viewW = size.width;
      viewH = size.height;
    },

    update(dt: number) {
      const safeDt = clampFinite(dt, 0, 0.1, 1 / 60);
      windTime += safeDt;
      audioCooldown = Math.max(0, audioCooldown - safeDt);

      if (growth < 1) {
        growth = Math.min(1, growth + safeDt * growSpeed * 0.45);
        const milestone = Math.floor(growth * 7);
        if (milestone > lastChimeMilestone) {
          lastChimeMilestone = milestone;
          playGrowthChime(growth);
        }
        if (growth >= 1 && !wasCapped) {
          host.setStatus(host.locale === 'tr' ? 'TAMAMLANDI' : 'FULL BLOOM', 'lime');
        }
      }
    },

    render() {
      const ctx = host.ctx2d;
      if (!ctx) return;
      renderFlora(ctx);
    },

    onControl(id: string, value: ControlValue) {
      if (id === 'axiom' && typeof value === 'string') {
        axiom = value.slice(0, 64);
        compileFlora(true);
      } else if (id === 'rules' && typeof value === 'string') {
        rulesText = value.slice(0, 1024);
        compileFlora(true);
      } else if (id === 'iterations') {
        iterations = Math.round(clampFinite(value, 1, MAX_ITERS, iterations));
        compileFlora(true);
      } else if (id === 'angle') {
        angleDeg = clampFinite(value, 5, 120, angleDeg);
        compileFlora(false);
      } else if (id === 'wind') {
        windStrength = clampFinite(value, 0, 1.5, windStrength);
      } else if (id === 'growSpeed') {
        growSpeed = clampFinite(value, 0.1, 2.5, growSpeed);
      }
    },

    onPreset(controlId: string, nextId: string) {
      if (controlId === 'preset') {
        const p = PRESET_MAP.get(nextId);
        if (!p) return;
        void host.audio.unlock();
        presetId = p.id;
        axiom = p.axiom;
        rulesText = p.rules;
        angleDeg = p.angleDeg;
        iterations = p.iterations;
        startAngleDeg = p.startAngleDeg;
        botanical = p.botanical;
        zoom = 1;
        panX = 0;
        panY = 0;
        host.setActivePreset('preset', presetId);
        host.setParam('axiom', axiom);
        host.setParam('rules', rulesText);
        host.setParam('angle', angleDeg);
        host.setParam('iterations', iterations);
        compileFlora(true);
      }
    },

    onAction(id: string) {
      if (id === 'regrow') {
        void host.audio.unlock();
        seed = (seed + 7919) >>> 0;
        compileFlora(true);
      } else if (id === 'recenter') {
        zoom = 1;
        panX = 0;
        panY = 0;
        host.setReadout('zoomVal', '1.0×', 'yellow');
      }
    },

    onReset() {
      const p = FLORA_PRESETS[0];
      presetId = p.id;
      axiom = p.axiom;
      rulesText = p.rules;
      angleDeg = p.angleDeg;
      iterations = p.iterations;
      startAngleDeg = p.startAngleDeg;
      botanical = p.botanical;
      windStrength = 0.45;
      growSpeed = 0.75;
      zoom = 1;
      panX = 0;
      panY = 0;
      host.setActivePreset('preset', presetId);
      host.setParam('axiom', axiom);
      host.setParam('rules', rulesText);
      host.setParam('angle', angleDeg);
      host.setParam('iterations', iterations);
      host.setParam('wind', windStrength);
      host.setParam('growSpeed', growSpeed);
      compileFlora(true);
    },

    onPointerDown() {
      void host.audio.unlock();
      dragging = true;
    },

    onPointerMove(pointer: PointerInput) {
      if (!dragging || !pointer.down) return;
      panX = clampFinite(panX + clampFinite(pointer.dx, -200, 200, 0), -2000, 2000, panX);
      panY = clampFinite(panY + clampFinite(pointer.dy, -200, 200, 0), -2000, 2000, panY);
    },

    onPointerUp() {
      dragging = false;
    },

    onPointerLeave() {
      dragging = false;
    },

    onWheel(wheel: WheelInput) {
      const dy = clampFinite(wheel.deltaY, -300, 300, 0);
      const nextZoom = clampFinite(zoom * Math.exp(-dy * 0.0014), 0.2, 12, zoom);
      zoom = nextZoom;
      host.setReadout('zoomVal', `${zoom.toFixed(1)}×`, 'yellow');
    },

    dispose() {
      if (host.stageSlot) {
        host.stageSlot.innerHTML = '';
      }
      slotSummaryEl = null;
    },
  };
}

const lsystemFloraPlugin: SandboxPlugin = {
  slug: 'lsystem-flora',
  backend: 'canvas2d',
  hudTitle: { tr: 'L-SİSTEM ALGORİTMİK BOTANİK', en: 'L-SYSTEM ALGORITHMIC BOTANY' },
  tip: {
    tr: 'Sürükle: kaydır · Tekerlek: yakınlaştır · Aksiyom ve üretim kurallarını canlı düzenleyin',
    en: 'Drag: pan · Wheel: zoom · Edit axiom & production rules live in the HUD',
  },
  accentColor: '#a3e635',
  controls: FLORA_CONTROLS,
  context2dOptions: { alpha: false },
  maxDpr: 2,
  showTransport: true,
  showAudioToggle: true,
  stageSlotMode: 'bottom',
  cursor: 'grab',
  create: createLSystemInstance,
};

export default lsystemFloraPlugin;
