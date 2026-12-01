/**
 * Greenroom Esoteric Lab — Chris Pressey (1993) Befunge-93 2D Esoteric VM (`befunge-vm`).
 * - Authentic 80×25 toroidal 2D playfield (`Uint8Array`) with full Befunge-93 opcode set:
 *   directions (`> < ^ v ?`), trampoline (`#`), conditionals (`_ |`), string mode (`"`),
 *   arithmetic (`+ - * / %`), logic (`! \``), stack (`: \ $`), I/O (`. , & ~`),
 *   self-modifying reflection (`g p`), and halt (`@`).
 * - Zero-jank Canvas2D playfield renderer with glowing directional IP, execution heat-trail,
 *   and click-to-toggle breakpoints.
 * - Custom bottom `stageSlot` inspector & live grid editor (stack chips, stdout CRT console,
 *   editable Befunge-93 source textarea, Load & Clear Breakpoints buttons) with `AbortController` cleanup.
 * - Instruction-pitched Nyquist-clamped WebAudio blips via `host.audio` (`untrackNode` on `onended`).
 */

import { clampFinite, warnOnce } from '../engine/diagnostics.ts';
import type {
  CanvasSize,
  ControlSpec,
  ControlValue,
  KeyInput,
  PointerInput,
  SandboxHostApi,
  SandboxPlugin,
  SandboxPluginInstance,
} from '../engine/types.ts';

const GRID_W = 80;
const GRID_H = 25;
const GRID_SIZE = GRID_W * GRID_H;
const MAX_STACK = 4096;
const MAX_STDOUT = 4096;

interface BefungePreset {
  id: string;
  label: { tr: string; en: string };
  code: string;
}

const BEFUNGE_PRESETS: readonly BefungePreset[] = [
  {
    id: 'hello',
    label: { tr: 'Merhaba Dünya', en: 'Hello World' },
    code: [
      '>0"!dlroW ,olleH"v',
      'v                <',
      '>:#,_@',
    ].join('\n'),
  },
  {
    id: 'factorial',
    label: { tr: 'Faktöriyel (7!)', en: 'Factorial (7!)' },
    code: [
      '07> :1-:#v_ $ >\\:#v_ $.@',
      '  ^      <    ^ * <',
    ].join('\n'),
  },
  {
    id: 'fibonacci',
    label: { tr: 'Fibonacci Serisi', en: 'Fibonacci Series' },
    code: [
      '01>  :99*2*`!#v_@',
      '  ^\\g50+p50:.:<',
    ].join('\n'),
  },
  {
    id: 'primes',
    label: { tr: 'Asal Sayılar', en: 'Prime Sieve' },
    code: [
      '209p >219p 09g 77*`!#v_@',
      '     ^     v         <',
      '     ^     >19g :* 09g`#v_ 09g19g%!#v_ 19g1+19p v',
      '     ^     ^                                    <',
      '     ^                  >09g.       >09g1+09p v',
      '     ^                                        <',
    ].join('\n'),
  },
  {
    id: 'quine',
    label: { tr: 'Öz-Yazıcı Quine', en: 'Self-Printing Quine' },
    code: '01->1# +# :# 0# g# ,# :# 5# 8# *# 4# +# -# _@',
  },
  {
    id: 'random-walk',
    label: { tr: '2D Rastgele Yürüyüş', en: '2D Random Walk' },
    code: [
      '           v',
      '   >  ?  <  ',
      '   ^     v  ',
      ' >   ?  ?  <',
      '   ^  *  v  ',
      '   >  ?  <  ',
      '           ^',
    ].join('\n'),
  },
];

const PRESET_MAP = new Map<string, BefungePreset>(BEFUNGE_PRESETS.map((p) => [p.id, p]));

