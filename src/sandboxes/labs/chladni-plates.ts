/**
 * Greenroom Chaos & Cymatics Lab — Ernst Chladni (1787) Acoustic Nodal Plates.
 * Ground-up pure TypedArray standing-wave particle physics + WebAudio eigenfrequency drone:
 * - Square plate eigenmode equation: Z(x,y) = cos(n*pi*x)*cos(m*pi*y) ± cos(m*pi*x)*cos(n*pi*y)
 * - 12,000 to 25,000 quartz sand grains driven off antinodes into nodal valleys via exact gradients
 * - Direct Uint32Array pixel rasterizer on managed AuxCanvas for 60 FPS grain density glow
 * - Interactive pointer tools: Scatter Finger, Nodal Damp Pinch, and Bowing Exciter
 * - Synchronized pure resonant WebAudio harmonic tone locked to plate eigenfrequency (Nyquist-safe)
 */

import { clampFinite, warnOnce } from '../engine/diagnostics.ts';
import type {
  CanvasSize,
  ControlSpec,
  PointerInput,
  SandboxHostApi,
  SandboxPlugin,
} from '../engine/types.ts';

type ChladniPresetId = 'cross' | 'star' | 'lattice' | 'mandala' | 'labyrinth' | 'hyper';
type SymmetrySign = 'antisym' | 'sym';
type PlateTool = 'scatter' | 'damp' | 'exciter';

interface ChladniPreset {
  readonly id: ChladniPresetId;
  readonly m: number;
  readonly n: number;
  readonly sym: SymmetrySign;
}

const PRESETS: Record<ChladniPresetId, ChladniPreset> = {
  cross: { id: 'cross', m: 1.0, n: 3.0, sym: 'antisym' },
  star: { id: 'star', m: 2.0, n: 5.0, sym: 'sym' },
  lattice: { id: 'lattice', m: 3.0, n: 4.0, sym: 'antisym' },
  mandala: { id: 'mandala', m: 3.0, n: 7.0, sym: 'sym' },
  labyrinth: { id: 'labyrinth', m: 5.0, n: 8.0, sym: 'antisym' },
  hyper: { id: 'hyper', m: 6.0, n: 11.0, sym: 'sym' },
};

const VALID_PRESETS = new Set<ChladniPresetId>(['cross', 'star', 'lattice', 'mandala', 'labyrinth', 'hyper']);
const VALID_SYMS = new Set<SymmetrySign>(['antisym', 'sym']);
const VALID_TOOLS = new Set<PlateTool>(['scatter', 'damp', 'exciter']);

const MAX_GRAINS = 25000;
const PLATE_BUF_SIZE = 512;
const FIELD_BUF_SIZE = 128;

interface ResonanceRig {
  fundOsc: OscillatorNode;
  overtoneOsc: OscillatorNode;
  subGain: GainNode;
  filter: BiquadFilterNode;
  outGain: GainNode;
}

function packRgba(r: number, g: number, b: number, a = 255): number {
  return ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
}

