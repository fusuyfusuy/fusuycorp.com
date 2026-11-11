/**
 * Befunge-93 / Funge-98 2D Self-Modifying Grid Virtual Machine Pure Functional Core.
 * - 80x25 Toroidal byte grid playfield (Uint8Array)
 * - Fixed-capacity data stack (Int32Array) + Concurrent Funge-98 multi-IP threads ('t' split)
 * - Self-modifying code execution ('p' and 'g' opcodes) with read/write/exec Float32Array heatmaps
 * - Deterministic stepper for unit testing
 */

export interface BefungeThread {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  stringMode: boolean;
  stack: Int32Array;
  stackTop: number;
}

export interface BefungeVmState {
  grid: Uint8Array; // 80 * 25 = 2000 cells
  cols: number; // 80
  rows: number; // 25
  stack: Int32Array; // Primary thread LIFO data stack
  stackTop: number; // Primary thread stack pointer
  x: number; // Primary IP column [0..79]
  y: number; // Primary IP row [0..24]
  dx: number; // Primary delta X [-1, 0, 1]
  dy: number; // Primary delta Y [-1, 0, 1]
  stringMode: boolean;
  halted: boolean;
  stdout: string;
  inputQueue: string;
  // Plus Mode: Concurrent Funge-98 Threads & Self-Modifying Memory Heatmaps
  concurrentMode: boolean;
  threads: BefungeThread[];
  nextThreadId: number;
  maxThreads: number;
  execHeat: Float32Array;
  readHeat: Float32Array;
  writeHeat: Float32Array;
  stepCount: number;
  putCount: number;
  getCount: number;
  lastOpcode: number;
  lastFreq: number;
}

export const BEFUNGE_COLS = 80;
export const BEFUNGE_ROWS = 25;
export const STACK_CAPACITY = 2048;
export const MAX_CONCURRENT_THREADS = 16;

export const BEFUNGE_PROGRAMS: Record<string, string[]> = {
  primes: [
    '2>:3g" "-!v\\g" "*::*v',
    ' /p3" ":-1  <        >',
    '>  #v:#_>#:\\1+:99+*4+g*1+v',
    ':  p                 v   <',
    '>  ^           <     <    ',
    '                     >   ^',
    '2 3 5 7 11 13 17 19 23 29 ',
    '31 37 41 43 47 53 59 61 67',
    '71 73 79 83 89 97 101 103 ',
  ],
  quine: [
    ':0g,:93+`#@_1+',
    '>00g:1+00p:80`#@_00g,1+v',
    '^                      <',
  ],
  dna: [
    '>?v?v?v?v?v?v?v?v?v?v?v',
    '>/\\/\\/\\/\\/\\/\\/\\/\\/\\/\\/v',
    '^                      <',
  ],
  factorial: [
    '&>:1-:v v *_$.@',
    ' ^    _$>\\:^    ',
    '6               ',
  ],
  selfmod: [
    '0>:99+`#@_:"*"\\4p:4g,1+v',
    ' ^                     <',
    '                        ',
    '                        ',
    '........................',
  ],
  forkbomb: [
    '>1+::.t9`#@_v',
    '^           <',
    ' >2+:.9`#@_v ',
    ' ^         < ',
  ],
};

/**
 * Creates and initializes a Befunge-93 / Funge-98 VM with the given source code program.
 */
export function createBefungeVm(
  source: string,
  inputQueue = '',
  concurrentMode = true,
): BefungeVmState {
  const grid = new Uint8Array(BEFUNGE_COLS * BEFUNGE_ROWS);
  grid.fill(32); // Space ASCII = 32

  const lines = source.split(/\r?\n/);
  for (let y = 0; y < Math.min(lines.length, BEFUNGE_ROWS); y++) {
    const line = lines[y];
    for (let x = 0; x < Math.min(line.length, BEFUNGE_COLS); x++) {
      grid[y * BEFUNGE_COLS + x] = line.charCodeAt(x) & 0xff;
    }
  }

  const primaryStack = new Int32Array(STACK_CAPACITY);
  const primaryThread: BefungeThread = {
    id: 1,
    x: 0,
    y: 0,
    dx: 1,
    dy: 0,
    stringMode: false,
    stack: primaryStack,
    stackTop: 0,
  };

  return {
    grid,
    cols: BEFUNGE_COLS,
    rows: BEFUNGE_ROWS,
    stack: primaryStack,
    stackTop: 0,
    x: 0,
    y: 0,
    dx: 1,
    dy: 0,
    stringMode: false,
    halted: false,
    stdout: '',
    inputQueue,
    concurrentMode,
    threads: [primaryThread],
    nextThreadId: 2,
    maxThreads: MAX_CONCURRENT_THREADS,
    execHeat: new Float32Array(BEFUNGE_COLS * BEFUNGE_ROWS),
    readHeat: new Float32Array(BEFUNGE_COLS * BEFUNGE_ROWS),
    writeHeat: new Float32Array(BEFUNGE_COLS * BEFUNGE_ROWS),
    stepCount: 0,
    putCount: 0,
    getCount: 0,
    lastOpcode: 32,
    lastFreq: 0,
  };
}