const BEFUNGE_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'telemetry',
    columns: 3,
    items: [
      { id: 'cycles', label: { tr: 'DÖNGÜ', en: 'CYCLES' }, value: '0', tone: 'cyan' },
      { id: 'ipPos', label: { tr: 'IP / YÖN', en: 'IP / DIR' }, value: '0,0 →', tone: 'yellow' },
      { id: 'stackTop', label: { tr: 'YIĞIN ÜST', en: 'STACK TOP' }, value: '∅', tone: 'pink' },
    ],
  },
  {
    kind: 'preset',
    id: 'program',
    label: { tr: 'BEFUNGE-93 PROGRAMLARI', en: 'BEFUNGE-93 PROGRAMS' },
    activeId: 'hello',
    columns: 2,
    options: BEFUNGE_PRESETS.map((p) => ({ id: p.id, label: p.label })),
  },
  {
    kind: 'slider',
    id: 'speed',
    label: { tr: 'SAAT HIZI (OP/SN)', en: 'CLOCK SPEED (OPS/S)' },
    min: 1,
    max: 600,
    step: 1,
    value: 32,
    unit: 'Hz',
  },
  {
    kind: 'toggle',
    id: 'sonify',
    label: { tr: 'KOMUT SESİ', en: 'OPCODE AUDIO' },
    value: true,
    onLabel: { tr: 'AÇIK', en: 'ON' },
    offLabel: { tr: 'SESSİZ', en: 'MUTE' },
  },
  {
    kind: 'button',
    id: 'stepBtn',
    label: { tr: '⏭ TEK ADIM', en: '⏭ SINGLE STEP' },
    variant: 'primary',
  },
  {
    kind: 'button',
    id: 'clearBp',
    label: { tr: '✕ KESME NOKTALARINI SİL', en: '✕ CLEAR BREAKPOINTS' },
    variant: 'default',
  },
];

// Pentatonic C4..E6 for opcode family sonification
const OPCODE_FREQS = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];

function opcodeCategoryColor(code: number): string {
  const ch = String.fromCharCode(code);
  if (ch === '>' || ch === '<' || ch === '^' || ch === 'v' || ch === '?' || ch === '#') return '#00f0ff';
  if (ch === '_' || ch === '|') return '#38bdf8';
  if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '%' || ch === '!' || ch === '`') return '#ffe600';
  if (ch >= '0' && ch <= '9') return '#fde047';
  if (ch === '"' || ch === ':' || ch === '\\' || ch === '$') return '#a3e635';
  if (ch === '.' || ch === ',' || ch === '&' || ch === '~') return '#ff2a85';
  if (ch === 'g' || ch === 'p') return '#c084fc';
  if (ch === '@') return '#ef4444';
  return '#a1a1aa';
}

function dirGlyph(dx: number, dy: number): string {
  if (dx === 1) return '→';
  if (dx === -1) return '←';
  if (dy === 1) return '↓';
  if (dy === -1) return '↑';
  return '•';
}