const CHLADNI_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'telemetry',
    columns: 3,
    items: [
      { id: 'mode', label: { tr: 'ÖZMOD (m,n)', en: 'MODE (m,n)' }, value: '3.0 / 7.0', tone: 'cyan' },
      { id: 'freq', label: { tr: 'ÖZFREKANS', en: 'EIGENFREQ' }, value: '440 Hz', tone: 'yellow' },
      { id: 'settled', label: { tr: 'DÜĞÜM ORANI', en: 'NODAL LOCK' }, value: '0%', tone: 'lime' },
    ],
  },
  {
    kind: 'preset',
    id: 'preset',
    label: { tr: 'REZYONANS ÖZMODLARI', en: 'RESONANT EIGENMODES' },
    activeId: 'mandala',
    columns: 3,
    options: [
      { id: 'cross', label: { tr: '1×3 HAÇ', en: '1×3 CROSS' } },
      { id: 'star', label: { tr: '2×5 YILDIZ', en: '2×5 STAR' } },
      { id: 'lattice', label: { tr: '3×4 KAFES', en: '3×4 LATTICE' } },
      { id: 'mandala', label: { tr: '3×7 MANDALA', en: '3×7 MANDALA' }, accent: '#00f0ff' },
      { id: 'labyrinth', label: { tr: '5×8 LABİRENT', en: '5×8 LABYRINTH' } },
      { id: 'hyper', label: { tr: '6×11 HİPER', en: '6×11 HYPER' } },
    ],
  },
  {
    kind: 'select',
    id: 'symmetry',
    label: { tr: 'DALGA SİMETRİSİ', en: 'WAVE SYMMETRY' },
    value: 'sym',
    options: [
      { value: 'sym', label: { tr: '+ Simetrik (Kosinüs Toplamı)', en: '+ Symmetric (Cosine Sum)' } },
      { value: 'antisym', label: { tr: '− Antisimetrik (Kosinüs Farkı)', en: '− Antisymmetric (Cosine Diff)' } },
    ],
  },
  {
    kind: 'select',
    id: 'tool',
    label: { tr: 'PARMAK / YAY ARACI', en: 'FINGER / BOW TOOL' },
    value: 'scatter',
    options: [
      { value: 'scatter', label: { tr: '✋ Kum Dağıt (Scatter)', en: '✋ Scatter Sand' } },
      { value: 'damp', label: { tr: '📍 Parmak Sönümleme (Düğüm)', en: '📍 Finger Damp (Pinch Node)' } },
      { value: 'exciter', label: { tr: '🎻 Keman Yayı (Titreştir)', en: '🎻 Violin Bow (Excite)' } },
    ],
  },
  {
    kind: 'slider',
    id: 'modeM',
    label: { tr: 'HARMONİK m', en: 'HARMONIC m' },
    min: 1,
    max: 12,
    step: 0.05,
    value: 3.0,
    precision: 2,
  },
  {
    kind: 'slider',
    id: 'modeN',
    label: { tr: 'HARMONİK n', en: 'HARMONIC n' },
    min: 1,
    max: 12,
    step: 0.05,
    value: 7.0,
    precision: 2,
  },
  {
    kind: 'slider',
    id: 'grainCount',
    label: { tr: 'KUM TANESİ', en: 'SAND GRAINS' },
    min: 12000,
    max: 25000,
    step: 1000,
    value: 18000,
  },
  {
    kind: 'slider',
    id: 'drive',
    label: { tr: 'TİTREŞİM GENLİĞİ', en: 'VIBRATION DRIVE' },
    min: 0.25,
    max: 2.5,
    step: 0.05,
    value: 1.15,
    precision: 2,
  },
  {
    kind: 'slider',
    id: 'damping',
    label: { tr: 'SÜRTÜNME SÖNÜMÜ', en: 'PLATE DAMPING' },
    min: 0.72,
    max: 0.96,
    step: 0.01,
    value: 0.86,
    precision: 2,
  },
  {
    kind: 'toggle',
    id: 'showField',
    label: { tr: 'DALGA ISI HARİTASI', en: 'STANDING WAVE FIELD' },
    value: true,
  },
  {
    kind: 'button',
    id: 'shake',
    label: { tr: '🎲 KUMU YENİDEN SERP', en: '🎲 SCATTER FRESH SAND' },
    variant: 'accent',
  },
];