function wrapCoord(v: number, bound: number): number {
  const iv = Number.isFinite(v) ? Math.trunc(v) : 0;
  return ((iv % bound) + bound) % bound;
}

function syncFromPrimaryToThread(vm: BefungeVmState, t: BefungeThread): void {
  const cols = Number.isFinite(vm.cols) ? Math.floor(vm.cols) : 0;
  const rows = Number.isFinite(vm.rows) ? Math.floor(vm.rows) : 0;
  t.x = cols > 0 ? wrapCoord(vm.x, cols) : 0;
  t.y = rows > 0 ? wrapCoord(vm.y, rows) : 0;
  t.dx = Number.isFinite(vm.dx) ? Math.trunc(vm.dx) : 1;
  t.dy = Number.isFinite(vm.dy) ? Math.trunc(vm.dy) : 0;
  t.stringMode = Boolean(vm.stringMode);
  t.stack = vm.stack;
  const cap = Math.min(STACK_CAPACITY, t.stack.length);
  const rawTop = Number.isFinite(vm.stackTop) ? Math.trunc(vm.stackTop) : 0;
  t.stackTop = Math.max(0, Math.min(cap, rawTop));
}

function syncFromThreadToPrimary(vm: BefungeVmState, t: BefungeThread): void {
  vm.x = t.x;
  vm.y = t.y;
  vm.dx = t.dx;
  vm.dy = t.dy;
  vm.stringMode = t.stringMode;
  vm.stack = t.stack;
  vm.stackTop = t.stackTop;
}

function pushThreadStack(t: BefungeThread, val: number): void {
  const cap = Math.min(STACK_CAPACITY, t.stack.length);
  if (t.stackTop > cap) t.stackTop = cap;
  if (t.stackTop < 0) t.stackTop = 0;
  if (t.stackTop < cap) {
    t.stack[t.stackTop++] = val | 0;
  }
}

function popThreadStack(t: BefungeThread): number {
  const cap = Math.min(STACK_CAPACITY, t.stack.length);
  if (t.stackTop > cap) t.stackTop = cap;
  if (t.stackTop > 0) {
    return t.stack[--t.stackTop] | 0;
  }
  t.stackTop = 0;
  return 0;
}

function appendStdout(vm: BefungeVmState, s: string): void {
  vm.stdout += s;
  if (vm.stdout.length > 2000) {
    vm.stdout = vm.stdout.slice(-2000);
  }
}

/**
 * Decays the execution, read, and write heatmaps by one frame tick.
 */
export function decayBefungeHeatmaps(vm: BefungeVmState, factor = 0.92): void {
  if (!Number.isFinite(vm.cols) || !Number.isFinite(vm.rows)) return;
  const cols = Math.floor(vm.cols);
  const rows = Math.floor(vm.rows);
  if (cols <= 0 || rows <= 0) return;
  const safeFactor = Number.isFinite(factor) ? Math.max(0, Math.min(1, factor)) : 0.92;
  const len = Math.min(
    cols * rows,
    vm.execHeat.length,
    vm.readHeat.length,
    vm.writeHeat.length,
  );
  for (let i = 0; i < len; i++) {
    if (vm.execHeat[i] > 0.01) vm.execHeat[i] *= safeFactor;
    else vm.execHeat[i] = 0;
    if (vm.readHeat[i] > 0.01) vm.readHeat[i] *= safeFactor;
    else vm.readHeat[i] = 0;
    if (vm.writeHeat[i] > 0.01) vm.writeHeat[i] *= safeFactor;
    else vm.writeHeat[i] = 0;
  }
}

/**
 * Executes a single instruction cycle across active VM thread(s).
 * Returns 'running', 'halted', or 'waiting_input'.
 */