function createBefungeVmInstance(host: SandboxHostApi): SandboxPluginInstance {
  const grid = new Uint8Array(GRID_SIZE);
  const heat = new Float32Array(GRID_SIZE);
  const breakpoints = new Uint8Array(GRID_SIZE);
  const stack: number[] = [];

  let ipX = 0;
  let ipY = 0;
  let dx = 1;
  let dy = 0;
  let stringMode = false;
  let halted = false;
  let hitBreakpoint = false;
  let cycles = 0;
  let stdout = '';
  let lastOpcode = 32;

  let activePresetId = 'hello';
  let sourceCode = BEFUNGE_PRESETS[0].code;
  let opsPerSec = 32;
  let sonify = true;
  let stepAccum = 0;
  let audioCooldown = 0;
  let uiSyncAccum = 0;

  let viewW = 0;
  let viewH = 0;
  let cellW = 10;
  let cellH = 14;
  let offsetX = 0;
  let offsetY = 0;
  let activeCols = 40;
  let activeRows = 14;
  let colsToShow = 40;
  let rowsToShow = 14;

  // Custom stageSlot DOM inspector refs + AbortController for clean teardown
  const ac = new AbortController();
  let codeArea: HTMLTextAreaElement | null = null;
  let stackEl: HTMLDivElement | null = null;
  let stdoutEl: HTMLPreElement | null = null;
  let metaEl: HTMLDivElement | null = null;

  function popStack(): number {
    return stack.length > 0 ? (stack.pop() as number) : 0;
  }

  function pushStack(val: number): void {
    const safe = Number.isFinite(val) ? Math.trunc(val) : 0;
    if (stack.length >= MAX_STACK) {
      stack.shift();
    }
    stack.push(safe);
  }

  function appendStdout(text: string): void {
    if (stdout.length >= MAX_STDOUT) {
      stdout = stdout.slice(stdout.length - MAX_STDOUT + text.length) + text;
    } else {
      stdout += text;
    }
  }

  function playOpcodeBlip(code: number): void {
    if (!sonify || audioCooldown > 0 || host.audio.isMuted || host.audio.isDisposed) return;
    const ctx = host.audio.ctx;
    const master = host.audio.masterGain;
    if (!ctx || !master || ctx.state !== 'running') return;
    if (code === 32) return;

    audioCooldown = 0.055;
    const freqIdx = code % OPCODE_FREQS.length;
    const baseHz = OPCODE_FREQS[freqIdx] * (stringMode ? 1.25 : 1.0);
    const freq = host.audio.clampFreq(baseHz, 80);
    const osc = host.audio.createOscillator(code === 64 ? 'sawtooth' : 'triangle', freq);
    if (!osc) return;

    const gain = host.audio.trackNode(ctx.createGain());
    const now = ctx.currentTime;
    const dur = code === 64 ? 0.22 : 0.045;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(code === 64 ? 0.14 : 0.075, now + 0.005);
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
        warnOnce('befunge-vm:audio-disconnect', 'Error disconnecting Befunge blip nodes', err);
      }
    };

    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  function loadCode(raw: string): void {
    const sanitized = typeof raw === 'string' ? raw.slice(0, 8192) : '';
    sourceCode = sanitized;
    grid.fill(32);
    heat.fill(0);
    stack.length = 0;
    ipX = 0;
    ipY = 0;
    dx = 1;
    dy = 0;
    stringMode = false;
    halted = false;
    hitBreakpoint = false;
    cycles = 0;
    stdout = '';
    stepAccum = 0;

    const lines = sanitized.replace(/\r\n/g, '\n').split('\n');
    let maxCol = 24;
    let maxRow = 10;
    const lineCount = Math.min(GRID_H, lines.length);
    for (let y = 0; y < lineCount; y++) {
      const line = lines[y];
      const len = Math.min(GRID_W, line.length);
      if (len + 4 > maxCol) maxCol = Math.min(GRID_W, len + 4);
      if (y + 3 > maxRow) maxRow = Math.min(GRID_H, y + 3);
      for (let x = 0; x < len; x++) {
        const cc = line.charCodeAt(x);
        grid[y * GRID_W + x] = cc >= 32 && cc <= 126 ? cc : 32;
      }
    }

    activeCols = Math.max(28, Math.min(GRID_W, maxCol));
    activeRows = Math.max(10, Math.min(GRID_H, maxRow));
    lastOpcode = grid[0];

    if (codeArea && codeArea.value !== sourceCode) {
      codeArea.value = sourceCode;
    }
    syncStatus();
    syncReadouts();
    syncStageInspector();
  }

  function advanceIp(): void {
    ipX = (ipX + dx + GRID_W) % GRID_W;
    ipY = (ipY + dy + GRID_H) % GRID_H;
  }

  function executeSingleInstruction(): boolean {
    if (halted) return false;
    const idx = ipY * GRID_W + ipX;
    const op = grid[idx];
    lastOpcode = op;
    heat[idx] = 1.0;
    cycles++;

    if (stringMode) {
      if (op === 34) {
        stringMode = false;
        syncStatus();
      } else {
        pushStack(op);
      }
      playOpcodeBlip(op);
      advanceIp();
      return checkPostStep();
    }

    switch (op) {
      case 32: // space
        break;
      case 34: // "
        stringMode = true;
        syncStatus();
        break;
      case 62: // >
        dx = 1;
        dy = 0;
        break;
      case 60: // <
        dx = -1;
        dy = 0;
        break;
      case 94: // ^
        dx = 0;
        dy = -1;
        break;
      case 118: // v
        dx = 0;
        dy = 1;
        break;
      case 63: { // ?
        const r = Math.floor(Math.random() * 4);
        dx = r === 0 ? 1 : r === 1 ? -1 : 0;
        dy = r === 2 ? 1 : r === 3 ? -1 : 0;
        break;
      }
      case 95: { // _
        const v = popStack();
        dx = v === 0 ? 1 : -1;
        dy = 0;
        break;
      }
      case 124: { // |
        const v = popStack();
        dx = 0;
        dy = v === 0 ? 1 : -1;
        break;
      }
      case 43: { // +
        const a = popStack();
        const b = popStack();
        pushStack(b + a);
        break;
      }
      case 45: { // -
        const a = popStack();
        const b = popStack();
        pushStack(b - a);
        break;
      }
      case 42: { // *
        const a = popStack();
        const b = popStack();
        pushStack(b * a);
        break;
      }
      case 47: { // /
        const a = popStack();
        const b = popStack();
        pushStack(a === 0 ? 0 : Math.trunc(b / a));
        break;
      }
      case 37: { // %
        const a = popStack();
        const b = popStack();
        pushStack(a === 0 ? 0 : b % a);
        break;
      }
      case 33: { // !
        const a = popStack();
        pushStack(a === 0 ? 1 : 0);
        break;
      }
      case 96: { // `
        const a = popStack();
        const b = popStack();
        pushStack(b > a ? 1 : 0);
        break;
      }
      case 58: { // :
        const a = popStack();
        pushStack(a);
        pushStack(a);
        break;
      }
      case 92: { // \
        const a = popStack();
        const b = popStack();
        pushStack(a);
        pushStack(b);
        break;
      }
      case 36: // $
        popStack();
        break;
      case 46: { // .
        const a = popStack();
        appendStdout(`${a} `);
        break;
      }
      case 44: { // ,
        const a = popStack();
        appendStdout(String.fromCharCode(((a % 128) + 128) % 128));
        break;
      }
      case 35: // # trampoline
        advanceIp();
        break;
      case 103: { // g
        const y = popStack();
        const x = popStack();
        if (x >= 0 && x < GRID_W && y >= 0 && y < GRID_H) {
          pushStack(grid[y * GRID_W + x]);
        } else {
          pushStack(0);
        }
        break;
      }
      case 112: { // p
        const y = popStack();
        const x = popStack();
        const v = popStack();
        if (x >= 0 && x < GRID_W && y >= 0 && y < GRID_H) {
          grid[y * GRID_W + x] = ((v % 256) + 256) % 256;
          if (x + 2 > activeCols) activeCols = Math.min(GRID_W, x + 2);
          if (y + 2 > activeRows) activeRows = Math.min(GRID_H, y + 2);
        }
        break;
      }
      case 38: // & (non-blocking stdin integer fallback)
        pushStack(0);
        break;
      case 126: // ~ (non-blocking stdin char fallback)
        pushStack(-1);
        break;
      case 64: // @ halt
        halted = true;
        playOpcodeBlip(op);
        syncStatus();
        syncReadouts();
        syncStageInspector();
        return false;
      default:
        if (op >= 48 && op <= 57) {
          pushStack(op - 48);
        }
        break;
    }

    playOpcodeBlip(op);
    advanceIp();
    return checkPostStep();
  }

  function checkPostStep(): boolean {
    if (breakpoints[ipY * GRID_W + ipX] === 1) {
      hitBreakpoint = true;
      host.setPaused(true);
      syncStatus();
      syncReadouts();
      syncStageInspector();
      return false;
    }
    if (hitBreakpoint) {
      hitBreakpoint = false;
      syncStatus();
    }
    return true;
  }

  function stepSingleInstruction(): void {
    void host.audio.unlock();
    if (hitBreakpoint) {
      hitBreakpoint = false;
      syncStatus();
    }
    executeSingleInstruction();
    syncStatus();
    syncReadouts();
    syncStageInspector();
  }

  function syncStatus(): void {
    const tr = host.locale === 'tr';
    if (halted) {
      host.setStatus(tr ? 'DURDURULDU (@)' : 'HALTED (@)', 'lime');
    } else if (hitBreakpoint) {
      host.setStatus(tr ? 'KESME NOKTASI' : 'BREAKPOINT', 'pink');
    } else if (stringMode) {
      host.setStatus(tr ? 'METİN MODU (")' : 'STRING MODE (")', 'yellow');
    } else {
      host.setStatus(tr ? 'ÇALIŞIYOR' : 'RUNNING', 'cyan');
    }
  }

  function syncReadouts(): void {
    host.setReadout('cycles', String(cycles), 'cyan');
    host.setReadout('ipPos', `${ipX},${ipY} ${dirGlyph(dx, dy)}`, 'yellow');
    if (stack.length === 0) {
      host.setReadout('stackTop', '∅', 'pink');
    } else {
      const top = stack[stack.length - 1];
      const printable = top >= 32 && top <= 126 ? ` '${String.fromCharCode(top)}'` : '';
      host.setReadout('stackTop', `${top}${printable}`, 'pink');
    }
  }

  function syncStageInspector(): void {
    if (metaEl) {
      const tr = host.locale === 'tr';
      const opCh = lastOpcode >= 32 && lastOpcode <= 126 ? String.fromCharCode(lastOpcode) : '.';
      metaEl.textContent =
        `IP:(${ipX},${ipY}) ${dirGlyph(dx, dy)} · OP:'${opCh}' (${lastOpcode}) · ` +
        `${tr ? 'YIĞIN' : 'STACK'}:${stack.length} · ` +
        `${tr ? 'DÖNGÜ' : 'CYCLES'}:${cycles}` +
        (stringMode ? ' · [STR]' : '') +
        (halted ? ' · [HALT]' : '');
    }

    if (stackEl) {
      stackEl.innerHTML = '';
      if (stack.length === 0) {
        const empty = document.createElement('span');
        empty.textContent = host.locale === 'tr' ? '(yığın boş)' : '(stack empty)';
        empty.style.cssText = 'color:#71717a;font-style:italic;';
        stackEl.appendChild(empty);
      } else {
        const start = Math.max(0, stack.length - 16);
        for (let i = stack.length - 1; i >= start; i--) {
          const val = stack[i];
          const chip = document.createElement('span');
          const ch = val >= 32 && val <= 126 ? ` ${String.fromCharCode(val)}` : '';
          chip.textContent = `${val}${ch}`;
          chip.style.cssText =
            i === stack.length - 1
              ? 'padding:1px 6px;background:#00f0ff;color:#000;font-weight:800;border:1px solid #000;'
              : 'padding:1px 6px;background:#18181b;color:#e4e4e7;border:1px solid #3f3f46;';
          stackEl.appendChild(chip);
        }
      }
    }

    if (stdoutEl) {
      stdoutEl.textContent = stdout.length > 0 ? stdout : host.locale === 'tr' ? '// çıktı bekleniyor...' : '// awaiting stdout...';
    }
  }

  function buildStageSlot(): void {
    if (typeof document === 'undefined' || !host.stageSlot) return;
    const tr = host.locale === 'tr';
    const signal = ac.signal;
    host.stageSlot.innerHTML = '';

    const wrap = document.createElement('div');
    wrap.style.cssText =
      'display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;width:100%;font-family:"JetBrains Mono",ui-monospace,monospace;';

    // Left: live editable Befunge-93 playfield source
    const editorCol = document.createElement('div');
    editorCol.style.cssText = 'display:flex;flex-direction:column;gap:6px;';

    const editorHead = document.createElement('div');
    editorHead.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:6px;';

    const editorLbl = document.createElement('span');
    editorLbl.textContent = tr ? '2D BEFUNGE-93 KAYNAK IZGARASI (80×25)' : '2D BEFUNGE-93 SOURCE GRID (80×25)';
    editorLbl.style.cssText = 'font-size:10px;font-weight:800;color:#00f0ff;letter-spacing:0.06em;';

    const loadBtn = document.createElement('button');
    loadBtn.type = 'button';
    loadBtn.textContent = tr ? '⚡ DERLE & YÜKLE' : '⚡ LOAD GRID';
    loadBtn.style.cssText =
      'padding:2px 8px;background:#00f0ff;color:#000;border:2px solid #000;font-weight:900;font-size:10px;cursor:pointer;';
    loadBtn.addEventListener(
      'click',
      () => {
        void host.audio.unlock();
        if (codeArea) {
          loadCode(codeArea.value);
          host.setPaused(false);
        }
      },
      { signal }
    );

    editorHead.append(editorLbl, loadBtn);

    codeArea = document.createElement('textarea');
    codeArea.rows = 5;
    codeArea.spellcheck = false;
    codeArea.value = sourceCode;
    codeArea.setAttribute('aria-label', tr ? 'Befunge-93 kaynak kodu' : 'Befunge-93 source code');
    codeArea.style.cssText =
      'width:100%;background:#05070b;color:#e4e4e7;border:2px solid #27272a;padding:6px 8px;font-family:inherit;font-size:11px;line-height:1.35;resize:vertical;white-space:pre;overflow-x:auto;outline:none;';

    editorCol.append(editorHead, codeArea);

    // Right: Stack + Stdout + IP telemetry
    const stateCol = document.createElement('div');
    stateCol.style.cssText = 'display:flex;flex-direction:column;gap:6px;';

    metaEl = document.createElement('div');
    metaEl.style.cssText =
      'font-size:10px;font-weight:700;color:#ffe600;background:#111319;border:1px solid #27272a;padding:4px 8px;';

    const stackLbl = document.createElement('div');
    stackLbl.textContent = tr ? 'YIĞIN (ÜST → ALT)' : 'STACK (TOP → BOTTOM)';
    stackLbl.style.cssText = 'font-size:10px;font-weight:800;color:#a1a1aa;letter-spacing:0.05em;';

    stackEl = document.createElement('div');
    stackEl.style.cssText =
      'display:flex;flex-wrap:wrap;gap:4px;min-height:24px;padding:4px 6px;background:#05070b;border:1px solid #27272a;font-size:10px;';

    const outLbl = document.createElement('div');
    outLbl.textContent = 'STDOUT';
    outLbl.style.cssText = 'font-size:10px;font-weight:800;color:#a3e635;letter-spacing:0.05em;';

    stdoutEl = document.createElement('pre');
    stdoutEl.style.cssText =
      'margin:0;min-height:42px;max-height:76px;overflow-y:auto;padding:5px 8px;background:#030806;color:#a3e635;border:1px solid #14532d;font-size:11px;white-space:pre-wrap;word-break:break-all;';

    stateCol.append(metaEl, stackLbl, stackEl, outLbl, stdoutEl);
    wrap.append(editorCol, stateCol);
    host.stageSlot.appendChild(wrap);
  }

  function computeLayout(): void {
    const padX = 16;
    const padY = 16;
    const availW = Math.max(100, viewW - padX * 2);
    const availH = Math.max(80, viewH - padY * 2);
    colsToShow = Math.min(GRID_W, Math.max(activeCols, ipX + 2, 30));
    rowsToShow = Math.min(GRID_H, Math.max(activeRows, ipY + 2, 12));
    const cw = Math.floor(availW / colsToShow);
    const ch = Math.floor(availH / rowsToShow);
    cellW = Math.max(10, Math.min(34, Math.min(cw, Math.floor(ch * 0.78))));
    cellH = Math.max(12, Math.min(42, Math.floor(cellW * 1.28)));
    const totalW = colsToShow * cellW;
    const totalH = rowsToShow * cellH;
    offsetX = Math.max(padX, Math.floor((viewW - totalW) * 0.5));
    offsetY = Math.max(padY, Math.floor((viewH - totalH) * 0.5));
  }

  function renderPlayfield(ctx: CanvasRenderingContext2D): void {
    if (viewW <= 0 || viewH <= 0) return;
    computeLayout();

    ctx.fillStyle = '#07090f';
    ctx.fillRect(0, 0, viewW, viewH);

    const visCols = colsToShow;
    const visRows = rowsToShow;

    // Subtle toroidal grid backdrop
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let c = 0; c <= visCols; c++) {
      const x = offsetX + c * cellW + 0.5;
      ctx.beginPath();
      ctx.moveTo(x, offsetY);
      ctx.lineTo(x, offsetY + visRows * cellH);
      ctx.stroke();
    }
    for (let r = 0; r <= visRows; r++) {
      const y = offsetY + r * cellH + 0.5;
      ctx.beginPath();
      ctx.moveTo(offsetX, y);
      ctx.lineTo(offsetX + visCols * cellW, y);
      ctx.stroke();
    }

    const fontPx = Math.max(9, Math.min(cellH * 0.72, cellW * 0.92));
    ctx.font = `700 ${fontPx.toFixed(1)}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let y = 0; y < visRows; y++) {
      for (let x = 0; x < visCols; x++) {
        const idx = y * GRID_W + x;
        const px = offsetX + x * cellW;
        const py = offsetY + y * cellH;

        const hVal = heat[idx];
        if (hVal > 0.02) {
          ctx.fillStyle = `rgba(0, 240, 255, ${(hVal * 0.3).toFixed(3)})`;
          ctx.fillRect(px + 1, py + 1, cellW - 2, cellH - 2);
        }

        if (breakpoints[idx] === 1) {
          ctx.strokeStyle = '#ff2a85';
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 2, py + 2, cellW - 4, cellH - 4);
        }

        const code = grid[idx];
        if (code !== 32) {
          ctx.fillStyle = opcodeCategoryColor(code);
          ctx.fillText(String.fromCharCode(code), px + cellW * 0.5, py + cellH * 0.52);
        }
      }
    }

    // Glowing directional Instruction Pointer
    if (ipX < visCols && ipY < visRows) {
      const ix = offsetX + ipX * cellW;
      const iy = offsetY + ipY * cellH;
      ctx.save();
      ctx.fillStyle = halted
        ? 'rgba(239, 68, 68, 0.35)'
        : stringMode
          ? 'rgba(163, 230, 53, 0.32)'
          : 'rgba(0, 240, 255, 0.28)';
      ctx.fillRect(ix, iy, cellW, cellH);
      ctx.strokeStyle = halted ? '#ef4444' : stringMode ? '#a3e635' : '#00f0ff';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(ix + 1, iy + 1, cellW - 2, cellH - 2);

      // Direction caret on edge of IP box
      ctx.fillStyle = '#ffe600';
      const cx = ix + cellW * 0.5 + dx * (cellW * 0.42);
      const cy = iy + cellH * 0.5 + dy * (cellH * 0.42);
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(2.5, cellW * 0.14), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  buildStageSlot();
  loadCode(sourceCode);

  return {
    resize(size: CanvasSize) {
      viewW = size.width;
      viewH = size.height;
    },

    update(dt: number) {
      const safeDt = clampFinite(dt, 0, 0.1, 1 / 60);
      audioCooldown = Math.max(0, audioCooldown - safeDt);

      // Decay heat trail
      const decay = Math.exp(-safeDt * 4.5);
      for (let i = 0; i < GRID_SIZE; i++) {
        if (heat[i] > 0.005) heat[i] *= decay;
        else heat[i] = 0;
      }

      if (!halted) {
        stepAccum += safeDt * opsPerSec;
        const stepsThisFrame = Math.min(120, Math.floor(stepAccum));
        if (stepsThisFrame > 0) {
          stepAccum -= stepsThisFrame;
          for (let s = 0; s < stepsThisFrame; s++) {
            if (!executeSingleInstruction()) break;
          }
        }
      }

      uiSyncAccum += safeDt;
      if (uiSyncAccum >= 0.08) {
        uiSyncAccum = 0;
        syncReadouts();
        syncStageInspector();
      }
    },

    render() {
      const ctx = host.ctx2d;
      if (!ctx) return;
      renderPlayfield(ctx);
    },

    onControl(id: string, value: ControlValue) {
      if (id === 'speed') {
        opsPerSec = clampFinite(value, 1, 600, opsPerSec);
      } else if (id === 'sonify') {
        sonify = Boolean(value);
        if (sonify) void host.audio.unlock();
      }
    },

    onPreset(controlId: string, presetId: string) {
      if (controlId === 'program') {
        const preset = PRESET_MAP.get(presetId);
        if (!preset) return;
        void host.audio.unlock();
        activePresetId = preset.id;
        host.setActivePreset('program', activePresetId);
        breakpoints.fill(0);
        loadCode(preset.code);
        host.setPaused(false);
      }
    },

    onAction(id: string) {
      if (id === 'stepBtn') {
        stepSingleInstruction();
      } else if (id === 'clearBp') {
        breakpoints.fill(0);
        hitBreakpoint = false;
        syncStatus();
      }
    },

    onReset() {
      breakpoints.fill(0);
      loadCode(sourceCode);
      host.setPaused(false);
    },

    onPointerDown(pointer: PointerInput) {
      void host.audio.unlock();
      if (viewW <= 0 || viewH <= 0) return;
      computeLayout();
      const gx = Math.floor((pointer.x - offsetX) / Math.max(1, cellW));
      const gy = Math.floor((pointer.y - offsetY) / Math.max(1, cellH));
      if (gx >= 0 && gx < colsToShow && gy >= 0 && gy < rowsToShow) {
        const idx = gy * GRID_W + gx;
        breakpoints[idx] = breakpoints[idx] === 1 ? 0 : 1;
      }
    },

    onKeyDown(key: KeyInput) {
      if (key.key === 'n' || key.key === 'N') {
        stepSingleInstruction();
      }
    },

    dispose() {
      ac.abort();
      if (host.stageSlot) {
        host.stageSlot.innerHTML = '';
      }
      codeArea = null;
      stackEl = null;
      stdoutEl = null;
      metaEl = null;
    },
  };
}

const befungeVmPlugin: SandboxPlugin = {
  slug: 'befunge-vm',
  backend: 'canvas2d',
  hudTitle: { tr: 'BEFUNGE-93 2D SANAL MAKİNE', en: 'BEFUNGE-93 2D VM' },
  tip: {
    tr: 'Hücreye tıkla: kesme noktası · [N]: tek adım · Alt panelden canlı 2D kod düzenle',
    en: 'Click cell: toggle breakpoint · [N]: single step · Edit live 2D grid below',
  },
  accentColor: '#00f0ff',
  controls: BEFUNGE_CONTROLS,
  context2dOptions: { alpha: false },
  maxDpr: 2,
  showTransport: true,
  showAudioToggle: true,
  stageSlotMode: 'bottom',
  cursor: 'pointer',
  create: createBefungeVmInstance,
};

export default befungeVmPlugin;