const chladniPlatesPlugin: SandboxPlugin = {
  slug: 'chladni-plates',
  backend: 'canvas2d',
  hudTitle: { tr: 'CHLADNİ SİMATİK HUD', en: 'CHLADNI CYMATICS HUD' },
  tip: {
    tr: '💡 İPUCU: Plakaya dokunup sürükleyerek kumu dağıtın veya parmakla düğüm sönümleyin; ses için tıklayın.',
    en: '💡 TIP: Drag across the metal plate to scatter or damp sand; click plate or sound icon for harmonic resonance.',
  },
  accentColor: '#00f0ff',
  controls: CHLADNI_CONTROLS,
  cursor: 'crosshair',
  maxDpr: 2,
  maxDt: 0.04,
  showTransport: true,
  showAudioToggle: true,

  create(host: SandboxHostApi) {
    let stageW = Math.max(0, host.getSize().width);
    let stageH = Math.max(0, host.getSize().height);

    // Grain buffers in normalized plate coordinates [-1, 1]
    const px = new Float32Array(MAX_GRAINS);
    const py = new Float32Array(MAX_GRAINS);
    const vx = new Float32Array(MAX_GRAINS);
    const vy = new Float32Array(MAX_GRAINS);
    const energy = new Float32Array(MAX_GRAINS);

    let modeM = 3.0;
    let modeN = 7.0;
    let sym: SymmetrySign = 'sym';
    let tool: PlateTool = 'scatter';
    let grainCount = 18000;
    let drive = 1.15;
    let damping = 0.86;
    let showField = true;
    let fieldDirty = true;

    let pointerSnapshot: PointerInput = { ...host.getPointer() };
    let plateRect = { x: 0, y: 0, size: 400 };
    let settledRatio = 0;
    let avgEnergy = 0;
    let lastReadoutTime = -1;
    let rngState = 0x51a7c0de;

    // Offscreen grain raster + standing wave underlay
    let grainAux = host.createAuxCanvas(PLATE_BUF_SIZE, PLATE_BUF_SIZE);
    let grainImg: ImageData | null = grainAux ? grainAux.ctx.createImageData(PLATE_BUF_SIZE, PLATE_BUF_SIZE) : null;
    let grainPixels: Uint32Array | null = grainImg ? new Uint32Array(grainImg.data.buffer) : null;
    const grainAccum = new Uint16Array(PLATE_BUF_SIZE * PLATE_BUF_SIZE);

    let fieldAux = host.createAuxCanvas(FIELD_BUF_SIZE, FIELD_BUF_SIZE);
    let fieldImg: ImageData | null = fieldAux ? fieldAux.ctx.createImageData(FIELD_BUF_SIZE, FIELD_BUF_SIZE) : null;
    let fieldPixels: Uint32Array | null = fieldImg ? new Uint32Array(fieldImg.data.buffer) : null;

    // Precomputed grain intensity LUT (warm quartz -> electric cyan glow)
    const grainLut = new Uint32Array(32);
    grainLut[0] = packRgba(0, 0, 0, 0);
    for (let i = 1; i < 32; i++) {
      const t = Math.min(1, i / 10);
      const r = Math.round(165 + t * 90);
      const g = Math.round(220 + t * 32);
      const b = Math.round(230 + t * 25);
      const a = Math.round(Math.min(255, 115 + t * 140));
      grainLut[i] = packRgba(r, g, b, a);
    }

    let rig: ResonanceRig | null = null;
    let audioStarting = false;

    function nextRand(): number {
      let x = rngState | 0;
      x ^= x << 13;
      x ^= x >>> 17;
      x ^= x << 5;
      rngState = x;
      return (x >>> 0) * 2.3283064365386963e-10;
    }

    function computeEigenFreqHz(): number {
      // Physical Chladni law: f ~ (m^2 + n^2), mapped into rich audible acoustic register
      const raw = 78 + (modeM * modeM + modeN * modeN) * 6.8 + (sym === 'sym' ? 14 : 0);
      return host.audio.clampFreq(raw, 65);
    }

    function seedGrains(): void {
      for (let i = 0; i < MAX_GRAINS; i++) {
        px[i] = nextRand() * 1.94 - 0.97;
        py[i] = nextRand() * 1.94 - 0.97;
        vx[i] = 0;
        vy[i] = 0;
        energy[i] = 1;
      }
    }

    function computePlateRect(): void {
      const pad = 28;
      const availW = Math.max(0, stageW - pad * 2);
      const availH = Math.max(0, stageH - pad * 2);
      const size = Math.max(0, Math.min(availW, availH));
      plateRect = {
        x: (stageW - size) * 0.5,
        y: (stageH - size) * 0.5,
        size,
      };
    }

    function rebuildFieldImage(): void {
      if (!fieldPixels || !fieldImg || !fieldAux) {
        fieldDirty = false;
        return;
      }
      const sign = sym === 'sym' ? 1 : -1;
      const mPi = modeM * Math.PI;
      const nPi = modeN * Math.PI;
      for (let j = 0; j < FIELD_BUF_SIZE; j++) {
        const y = (j / (FIELD_BUF_SIZE - 1)) * 2 - 1;
        const cmy = Math.cos(mPi * y);
        const cny = Math.cos(nPi * y);
        const rowOff = j * FIELD_BUF_SIZE;
        for (let i = 0; i < FIELD_BUF_SIZE; i++) {
          const x = (i / (FIELD_BUF_SIZE - 1)) * 2 - 1;
          const z = Math.cos(nPi * x) * cmy + sign * Math.cos(mPi * x) * cny;
          const absZ = Math.min(1, Math.abs(z) * 0.5);
          // Nodal lines deep obsidian; antinodes subtle cyan/pink polarity glow
          if (z >= 0) {
            const r = Math.round(7 + absZ * 10);
            const g = Math.round(10 + absZ * 42);
            const b = Math.round(16 + absZ * 66);
            fieldPixels[rowOff + i] = packRgba(r, g, b, 255);
          } else {
            const r = Math.round(9 + absZ * 56);
            const g = Math.round(8 + absZ * 16);
            const b = Math.round(16 + absZ * 44);
            fieldPixels[rowOff + i] = packRgba(r, g, b, 255);
          }
        }
      }
      fieldAux.ctx.putImageData(fieldImg, 0, 0);
      fieldDirty = false;
    }

    async function ensureAudioRig(): Promise<void> {
      if (rig || audioStarting || host.audio.isDisposed || host.audio.isMuted) return;
      audioStarting = true;
      try {
        const ctx = await host.audio.unlock();
        if (!ctx || !host.audio.masterGain || host.audio.isDisposed || host.audio.isMuted) return;

        const baseHz = computeEigenFreqHz();
        const fundOsc = host.audio.createOscillator('sine', baseHz);
        const overtoneOsc = host.audio.createOscillator('triangle', baseHz * 2.003);
        const filter = host.audio.createFilter('lowpass', Math.min(3600, baseHz * 4), 2.5);
        if (!fundOsc || !overtoneOsc || !filter) return;

        const subGain = host.audio.trackNode(ctx.createGain());
        subGain.gain.value = 0.16;

        const outGain = host.audio.trackNode(ctx.createGain());
        outGain.gain.value = 0.0001;

        fundOsc.connect(filter);
        overtoneOsc.connect(subGain);
        subGain.connect(filter);
        filter.connect(outGain);
        outGain.connect(host.audio.masterGain);

        fundOsc.start();
        overtoneOsc.start();

        rig = { fundOsc, overtoneOsc, subGain, filter, outGain };
      } catch (err) {
        warnOnce('chladni-audio-init', 'Failed to start Chladni harmonic rig', err);
      } finally {
        audioStarting = false;
      }
    }

    function updateAudio(): void {
      if (!rig) {
        if (host.audio.isUnlocked && !host.audio.isMuted && !host.isPaused() && !audioStarting) {
          void ensureAudioRig();
        }
        return;
      }
      if (!host.audio.isUnlocked) return;
      const shouldPlay = !host.isPaused() && !host.audio.isMuted;
      const baseHz = computeEigenFreqHz();
      const targetGain = shouldPlay
        ? clampFinite(0.055 + drive * 0.035 + avgEnergy * 0.04, 0.01, 0.18, 0.08)
        : 0.0001;

      host.audio.rampParam(rig.fundOsc.frequency, host.audio.clampFreq(baseHz, 60), 0.04);
      host.audio.rampParam(rig.overtoneOsc.frequency, host.audio.clampFreq(baseHz * 2.003, 120), 0.04);
      host.audio.rampParam(rig.filter.frequency, host.audio.clampFreq(baseHz * (2.5 + drive), 200), 0.05);
      host.audio.rampParam(rig.outGain.gain, targetGain, 0.05);
    }

    function applyPreset(id: string): void {
      if (!VALID_PRESETS.has(id as ChladniPresetId)) return;
      const p = PRESETS[id as ChladniPresetId];
      modeM = p.m;
      modeN = p.n;
      sym = p.sym;
      fieldDirty = true;
      host.setParam('modeM', modeM);
      host.setParam('modeN', modeN);
      host.setParam('symmetry', sym);
      host.setActivePreset('preset', p.id);
      // Kick grains gently so transition flows dynamically into the new mode
      for (let i = 0; i < grainCount; i++) {
        vx[i] += (nextRand() - 0.5) * 0.35;
        vy[i] += (nextRand() - 0.5) * 0.35;
      }
      updateAudio();
    }

    seedGrains();
    computePlateRect();

    return {
      resize(size: CanvasSize) {
        stageW = size.width;
        stageH = size.height;
        computePlateRect();
      },

      onControl(id, value) {
        switch (id) {
          case 'modeM':
            modeM = clampFinite(value, 1, 12, 3.0);
            fieldDirty = true;
            updateAudio();
            break;
          case 'modeN':
            modeN = clampFinite(value, 1, 12, 7.0);
            fieldDirty = true;
            updateAudio();
            break;
          case 'symmetry': {
            const raw = String(value);
            if (VALID_SYMS.has(raw as SymmetrySign)) {
              sym = raw as SymmetrySign;
              fieldDirty = true;
              updateAudio();
            }
            break;
          }
          case 'tool': {
            const raw = String(value);
            if (VALID_TOOLS.has(raw as PlateTool)) {
              tool = raw as PlateTool;
            }
            break;
          }
          case 'grainCount':
            grainCount = Math.round(clampFinite(value, 12000, MAX_GRAINS, 18000));
            break;
          case 'drive':
            drive = clampFinite(value, 0.25, 2.5, 1.15);
            updateAudio();
            break;
          case 'damping':
            damping = clampFinite(value, 0.72, 0.96, 0.86);
            break;
          case 'showField':
            showField = Boolean(value);
            break;
        }
      },

      onPreset(controlId, presetId) {
        if (controlId === 'preset') {
          applyPreset(presetId);
        }
      },

      onAction(id) {
        if (id === 'shake') {
          seedGrains();
        }
      },

      onReset() {
        applyPreset('mandala');
        seedGrains();
      },

      onPointerDown(p) {
        pointerSnapshot = p;
        if (!host.audio.isMuted) {
          void ensureAudioRig();
        }
      },

      onPointerMove(p) {
        pointerSnapshot = p;
      },

      onPointerUp(p) {
        pointerSnapshot = p;
      },

      onPointerLeave(p) {
        pointerSnapshot = p;
      },

      onKeyDown(k) {
        if (k.code === 'Space') {
          k.preventDefault();
          host.setPaused(!host.isPaused());
          updateAudio();
        } else if (k.key === 'r' || k.key === 'R') {
          seedGrains();
        }
      },

      update(dt, elapsed) {
        const count = Math.min(grainCount, MAX_GRAINS);
        const sign = sym === 'sym' ? 1 : -1;
        const mPi = modeM * Math.PI;
        const nPi = modeN * Math.PI;

        // Pointer position in normalized plate coords [-1, 1]
        let hasPointer = false;
        let pnx = 0;
        let pny = 0;
        if (pointerSnapshot.inside && pointerSnapshot.down && plateRect.size > 0) {
          pnx = ((pointerSnapshot.x - plateRect.x) / plateRect.size) * 2 - 1;
          pny = ((pointerSnapshot.y - plateRect.y) / plateRect.size) * 2 - 1;
          if (pnx >= -1.15 && pnx <= 1.15 && pny >= -1.15 && pny <= 1.15) {
            hasPointer = true;
          }
        }

        const step = Math.min(dt, 0.033);
        const dampFactor = Math.pow(damping, step * 60);
        const jitterAmp = drive * 0.42;
        const gradScale = drive * 0.09;

        let settled = 0;
        let energySum = 0;

        for (let i = 0; i < count; i++) {
          let x = px[i];
          let y = py[i];
          let ux = vx[i];
          let uy = vy[i];

          const cosNx = Math.cos(nPi * x);
          const sinNx = Math.sin(nPi * x);
          const cosMy = Math.cos(mPi * y);
          const sinMy = Math.sin(mPi * y);

          const cosMx = Math.cos(mPi * x);
          const sinMx = Math.sin(mPi * x);
          const cosNy = Math.cos(nPi * y);
          const sinNy = Math.sin(nPi * y);

          let z = cosNx * cosMy + sign * cosMx * cosNy;
          // Analytic spatial gradient of Z(x,y)
          let dZx = -nPi * sinNx * cosMy - sign * mPi * sinMx * cosNy;
          let dZy = -mPi * cosNx * sinMy - sign * nPi * cosMx * sinNy;

          // Local finger interaction on the plate
          let localDrive = 1.0;
          if (hasPointer) {
            const dx = x - pnx;
            const dy = y - pny;
            const d2 = dx * dx + dy * dy;
            if (d2 < 0.09) {
              const dist = Math.sqrt(d2) + 0.005;
              const falloff = 1 - dist / 0.3;
              if (tool === 'scatter') {
                const push = falloff * 5.2;
                ux += (dx / dist) * push * step;
                uy += (dy / dist) * push * step;
              } else if (tool === 'damp') {
                // Pinches local amplitude to zero, creating a temporary forced node
                localDrive = Math.max(0.05, 1 - falloff * 0.95);
                z *= localDrive;
                dZx *= localDrive;
                dZy *= localDrive;
              } else if (tool === 'exciter') {
                localDrive = 1 + falloff * 2.2;
              }
            }
          }

          const absZ = Math.abs(z);
          if (absZ < 0.14) settled++;
          energySum += absZ;

          // Gradient descent on Z^2 drives grains smoothly toward Z = 0 nodal lines
          const invNorm = 1 / (Math.hypot(dZx, dZy) + 1.5);
          const forceX = -z * dZx * invNorm * gradScale * localDrive;
          const forceY = -z * dZy * invNorm * gradScale * localDrive;

          // Stochastic acoustic chattering proportional to local vibration amplitude |Z|
          const amp = absZ * jitterAmp * localDrive;
          const rx = (nextRand() - 0.5) * amp;
          const ry = (nextRand() - 0.5) * amp;

          ux = (ux + forceX + rx) * dampFactor;
          uy = (uy + forceY + ry) * dampFactor;

          x += ux * step * 3.4;
          y += uy * step * 3.4;

          // Reflective plate edge bounds
          if (x < -0.985) {
            x = -0.985;
            ux = Math.abs(ux) * 0.5;
          } else if (x > 0.985) {
            x = 0.985;
            ux = -Math.abs(ux) * 0.5;
          }
          if (y < -0.985) {
            y = -0.985;
            uy = Math.abs(uy) * 0.5;
          } else if (y > 0.985) {
            y = 0.985;
            uy = -Math.abs(uy) * 0.5;
          }

          px[i] = x;
          py[i] = y;
          vx[i] = ux;
          vy[i] = uy;
          energy[i] = absZ;
        }

        settledRatio = count > 0 ? settled / count : 0;
        avgEnergy = count > 0 ? energySum / count : 0;
        updateAudio();

        if (elapsed - lastReadoutTime >= 0.2) {
          lastReadoutTime = elapsed;
          host.setReadout('mode', `${modeM.toFixed(1)} / ${modeN.toFixed(1)}`, 'cyan');
          host.setReadout('freq', `${Math.round(computeEigenFreqHz())} Hz`, 'yellow');
          host.setReadout('settled', `${Math.round(settledRatio * 100)}%`, settledRatio > 0.65 ? 'lime' : 'default');
        }
      },

      render(elapsed) {
        updateAudio();
        const ctx = host.ctx2d;
        if (!ctx || stageW <= 0 || stageH <= 0) return;

        ctx.fillStyle = '#050608';
        ctx.fillRect(0, 0, stageW, stageH);

        // Subtle stage backdrop grid
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let gx = 40; gx < stageW; gx += 40) {
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, stageH);
        }
        for (let gy = 40; gy < stageH; gy += 40) {
          ctx.moveTo(0, gy);
          ctx.lineTo(stageW, gy);
        }
        ctx.stroke();

        const { x: rx, y: ry, size: rSize } = plateRect;
        if (rSize <= 4) return;

        // Outer metallic plate bezel shadow
        ctx.fillStyle = '#0c0f15';
        ctx.fillRect(rx - 6, ry - 6, rSize + 12, rSize + 12);
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 2;
        ctx.strokeRect(rx - 6, ry - 6, rSize + 12, rSize + 12);

        // Standing wave field underlay
        if (showField && fieldAux) {
          if (fieldDirty) rebuildFieldImage();
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(fieldAux.canvas, rx, ry, rSize, rSize);
        } else {
          ctx.fillStyle = '#090b10';
          ctx.fillRect(rx, ry, rSize, rSize);
        }

        // Direct pixel accumulation for 12k-25k quartz sand grains
        if (grainPixels && grainImg && grainAux) {
          grainAccum.fill(0);
          const count = Math.min(grainCount, MAX_GRAINS);
          const maxCoord = PLATE_BUF_SIZE - 1;
          const half = PLATE_BUF_SIZE * 0.5;
          for (let i = 0; i < count; i++) {
            const gx = Math.min(maxCoord, Math.max(0, Math.floor((px[i] + 1) * half)));
            const gy = Math.min(maxCoord, Math.max(0, Math.floor((py[i] + 1) * half)));
            const idx = gy * PLATE_BUF_SIZE + gx;
            const prev = grainAccum[idx];
            if (prev < 31) grainAccum[idx] = prev + 1;
          }

          const totalPx = PLATE_BUF_SIZE * PLATE_BUF_SIZE;
          for (let i = 0; i < totalPx; i++) {
            grainPixels[i] = grainLut[grainAccum[i]];
          }
          grainAux.ctx.putImageData(grainImg, 0, 0);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(grainAux.canvas, rx, ry, rSize, rSize);
        }

        // Center mounting bolt & corner acoustic rivets
        const cx = rx + rSize * 0.5;
        const cy = ry + rSize * 0.5;
        ctx.fillStyle = 'rgba(0, 240, 255, 0.25)';
        ctx.beginPath();
        ctx.arc(cx, cy, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Active pointer tool ring
        if (pointerSnapshot.inside && pointerSnapshot.down) {
          const ringR = rSize * 0.14;
          const ringColor =
            tool === 'damp' ? '#ffe600' : tool === 'exciter' ? '#ff2a85' : '#00f0ff';
          ctx.strokeStyle = ringColor;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(pointerSnapshot.x, pointerSnapshot.y, ringR * (0.92 + Math.sin(elapsed * 22) * 0.08), 0, Math.PI * 2);
          ctx.stroke();
        }
      },

      dispose() {
        rig = null;
        grainAux = null;
        grainImg = null;
        grainPixels = null;
        fieldAux = null;
        fieldImg = null;
        fieldPixels = null;
      },
    };
  },
};

export default chladniPlatesPlugin;