export function stepBefungeVm(
  vm: BefungeVmState,
  rngByte?: number,
): 'running' | 'halted' | 'waiting_input' {
  if (vm.halted) return 'halted';

  if (!Number.isFinite(vm.cols) || !Number.isFinite(vm.rows)) {
    vm.halted = true;
    return 'halted';
  }
  const cols = Math.floor(vm.cols);
  const rows = Math.floor(vm.rows);
  if (
    cols <= 0 ||
    rows <= 0 ||
    vm.grid.length < cols * rows ||
    vm.threads.length === 0
  ) {
    vm.halted = true;
    return 'halted';
  }

  // Keep primary thread synchronized if external code mutated vm.x/vm.y/vm.stackTop
  syncFromPrimaryToThread(vm, vm.threads[0]);

  const rawMax = Number.isFinite(vm.maxThreads) ? Math.trunc(vm.maxThreads) : MAX_CONCURRENT_THREADS;
  const maxThreads = Math.max(1, Math.min(MAX_CONCURRENT_THREADS, rawMax));
  let spawnedThreads: BefungeThread[] | null = null;
  let survivingThreads: BefungeThread[] | null = null;
  let waitingInput = false;

  const threadLimit = vm.concurrentMode ? vm.threads.length : 1;

  for (let ti = 0; ti < threadLimit; ti++) {
    const t = vm.threads[ti];
    t.x = wrapCoord(t.x, cols);
    t.y = wrapCoord(t.y, rows);
    const tCap = Math.min(STACK_CAPACITY, t.stack.length);
    const rawTTop = Number.isFinite(t.stackTop) ? Math.trunc(t.stackTop) : 0;
    t.stackTop = Math.max(0, Math.min(tCap, rawTTop));

    const cellIdx = t.y * cols + t.x;
    const opcode = vm.grid[cellIdx];
    const char = String.fromCharCode(opcode);

    if (cellIdx < vm.execHeat.length) vm.execHeat[cellIdx] = 1.0;
    vm.lastOpcode = opcode;
    vm.lastFreq = 0;
    let threadHalted = false;

    if (t.stringMode) {
      if (char === '"') {
        t.stringMode = false;
      } else {
        pushThreadStack(t, opcode);
      }
    } else {
      if (opcode >= 48 && opcode <= 57) {
        const digit = opcode - 48;
        pushThreadStack(t, digit);
        vm.lastFreq = 300 + digit * 40;
      } else {
        switch (char) {
          case '>':
            t.dx = 1;
            t.dy = 0;
            break;
          case '<':
            t.dx = -1;
            t.dy = 0;
            break;
          case '^':
            t.dx = 0;
            t.dy = -1;
            break;
          case 'v':
            t.dx = 0;
            t.dy = 1;
            break;
          case '?': {
            const r =
              rngByte !== undefined && Number.isFinite(rngByte)
                ? (rngByte | 0) & 3
                : Math.floor(Math.random() * 4);
            if (r === 0) {
              t.dx = 1;
              t.dy = 0;
            } else if (r === 1) {
              t.dx = -1;
              t.dy = 0;
            } else if (r === 2) {
              t.dx = 0;
              t.dy = 1;
            } else {
              t.dx = 0;
              t.dy = -1;
            }
            break;
          }
          case '_': {
            const v = popThreadStack(t);
            t.dx = v === 0 ? 1 : -1;
            t.dy = 0;
            vm.lastFreq = 440;
            break;
          }
          case '|': {
            const v = popThreadStack(t);
            t.dx = 0;
            t.dy = v === 0 ? 1 : -1;
            vm.lastFreq = 440;
            break;
          }
          case '"':
            t.stringMode = true;
            break;
          case '+': {
            const a = popThreadStack(t);
            const b = popThreadStack(t);
            pushThreadStack(t, b + a);
            vm.lastFreq = 520;
            break;
          }
          case '-': {
            const a = popThreadStack(t);
            const b = popThreadStack(t);
            pushThreadStack(t, b - a);
            vm.lastFreq = 480;
            break;
          }
          case '*': {
            const a = popThreadStack(t);
            const b = popThreadStack(t);
            pushThreadStack(t, Math.imul(b, a));
            vm.lastFreq = 600;
            break;
          }
          case '/': {
            const a = popThreadStack(t);
            const b = popThreadStack(t);
            pushThreadStack(t, a !== 0 ? Math.trunc(b / a) : 0);
            vm.lastFreq = 400;
            break;
          }
          case '%': {
            const a = popThreadStack(t);
            const b = popThreadStack(t);
            pushThreadStack(t, a !== 0 ? b % a : 0);
            break;
          }
          case '!': {
            const v = popThreadStack(t);
            pushThreadStack(t, v === 0 ? 1 : 0);
            break;
          }
          case '`': {
            const a = popThreadStack(t);
            const b = popThreadStack(t);
            pushThreadStack(t, b > a ? 1 : 0);
            break;
          }
          case ':': {
            const top =
              t.stackTop > 0 && t.stackTop <= t.stack.length
                ? t.stack[t.stackTop - 1] | 0
                : 0;
            pushThreadStack(t, top);
            break;
          }
          case '\\': {
            const a = popThreadStack(t);
            const b = popThreadStack(t);
            pushThreadStack(t, a);
            pushThreadStack(t, b);
            break;
          }
          case '$':
            popThreadStack(t);
            break;
          case '.': {
            const v = popThreadStack(t);
            appendStdout(vm, `${v} `);
            vm.lastFreq = 880;
            break;
          }
          case ',': {
            const v = popThreadStack(t);
            appendStdout(vm, String.fromCharCode(v & 0xff));
            vm.lastFreq = 700;
            break;
          }
          case '#': {
            t.x = wrapCoord(t.x + t.dx, cols);
            t.y = wrapCoord(t.y + t.dy, rows);
            break;
          }
          case 'g': {
            const y = popThreadStack(t);
            const x = popThreadStack(t);
            if (x >= 0 && x < cols && y >= 0 && y < rows) {
              const targetIdx = y * cols + x;
              if (targetIdx < vm.readHeat.length) vm.readHeat[targetIdx] = 1.0;
              vm.getCount++;
              pushThreadStack(t, vm.grid[targetIdx]);
            } else {
              pushThreadStack(t, 0);
            }
            vm.lastFreq = 650;
            break;
          }
          case 'p': {
            const y = popThreadStack(t);
            const x = popThreadStack(t);
            const v = popThreadStack(t);
            if (x >= 0 && x < cols && y >= 0 && y < rows) {
              const targetIdx = y * cols + x;
              vm.grid[targetIdx] = v & 0xff;
              if (targetIdx < vm.writeHeat.length) vm.writeHeat[targetIdx] = 1.0;
              vm.putCount++;
            }
            vm.lastFreq = 900;
            break;
          }
          case 't': {
            // Funge-98 Concurrent Thread Split
            const spawnedCount = spawnedThreads ? spawnedThreads.length : 0;
            if (
              vm.concurrentMode &&
              vm.threads.length + spawnedCount < maxThreads
            ) {
              const clonedStack = new Int32Array(STACK_CAPACITY);
              const copyLen = Math.max(0, Math.min(STACK_CAPACITY, t.stack.length, t.stackTop));
              clonedStack.set(t.stack.subarray(0, copyLen));
              const childDx = -t.dx;
              const childDy = -t.dy;
              const child: BefungeThread = {
                id: vm.nextThreadId++,
                x: wrapCoord(t.x + childDx, cols),
                y: wrapCoord(t.y + childDy, rows),
                dx: childDx,
                dy: childDy,
                stringMode: t.stringMode,
                stack: clonedStack,
                stackTop: copyLen,
              };
              if (!spawnedThreads) spawnedThreads = [child];
              else spawnedThreads.push(child);
              vm.lastFreq = 760;
            }
            break;
          }
          case '&': {
            if (!vm.inputQueue || vm.inputQueue.trim().length === 0) {
              waitingInput = true;
              if (survivingThreads) survivingThreads.push(t);
              continue;
            }
            const match = vm.inputQueue.match(/^\s*(-?\d+)/);
            if (match) {
              pushThreadStack(t, parseInt(match[1], 10));
              vm.inputQueue = vm.inputQueue.slice(match[0].length);
            } else {
              pushThreadStack(t, 0);
              vm.inputQueue = '';
            }
            vm.lastFreq = 550;
            break;
          }
          case '~': {
            if (!vm.inputQueue || vm.inputQueue.length === 0) {
              waitingInput = true;
              if (survivingThreads) survivingThreads.push(t);
              continue;
            }
            pushThreadStack(t, vm.inputQueue.charCodeAt(0));
            vm.inputQueue = vm.inputQueue.slice(1);
            vm.lastFreq = 550;
            break;
          }
          case '@': {
            threadHalted = true;
            vm.lastFreq = 200;
            break;
          }
        }
      }
    }

    if (threadHalted) {
      if (!survivingThreads) {
        survivingThreads = vm.threads.slice(0, ti);
      }
    } else {
      t.x = wrapCoord(t.x + t.dx, cols);
      t.y = wrapCoord(t.y + t.dy, rows);
      if (survivingThreads) {
        survivingThreads.push(t);
      }
    }
  }

  if (survivingThreads) {
    if (!vm.concurrentMode && vm.threads.length > 1) {
      for (let i = 1; i < vm.threads.length; i++) {
        survivingThreads.push(vm.threads[i]);
      }
    }
    if (spawnedThreads) {
      for (let i = 0; i < spawnedThreads.length; i++) {
        survivingThreads.push(spawnedThreads[i]);
      }
    }
    vm.threads = survivingThreads;
  } else if (spawnedThreads) {
    for (let i = 0; i < spawnedThreads.length; i++) {
      vm.threads.push(spawnedThreads[i]);
    }
  }

  vm.stepCount++;

  if (vm.threads.length > 0) {
    syncFromThreadToPrimary(vm, vm.threads[0]);
  } else {
    vm.halted = true;
    return 'halted';
  }

  if (waitingInput) {
    return 'waiting_input';
  }

  return vm.halted ? 'halted' : 'running';
}
