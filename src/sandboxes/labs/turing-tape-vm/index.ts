/**
 * Greenroom Flagship Automata Lab — Universal 1D Turing Machine & Busy Beaver Lab (`turing-tape-vm`).
 * - Pure functional TypedArray core (`./core.ts`) running BB(5) 47,176,870 steps at ~90M steps/sec.
 * - High-craft Canvas2D dual viewport (`./renderer.ts`): zooming 1D infinite tape + auto-rescaling
 *   2D space-time fractal diagram with hover crosshair telemetry.
 * - Collapsible Creative Brutalist TNF compiler, live Q×{0,1} rule-mutation matrix, and
 *   Plus Mode zero-GC Live Busy Beaver Hunter (`./panel.ts`).
 * - Nyquist-clamped WebAudio tape-head & state sonification via `host.audio`.
 */

import { clampFinite } from '../../engine/diagnostics.ts';
import type {
  CanvasSize,
  ControlSpec,
  ControlValue,
  KeyInput,
  PointerInput,
  SandboxHostApi,
  SandboxPlugin,
  SandboxPluginInstance,
  WheelInput,
} from '../../engine/types.ts';
import {
  SPEED_STEPS_PER_TICK,
  STATE_LABELS,
  TAPE_CAPACITY,
  TAPE_ORIGIN,
  TM_PRESETS,
  WARP_HARD_CAP,
  appendSpacetimeRow,
  createBbHunterSession,
  createSpacetimeBuffer,
  createTuringVm,
  getPresetById,
  parseTnfString,
  resetBbHunterSession,
  resetSpacetimeBuffer,
  resetTuringVm,
  stepBbHunterBatch,
  stepTuringBatch,
  toggleTapeCell,
  type TmPreset,
  type TuringMachineTable,
} from './core.ts';
import { TuringInspectorPanel } from './panel.ts';
import {
  TuringStageRenderer,
  computeStageLayout,
  hitTestTapeCell,
  type CanvasHover,
  type StageLayout,
  type TapeCamera,
} from './renderer.ts';

// Pentatonic C-major / Dorian state pitches (A..H), always clamped <= 0.45 * sampleRate
const STATE_FREQS_HZ = [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33] as const;

function formatSpeedLabel(idxRaw: number): string {
  const idx = Math.max(0, Math.min(SPEED_STEPS_PER_TICK.length - 1, Math.round(idxRaw)));
  const steps = SPEED_STEPS_PER_TICK[idx];
  if (steps >= 1_000) return `${steps / 1_000}k/tick`;
  return `${steps}/tick`;
}

function formatCompactCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}k`;
  return n.toLocaleString('en-US');
}

const TURING_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'telemetry',
    columns: 3,
    items: [
      { id: 'steps', label: { tr: 'ADIM (S)', en: 'STEPS (S)' }, value: '0', tone: 'yellow' },
      { id: 'ones', label: { tr: 'BİRLİK (Σ)', en: 'ONES (Σ)' }, value: '0', tone: 'cyan' },
      { id: 'stateSpan', label: { tr: 'DURUM / ALAN', en: 'STATE / SPAN' }, value: 'A · 1', tone: 'lime' },
    ],
  },
  {
    kind: 'preset',
    id: 'quickPreset',
    label: { tr: 'ŞAMPİYON PRESETLER', en: 'FLAGSHIP PRESETS' },
    activeId: 'bb5',
    columns: 2,
    options: [
      { id: 'bb5', label: { tr: 'BB(5) 47.17M', en: 'BB(5) 47.17M' } },
      { id: 'bb4', label: { tr: 'BB(4) 107', en: 'BB(4) 107' } },
      { id: 'antihydra', label: { tr: 'ANTİHYDRA', en: 'ANTIHYDRA' } },
      { id: 'bb6-kropitz', label: { tr: 'BB(6) KROPİTZ', en: 'BB(6) KROPITZ' } },
    ],
  },
  {
    kind: 'select',
    id: 'machine',
    label: { tr: 'MAKİNE KÜTÜPHANESİ (11)', en: 'MACHINE LIBRARY (11)' },
    value: 'bb5',
    options: TM_PRESETS.map((p) => ({
      value: p.id,
      label: p.label,
    })),
  },
  {
    kind: 'slider',
    id: 'speedIdx',
    label: { tr: 'YÜRÜTME HIZI', en: 'CLOCK SPEED' },
    min: 0,
    max: SPEED_STEPS_PER_TICK.length - 1,
    step: 1,
    value: 5,
    format: formatSpeedLabel,
  },
  {
    kind: 'slider',
    id: 'cellWidth',
    label: { tr: 'BANT YAKINLAŞTIRMA', en: 'TAPE ZOOM' },
    min: 14,
    max: 56,
    step: 2,
    value: 30,
    unit: 'px',
  },
  {
    kind: 'toggle',
    id: 'followHead',
    label: { tr: 'KAFAYI TAKİP ET', en: 'FOLLOW HEAD' },
    value: true,
    onLabel: { tr: 'KİLİTLİ', en: 'LOCKED' },
    offLabel: { tr: 'SERBEST', en: 'FREE' },
  },
  {
    kind: 'toggle',
    id: 'sonify',
    label: { tr: 'KAFA SONİFİKASYONU', en: 'TAPE SONIFICATION' },
    value: false,
    onLabel: { tr: 'AÇIK', en: 'ON' },
    offLabel: { tr: 'KAPALI', en: 'OFF' },
  },
  {
    kind: 'button',
    id: 'warp',
    label: { tr: '⚡ DURANA KADAR IŞINLA (WARP)', en: '⚡ WARP TO HALT (500K/F)' },
    variant: 'primary',
  },
  {
    kind: 'button',
    id: 'center',
    label: { tr: '⌖ KAFAYA ORTALA', en: '⌖ CENTER ON HEAD' },
    variant: 'default',
  },
  {
    kind: 'button',
    id: 'toggleInspector',
    label: { tr: '⚙ TNF TABLOSU AÇ/KAPAT', en: '⚙ TOGGLE TNF MATRIX' },
    variant: 'default',
  },
  {
    kind: 'button',
    id: 'hunterToggle',
    label: { tr: '⚡ PLUS: BB AVCISINI BAŞLAT/DURDUR', en: '⚡ PLUS: START/STOP BB HUNTER' },
    variant: 'accent',
    plusOnly: true,
  },
];

function createTuringInstance(host: SandboxHostApi): SandboxPluginInstance {
  const initialPreset = getPresetById('bb5');
  const parsedInit = parseTnfString(initialPreset.tnf);
  if (!parsedInit.ok) {
    throw new Error(`Invalid built-in preset ${initialPreset.id}: ${parsedInit.error}`);
  }

  let currentPreset: TmPreset | null = initialPreset;
  let currentInitialTape = initialPreset.initialTape;
  const vm = createTuringVm(parsedInit.table, currentInitialTape);
  const spacetime = createSpacetimeBuffer(512, 300, 16);
  appendSpacetimeRow(spacetime, vm);

  const renderer = new TuringStageRenderer();
  let lastLayout: StageLayout = computeStageLayout(host.getSize().width, host.getSize().height);

  const camera: TapeCamera = {
    centerCell: TAPE_ORIGIN,
    cellWidth: 30,
    followHead: true,
    writeFlash: 0,
  };

  const hover: CanvasHover = { active: false, x: 0, y: 0 };

  let speedIdx = initialPreset.defaultSpeedIdx;
  let sonifyEnabled = false;
  let warping = false;
  let warpTargetCap = WARP_HARD_CAP;
  let slowAccum = 0;

  // Audio rate-limiting & O(1) persistent voice (zero per-pulse AudioNode allocations)
  let lastBeepTime = 0;
  let prevStatus = vm.status;
  let pulseOsc: OscillatorNode | null = null;
  let pulseEnv: GainNode | null = null;
  let voiceCtx: AudioContext | null = null;

  // Pointer drag-to-pan state on 1D tape strip
  let draggingTape = false;
  let dragMoved = false;
  let dragStartX = 0;
  let dragStartCenter = TAPE_ORIGIN;

  // Plus Mode live Busy Beaver Hunter state
  const hunterSession = createBbHunterSession(4, 1024, 0x1337c0de);
  let hunterRunning = false;
  let hunterRate = 0;
  let hunterRateSamples = 0;
  let hunterRateWindowStart = 0;
  let pausedHunterInterval: number | null = null;

  // Mount collapsible brutalist TNF inspector + Plus Hunter into host.stageSlot
  const panel =
    typeof document !== 'undefined' && host.stageSlot
      ? new TuringInspectorPanel(host.stageSlot, host.locale, {
          onApplyTable(table: TuringMachineTable, initTape?: string) {
            currentPreset = null;
            if (initTape !== undefined) currentInitialTape = initTape;
            warping = false;
            resetTuringVm(vm, table, currentInitialTape);
            resetSpacetimeBuffer(spacetime, 16);
            appendSpacetimeRow(spacetime, vm);
            camera.centerCell = TAPE_ORIGIN;
            prevStatus = vm.status;
            syncTelemetry();
            renderCurrentFrame();
          },
          onHunterToggle() {
            toggleHunter();
          },
          onHunterReset(numStates: number, stepLimit: number) {
            const nextSeed = (hunterSession.rngState ^ 0x9e3779b9) >>> 0;
            resetBbHunterSession(hunterSession, numStates, stepLimit, nextSeed);
            hunterRate = 0;
            hunterRateSamples = 0;
            hunterRateWindowStart = performance.now();
            renderCurrentFrame();
          },
          onLoadHunterTnf(tnf: string) {
            const parsed = parseTnfString(tnf);
            if (!parsed.ok) return;
            currentPreset = null;
            currentInitialTape = '';
            warping = false;
            resetTuringVm(vm, parsed.table, '');
            resetSpacetimeBuffer(spacetime, 16);
            appendSpacetimeRow(spacetime, vm);
            camera.centerCell = TAPE_ORIGIN;
            camera.followHead = true;
            host.setParam('followHead', true);
            speedIdx = 1;
            host.setParam('speedIdx', 1);
            host.setPaused(false);
            prevStatus = vm.status;
            syncTelemetry();
            renderCurrentFrame();
          },
        })
      : null;

  function ensurePulseVoice(ctx: AudioContext, master: GainNode): boolean {
    if (pulseOsc && pulseEnv && voiceCtx === ctx) return true;
    const osc = host.audio.createOscillator('triangle', 220);
    if (!osc) return false;
    const env = host.audio.trackNode(ctx.createGain());
    env.gain.setValueAtTime(0.0001, ctx.currentTime);
    osc.connect(env);
    env.connect(master);
    osc.start(ctx.currentTime);
    pulseOsc = osc;
    pulseEnv = env;
    voiceCtx = ctx;
    host.audio.trackCleanup(() => {
      pulseOsc = null;
      pulseEnv = null;
      voiceCtx = null;
    });
    return true;
  }

  function playStepPulse(stateIdx: number, wroteOne: boolean, isHalt = false): void {
    if (!sonifyEnabled || host.audio.isMuted || !host.audio.isUnlocked) return;
    const ctx = host.audio.ctx;
    const master = host.audio.masterGain;
    if (!ctx || !master) return;

    const now = ctx.currentTime;
    if (!isHalt && now - lastBeepTime < 0.045) return;
    lastBeepTime = now;

    if (!ensurePulseVoice(ctx, master) || !pulseOsc || !pulseEnv) return;

    const baseHz = STATE_FREQS_HZ[Math.max(0, stateIdx) % STATE_FREQS_HZ.length];
    const targetHz = host.audio.clampFreq(wroteOne ? baseHz * 1.5 : baseHz);
    const dur = isHalt ? 0.28 : 0.042;
    const peak = isHalt ? 0.14 : wroteOne ? 0.055 : 0.028;

    pulseOsc.type = isHalt ? 'triangle' : wroteOne ? 'square' : 'sine';
    host.audio.rampParam(pulseOsc.frequency, targetHz, 0.003);

    pulseEnv.gain.cancelScheduledValues(now);
    pulseEnv.gain.setValueAtTime(0.0001, now);
    pulseEnv.gain.linearRampToValueAtTime(peak, now + 0.004);
    pulseEnv.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  }

  function loadPreset(presetId: string): void {
    const preset = getPresetById(presetId);
    const parsed = parseTnfString(preset.tnf);
    if (!parsed.ok) return;

    currentPreset = preset;
    currentInitialTape = preset.initialTape;
    warping = false;
    slowAccum = 0;

    resetTuringVm(vm, parsed.table, currentInitialTape);
    resetSpacetimeBuffer(spacetime, 16);
    appendSpacetimeRow(spacetime, vm);

    speedIdx = preset.defaultSpeedIdx;
    camera.centerCell = TAPE_ORIGIN;
    camera.followHead = true;
    camera.writeFlash = 0;
    prevStatus = vm.status;

    host.setParam('machine', preset.id);
    host.setParam('speedIdx', speedIdx);
    host.setParam('followHead', true);
    if (preset.id === 'bb5' || preset.id === 'bb4' || preset.id === 'antihydra' || preset.id === 'bb6-kropitz') {
      host.setActivePreset('quickPreset', preset.id);
    }
    syncTelemetry();
  }

  function syncTelemetry(): void {
    const span = vm.maxHead - vm.minHead + 1;
    const stChar =
      vm.status === 'halted'
        ? 'HALT'
        : vm.status === 'tape_overflow'
          ? 'OVFL'
          : vm.status === 'undefined_transition'
            ? 'UNDEF'
            : STATE_LABELS[Math.max(0, vm.state) % STATE_LABELS.length];

    host.setReadout('steps', formatCompactCount(vm.stepCount), 'yellow');
    host.setReadout('ones', vm.onesCount.toLocaleString('en-US'), 'cyan');
    host.setReadout('stateSpan', `${stChar} · ${formatCompactCount(span)}`, vm.status === 'halted' ? 'lime' : 'default');

    if (warping) {
      host.setStatus('WARP', 'yellow');
    } else if (vm.status === 'halted') {
      host.setStatus(host.locale === 'tr' ? 'DURDU' : 'HALTED', 'lime');
    } else if (vm.status === 'tape_overflow') {
      host.setStatus('65K CAP', 'pink');
    } else if (vm.status === 'undefined_transition') {
      host.setStatus('UNDEF', 'pink');
    } else if (host.isPaused()) {
      host.setStatus(host.locale === 'tr' ? 'DURAKLATILDI' : 'PAUSED', 'cyan');
    } else {
      host.setStatus(host.locale === 'tr' ? 'ÇALIŞIYOR' : 'RUNNING', 'lime');
    }
  }

  function tickHunterBatch(): void {
    const trialsPerFrame = hunterSession.numStates >= 5 ? 48 : 96;
    const brokeRecord = stepBbHunterBatch(hunterSession, trialsPerFrame);
    hunterRateSamples += trialsPerFrame;
    const nowMs = performance.now();
    if (hunterRateWindowStart === 0) hunterRateWindowStart = nowMs;
    const elapsedMs = nowMs - hunterRateWindowStart;
    if (elapsedMs >= 350) {
      hunterRate = (hunterRateSamples * 1000) / elapsedMs;
      hunterRateSamples = 0;
      hunterRateWindowStart = nowMs;
    }
    if (brokeRecord) {
      playStepPulse(3, true, true);
    }
  }

  function renderCurrentFrame(): void {
    const ctx = host.ctx2d;
    const size = host.getSize();
    if (ctx && size.width >= 32 && size.height >= 32) {
      lastLayout = renderer.render(ctx, size.width, size.height, vm, spacetime, camera, hover, {
        locale: host.locale,
        warping,
        expectedSteps: currentPreset?.expectedSteps ?? null,
        plusActive: host.isPlus(),
        hunterRunning,
        hunterSession: host.isPlus() ? hunterSession : null,
        hunterRate,
      });
    }

    if (panel) {
      panel.update({
        vm,
        locale: host.locale,
        plusActive: host.isPlus(),
        hunterRunning,
        hunterSession,
        hunterRate,
      });
    }
  }

  function stopHunterTimer(): void {
    if (pausedHunterInterval !== null) {
      if (typeof host.clearInterval === 'function') {
        host.clearInterval(pausedHunterInterval);
      }
      pausedHunterInterval = null;
    }
  }

  function syncHunterTimer(): void {
    if (hunterRunning && host.isPlus()) {
      if (pausedHunterInterval === null && typeof host.setInterval === 'function') {
        // Keep Plus Hunter running live while main VM is paused (even when engine skips paused rAF renders)
        pausedHunterInterval = host.setInterval(() => {
          if (!hunterRunning || !host.isPlus()) {
            stopHunterTimer();
            return;
          }
          if (!host.isPaused()) return;
          tickHunterBatch();
          renderCurrentFrame();
        }, 33);
      }
    } else {
      stopHunterTimer();
    }
  }

  function toggleHunter(): void {
    hunterRunning = !hunterRunning;
    hunterRateSamples = 0;
    hunterRateWindowStart = performance.now();
    if (!hunterRunning) {
      hunterRate = 0;
    }
    syncHunterTimer();
    if (hunterRunning) {
      host.setStatus(host.locale === 'tr' ? 'AVCI AKTİF' : 'HUNTER LIVE', 'yellow');
    } else {
      syncTelemetry();
    }
    renderCurrentFrame();
  }

  function startWarp(toggleIfActive: boolean): void {
    if (toggleIfActive && warping) {
      warping = false;
      syncTelemetry();
      return;
    }
    if (vm.status === 'halted' || vm.status === 'tape_overflow' || vm.status === 'undefined_transition') {
      resetTuringVm(vm, undefined, currentInitialTape);
      resetSpacetimeBuffer(spacetime, 16);
      appendSpacetimeRow(spacetime, vm);
      prevStatus = vm.status;
    }
    warpTargetCap = Math.min(WARP_HARD_CAP, vm.stepCount + WARP_HARD_CAP);
    warping = true;
    host.setPaused(false);
    syncTelemetry();
  }

  function runVmSteps(stepBudget: number): void {
    if (vm.status === 'halted' || vm.status === 'tape_overflow' || vm.status === 'undefined_transition') {
      warping = false;
      return;
    }

    const res = stepTuringBatch(vm, stepBudget);
    if (res.status === 'halted' || res.status === 'tape_overflow' || res.status === 'undefined_transition') {
      warping = false;
    }
    if (res.stepsExecuted > 0) {
      appendSpacetimeRow(spacetime, vm);
      if (res.writesCount > 0) {
        camera.writeFlash = Math.min(1, camera.writeFlash + 0.65);
      }
      if (res.status === 'halted' && prevStatus !== 'halted') {
        playStepPulse(res.lastState, true, true);
      } else if (res.status !== 'tape_overflow' && res.status !== 'undefined_transition') {
        playStepPulse(res.lastState, res.lastWrite === 1, false);
      }
    }
    prevStatus = vm.status;
  }

  // Initial telemetry sync
  syncTelemetry();

  return {
    resize(size: CanvasSize) {
      lastLayout = computeStageLayout(size.width, size.height);
    },

    update(dt: number) {
      const safeDt = clampFinite(dt, 0, 0.1, 0.016);
      camera.writeFlash = Math.max(0, camera.writeFlash - safeDt * 4.5);

      // Run Plus Mode Busy Beaver Hunter live in background frames when active
      if (host.isPlus() && hunterRunning) {
        tickHunterBatch();
      }

      // Advance main Turing VM.
      // When paused, update() is only invoked by HUD ⏭ STEP (host.stepOnce()):
      // always advance by exactly 1 deterministic transition regardless of speedIdx/warp.
      if (host.isPaused()) {
        warping = false;
        slowAccum = 0;
        runVmSteps(1);
        if (camera.followHead && !draggingTape) {
          camera.centerCell = vm.head;
        }
        syncTelemetry();
        return;
      }

      if (warping) {
        const remaining = warpTargetCap - vm.stepCount;
        if (remaining <= 0) {
          warping = false;
        } else {
          // 500k steps per frame (~5.5ms) paints ~95 crisp rows across BB(5)'s 47.17M run!
          runVmSteps(Math.min(500_000, remaining));
        }
      } else {
        const idx = Math.max(0, Math.min(SPEED_STEPS_PER_TICK.length - 1, Math.round(speedIdx)));
        const rate = SPEED_STEPS_PER_TICK[idx];
        if (rate === 1) {
          // Smooth readable ~6 steps/sec at lowest speed setting
          slowAccum += safeDt * 6;
          if (slowAccum >= 1) {
            const count = Math.floor(slowAccum);
            slowAccum -= count;
            runVmSteps(count);
          }
        } else {
          runVmSteps(rate);
        }
      }

      // Smoothly track head on 1D tape strip when locked
      if (camera.followHead && !draggingTape) {
        const diff = vm.head - camera.centerCell;
        if (Math.abs(diff) > 20) {
          camera.centerCell = vm.head;
        } else {
          camera.centerCell += diff * Math.min(1, safeDt * 14);
        }
      }

      syncTelemetry();
    },

    render() {
      renderCurrentFrame();
    },

    onControl(id: string, value: ControlValue) {
      if (id === 'machine' && typeof value === 'string') {
        loadPreset(value);
      } else if (id === 'speedIdx' && typeof value === 'number') {
        speedIdx = clampFinite(value, 0, SPEED_STEPS_PER_TICK.length - 1, 5);
        warping = false;
      } else if (id === 'cellWidth' && typeof value === 'number') {
        camera.cellWidth = clampFinite(value, 14, 56, 30);
      } else if (id === 'followHead' && typeof value === 'boolean') {
        camera.followHead = value;
        if (value) camera.centerCell = vm.head;
      } else if (id === 'sonify' && typeof value === 'boolean') {
        sonifyEnabled = value;
        if (value) {
          void host.audio.unlock();
        }
      }
    },

    onPreset(controlId: string, presetId: string) {
      if (controlId === 'quickPreset') {
        loadPreset(presetId);
      }
    },

    onAction(id: string) {
      if (id === 'warp') {
        startWarp(false);
      } else if (id === 'center') {
        camera.followHead = true;
        camera.centerCell = vm.head;
        host.setParam('followHead', true);
      } else if (id === 'toggleInspector') {
        if (panel) panel.setCollapsed(!panel.isCollapsed());
      } else if (id === 'hunterToggle') {
        toggleHunter();
      }
    },

    onReset() {
      warping = false;
      slowAccum = 0;
      resetTuringVm(vm, undefined, currentInitialTape);
      resetSpacetimeBuffer(spacetime, 16);
      appendSpacetimeRow(spacetime, vm);
      camera.centerCell = TAPE_ORIGIN;
      camera.writeFlash = 0;
      prevStatus = vm.status;
      syncTelemetry();
    },

    onPlusChange(active: boolean) {
      if (!active) {
        hunterRunning = false;
        hunterRate = 0;
      } else {
        // Auto-start a snappy race when user enters Plus Mode so they see live action immediately
        hunterRunning = true;
        hunterRateSamples = 0;
        hunterRateWindowStart = performance.now();
      }
      syncHunterTimer();
      renderCurrentFrame();
    },

    onPointerDown(p: PointerInput) {
      if (sonifyEnabled) {
        void host.audio.unlock();
      }
      hover.active = true;
      hover.x = p.x;
      hover.y = p.y;

      if (p.y >= lastLayout.tapeTop && p.y <= lastLayout.tapeTop + lastLayout.tapeHeight) {
        draggingTape = true;
        dragMoved = false;
        dragStartX = p.x;
        dragStartCenter = camera.centerCell;
      }
    },

    onPointerMove(p: PointerInput) {
      hover.active = p.inside;
      hover.x = p.x;
      hover.y = p.y;

      if (draggingTape && p.down) {
        const dx = p.x - dragStartX;
        if (Math.abs(dx) > 4) {
          dragMoved = true;
          camera.followHead = false;
          host.setParam('followHead', false);
        }
        camera.centerCell = clampFinite(
          dragStartCenter - dx / camera.cellWidth,
          1,
          TAPE_CAPACITY - 2,
          TAPE_ORIGIN
        );
      }
    },

    onPointerUp(p: PointerInput) {
      if (draggingTape && !dragMoved) {
        const cell = hitTestTapeCell(p.x, p.y, lastLayout, camera);
        if (cell !== null && toggleTapeCell(vm, cell)) {
          appendSpacetimeRow(spacetime, vm);
          camera.writeFlash = 0.8;
          playStepPulse(vm.state, vm.tape[cell] === 1, false);
          syncTelemetry();
        }
      }
      draggingTape = false;
      dragMoved = false;
    },

    onPointerLeave() {
      hover.active = false;
      draggingTape = false;
      dragMoved = false;
    },

    onWheel(w: WheelInput) {
      if (w.y >= lastLayout.tapeTop && w.y <= lastLayout.tapeTop + lastLayout.tapeHeight) {
        const step = w.deltaY < 0 ? 4 : -4;
        camera.cellWidth = clampFinite(camera.cellWidth + step, 14, 56, 30);
        host.setParam('cellWidth', camera.cellWidth);
      }
    },

    onKeyDown(k: KeyInput) {
      const lower = k.key.toLowerCase();
      if (lower === 'w') {
        k.preventDefault();
        startWarp(true);
      } else if (lower === 'c') {
        k.preventDefault();
        camera.followHead = true;
        camera.centerCell = vm.head;
        host.setParam('followHead', true);
      } else if (lower === 't') {
        k.preventDefault();
        if (panel) panel.setCollapsed(!panel.isCollapsed());
      } else if (k.key === ']') {
        k.preventDefault();
        speedIdx = Math.min(SPEED_STEPS_PER_TICK.length - 1, speedIdx + 1);
        host.setParam('speedIdx', speedIdx);
      } else if (k.key === '[') {
        k.preventDefault();
        speedIdx = Math.max(0, speedIdx - 1);
        host.setParam('speedIdx', speedIdx);
      }
    },

    dispose() {
      warping = false;
      hunterRunning = false;
      stopHunterTimer();
      pulseOsc = null;
      pulseEnv = null;
      voiceCtx = null;
      renderer.dispose();
      panel?.dispose();
    },
  };
}

const turingTapeVmPlugin: SandboxPlugin = {
  slug: 'turing-tape-vm',
  backend: 'canvas2d',
  hudTitle: {
    tr: 'TURİNG BANT VM // BB(5)',
    en: 'TURING TAPE VM // BB(5)',
  },
  tip: {
    tr: 'Banta tıkla: 0↔1 · Sürükle/tekerlek: kaydır/yakınlaştır · [W] Işınla · [T] TNF Tablosu · [C] Ortala',
    en: 'Click tape: 0↔1 · Drag/wheel: pan/zoom · [W] Warp · [T] TNF Matrix · [C] Center',
  },
  accentColor: '#ffe600',
  controls: TURING_CONTROLS,
  context2dOptions: { alpha: false },
  maxDpr: 2,
  maxDt: 0.05,
  showTransport: true,
  showAudioToggle: true,
  stageSlotMode: 'overlay',
  cursor: 'crosshair',
  create: createTuringInstance,
};

export default turingTapeVmPlugin;
