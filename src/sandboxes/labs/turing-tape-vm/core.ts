/**
 * Pure Functional Core for Universal 1D Turing Machine & Busy Beaver Lab (`turing-tape-vm`).
 * - Binary 2-symbol alphabet {0, 1}, 1..8 states (A..H) + HALT (-1) / UNDEF (-2).
 * - Packed 16-entry flat TypedArray transition table indexed by (state << 1) | sym.
 * - Fixed bounded Uint8Array(65536) tape (origin 32768) — handles full BB(5)
 *   (47,176,870 steps, 12,289-cell span) with zero heap allocations and no silent wrap-around.
 * - Strict perimeter bbchallenge.org / Marxen TNF parser & round-trip serializer
 *   (unambiguous 'H'/'Z' halt handling up to 8 states).
 * - Fixed-memory auto-rescaling 2D SpacetimeBuffer ring buffer (maintains true geometric cone
 *   proportions as tape span expands from 33 cells to 16,385+ cells).
 * - Deterministic bounded Busy Beaver Hunter + zero-GC streaming BbHunterSession for Plus Mode.
 * - Zero DOM / zero window dependencies. Pure Node-erasable TypeScript.
 */

export const TAPE_CAPACITY = 65536;
export const TAPE_ORIGIN = 32768;
export const MAX_STATES = 8;
export const TABLE_SLOTS = MAX_STATES * 2;
export const HALT_STATE = -1;
export const UNDEF_STATE = -2;
export const MAX_STEP_BUDGET = 1_000_000;
export const WARP_HARD_CAP = 50_000_000;

export const STATE_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const;

/** High-contrast Creative Brutalist / CRT state colors (index 0 = A .. 7 = H). */
export const STATE_COLORS: readonly string[] = [
  '#F59E0B', // A: Amber Gold
  '#06B6D4', // B: Electric Cyan
  '#EC4899', // C: Hot Magenta
  '#22C55E', // D: Phosphor Green
  '#A855F7', // E: Ultraviolet
  '#FB7185', // F: Coral Rose
  '#38BDF8', // G: Sky Laser
  '#FACC15', // H: Acid Yellow
] as const;

export const HEAD_MARKER_COLOR = '#FFFFFF';
export const EMPTY_CELL_COLOR = '#09090B';

export type TmStatus =
  | 'ready'
  | 'running'
  | 'halted'
  | 'tape_overflow'
  | 'undefined_transition';

export type MoveDir = -1 | 1;

export interface TuringMachineTable {
  numStates: number;
  writeSym: Uint8Array;
  moveDir: Int8Array;
  nextState: Int8Array;
}

export type TnfParseResult =
  | { ok: true; table: TuringMachineTable }
  | { ok: false; error: string };

export interface TuringVmState {
  table: TuringMachineTable;
  tape: Uint8Array;
  tapeColor: Uint8Array; // 0 = empty/zero, 1..8 = (state + 1) that last wrote 1
  head: number;
  minHead: number;
  maxHead: number;
  state: number;
  stepCount: number;
  onesCount: number;
  status: TmStatus;
  transitionHits: Uint32Array;
  lastState: number;
  lastRead: number;
  lastWrite: number;
  lastDir: MoveDir;
}

export interface BatchStepResult {
  stepsExecuted: number;
  status: TmStatus;
  writesCount: number;
  lastState: number;
  lastRead: number;
  lastWrite: number;
  lastDir: MoveDir;
}

export interface TmPreset {
  id: string;
  tnf: string;
  initialTape: string;
  category: 'busy-beaver' | 'cryptid' | 'algorithm' | 'non-halter';
  defaultSpeedIdx: number;
  expectedSteps: number | null;
  expectedOnes: number | null;
  label: { tr: string; en: string };
  badge: { tr: string; en: string };
}

export interface BbHunterCandidate {
  tnf: string;
  steps: number;
  ones: number;
  span: number;
  trialIndex: number;
}

export interface BbHunterResult {
  numStates: number;
  trialsRun: number;
  haltedCount: number;
  overflowCount: number;
  timedOutCount: number;
  best: BbHunterCandidate | null;
  bestOnes: BbHunterCandidate | null;
}

export interface BbHunterSession {
  numStates: number;
  stepLimit: number;
  rngState: number;
  totalTested: number;
  haltedCount: number;
  overflowCount: number;
  timedOutCount: number;
  bestSteps: BbHunterCandidate | null;
  bestOnes: BbHunterCandidate | null;
  recentRecords: BbHunterCandidate[];
  lastHalted: BbHunterCandidate | null;
  // Preallocated scratch buffers (zero per-frame GC)
  scratchTape: Uint8Array;
  wArr: Uint8Array;
  dArr: Int8Array;
  nArr: Int8Array;
}

export interface SpacetimeBuffer {
  width: number;
  height: number;
  pixels: Uint8Array; // ring buffer of width * height (0 = zero, 1..8 = state+1, 9 = head)
  scratchRow: Uint8Array; // length width
  rowSteps: Float64Array; // length height
  rowHeads: Int32Array; // length height
  rowStates: Uint8Array; // length height
  headRow: number; // next write slot in [0, height)
  filledRows: number; // number of valid rows in [0, height]
  viewMin: number;
  viewMax: number;
  halfSpan: number;
}

export const SPEED_STEPS_PER_TICK: readonly number[] = [
  1,
  4,
  25,
  250,
  2_500,
  25_000,
  125_000,
  500_000,
] as const;

export const TM_PRESETS: readonly TmPreset[] = [
  {
    id: 'bb5',
    tnf: '1RB1LC_1RC1RB_1RD0LE_1LA1LD_1RH0LA',
    initialTape: '',
    category: 'busy-beaver',
    defaultSpeedIdx: 5,
    expectedSteps: 47_176_870,
    expectedOnes: 4098,
    label: { tr: 'BB(5) Şampiyonu (47.17M)', en: 'BB(5) Champion (47.17M)' },
    badge: {
      tr: 'S(5) = 47.176.870 · Σ(5) = 4.098 (Coq 2024)',
      en: 'S(5) = 47,176,870 · Σ(5) = 4,098 (Coq 2024)',
    },
  },
  {
    id: 'bb4',
    tnf: '1RB1LB_1LA0LC_1RH1LD_1RD0RA',
    initialTape: '',
    category: 'busy-beaver',
    defaultSpeedIdx: 1,
    expectedSteps: 107,
    expectedOnes: 13,
    label: { tr: 'BB(4) Şampiyonu (Brady 1983)', en: 'BB(4) Champion (Brady 1983)' },
    badge: {
      tr: 'S(4) = 107 · Σ(4) = 13 · Aralık 14',
      en: 'S(4) = 107 · Σ(4) = 13 · Span 14',
    },
  },
  {
    id: 'bb3-steps',
    tnf: '1RB1RH_1LB0RC_1LC1LA',
    initialTape: '',
    category: 'busy-beaver',
    defaultSpeedIdx: 0,
    expectedSteps: 21,
    expectedOnes: 5,
    label: { tr: 'BB(3) Adım Şampiyonu S(3)=21', en: 'BB(3) Shift Champion S(3)=21' },
    badge: {
      tr: 'S(3) = 21 · Σ = 5 (Lin & Radó 1965)',
      en: 'S(3) = 21 · Σ = 5 (Lin & Radó 1965)',
    },
  },
  {
    id: 'bb3-ones',
    tnf: '1RB1RH_0RC1RB_1LC1LA',
    initialTape: '',
    category: 'busy-beaver',
    defaultSpeedIdx: 0,
    expectedSteps: 14,
    expectedOnes: 6,
    label: { tr: 'BB(3) Birlik Şampiyonu Σ(3)=6', en: 'BB(3) Sigma Champion Σ(3)=6' },
    badge: {
      tr: 'Σ(3) = 6 · S = 14 (Lin & Radó 1965)',
      en: 'Σ(3) = 6 · S = 14 (Lin & Radó 1965)',
    },
  },
  {
    id: 'bb2',
    tnf: '1RB1LB_1LA1RH',
    initialTape: '',
    category: 'busy-beaver',
    defaultSpeedIdx: 0,
    expectedSteps: 6,
    expectedOnes: 4,
    label: { tr: 'BB(2) Şampiyonu (6 Adım)', en: 'BB(2) Champion (6 Steps)' },
    badge: {
      tr: 'S(2) = 6 · Σ(2) = 4 (Radó 1962)',
      en: 'S(2) = 6 · Σ(2) = 4 (Radó 1962)',
    },
  },
  {
    id: 'antihydra',
    tnf: '1RB1RA_0LC1LE_1LD1LC_1LA0LB_1LF1RE_---0RA',
    initialTape: '',
    category: 'cryptid',
    defaultSpeedIdx: 4,
    expectedSteps: null,
    expectedOnes: null,
    label: { tr: 'Antihydra — BB(6) Kriptidi', en: 'Antihydra — BB(6) Cryptid' },
    badge: {
      tr: 'Collatz Benzeri Açık Problem · Durması Bilinmiyor',
      en: 'Collatz-Like Open Problem · Halting Unknown',
    },
  },
  {
    id: 'bb6-kropitz',
    tnf: '1RB0LD_1RC0RF_1LC1LA_0LE1RH_1LF0RB_0RC0RE',
    initialTape: '',
    category: 'cryptid',
    defaultSpeedIdx: 4,
    expectedSteps: null,
    expectedOnes: null,
    label: { tr: 'BB(6) Kropitz Rekortmeni', en: 'BB(6) Kropitz Contender' },
    badge: {
      tr: 'S(6) > 10↑↑15 · Hesaplanamazlık Uçurumu',
      en: 'S(6) > 10↑↑15 · Uncomputability Cliff',
    },
  },
  {
    id: 'binary-counter',
    tnf: '1RC0LB_1LA1LA_0LA1RD_0RC1RC',
    initialTape: '',
    category: 'algorithm',
    defaultSpeedIdx: 3,
    expectedSteps: null,
    expectedOnes: null,
    label: { tr: 'İkili Sayaç (Logaritmik)', en: 'Binary Counter (Logarithmic)' },
    badge: {
      tr: '4 Durumlu O(log t) Bant Genişliği Sayacı',
      en: '4-State O(log t) Tape-Width Counter',
    },
  },
  {
    id: 'unary-doubler',
    tnf: '0RH0RB_0RC1RB_1RD1RC_1LE1RD_0LF1LE_0RA1LF',
    initialTape: '11111',
    category: 'algorithm',
    defaultSpeedIdx: 1,
    expectedSteps: 96,
    expectedOnes: 10,
    label: { tr: 'Tekli İkiye Katlayıcı (5→10)', en: 'Unary Doubler (5→10)' },
    badge: {
      tr: '11111 → 1111111111 · 96 Adımda Durur',
      en: '11111 → 1111111111 · Halts in 96 Steps',
    },
  },
  {
    id: 'bouncer',
    tnf: '1RB1LC_1LA1RB_0RC1LA',
    initialTape: '',
    category: 'non-halter',
    defaultSpeedIdx: 3,
    expectedSteps: null,
    expectedOnes: null,
    label: { tr: 'Zıplayan (Bouncer) Arketipi', en: 'Bouncer Non-Halter Archetype' },
    badge: {
      tr: 'Θ(√t) Karesel Büyüyen Sonsuz Salınım',
      en: 'Θ(√t) Quadratic-Growing Infinite Oscillator',
    },
  },
  {
    id: 'translated-cycler',
    tnf: '1RB1RC_1RC0RA_0LB1LA',
    initialTape: '',
    category: 'non-halter',
    defaultSpeedIdx: 2,
    expectedSteps: null,
    expectedOnes: null,
    label: { tr: 'Ötelenmiş Döngü (Planör)', en: 'Translated Cycler (Glider)' },
    badge: {
      tr: 'Periyodik 1010… İzi Bırakan Sonsuz Planör',
      en: 'Infinite Glider Leaving Periodic 1010… Wake',
    },
  },
];

export function getPresetById(id: string): TmPreset {
  return TM_PRESETS.find((p) => p.id === id) ?? TM_PRESETS[0];
}

function parseHalfTransition(
  token: string,
  numStates: number
): { ok: true; write: number; dir: MoveDir; next: number } | { ok: false; error: string } {
  if (token === '---') {
    return { ok: true, write: 0, dir: 1, next: UNDEF_STATE };
  }
  if (token.length !== 3) {
    return { ok: false, error: `Invalid transition token "${token}" (expected 3 chars or "---")` };
  }

  const symCh = token[0];
  if (symCh !== '0' && symCh !== '1') {
    return { ok: false, error: `Invalid write symbol "${symCh}" in "${token}" (expected 0 or 1)` };
  }

  const dirCh = token[1];
  if (dirCh !== 'L' && dirCh !== 'R') {
    return { ok: false, error: `Invalid move direction "${dirCh}" in "${token}" (expected L or R)` };
  }

  const stateCh = token[2];
  // 'Z' is always HALT (bbchallenge standard). 'H' is HALT whenever numStates < 8;
  // for 8-state machines (A..H), 'H' denotes state 7 and 'Z' denotes HALT.
  if (stateCh === 'Z' || (stateCh === 'H' && numStates < 8)) {
    return {
      ok: true,
      write: symCh === '1' ? 1 : 0,
      dir: dirCh === 'R' ? 1 : -1,
      next: HALT_STATE,
    };
  }

  const stateIdx = stateCh.charCodeAt(0) - 65;
  if (stateIdx < 0 || stateIdx >= numStates) {
    return {
      ok: false,
      error: `State "${stateCh}" in "${token}" out of bounds for ${numStates}-state machine`,
    };
  }

  return {
    ok: true,
    write: symCh === '1' ? 1 : 0,
    dir: dirCh === 'R' ? 1 : -1,
    next: stateIdx,
  };
}

/**
 * Strict perimeter parser for bbchallenge.org / Marxen standard TNF strings.
 * Example: "1RB1LC_1RC1RB_1RD0LE_1LA1LD_1RH0LA"
 */
export function parseTnfString(rawTnf: string): TnfParseResult {
  if (typeof rawTnf !== 'string') {
    return { ok: false, error: 'TNF input must be a string' };
  }
  const cleaned = rawTnf.trim().toUpperCase().replace(/\s+/g, '');
  if (cleaned.length === 0) {
    return { ok: false, error: 'Empty TNF transition string' };
  }

  const groups = cleaned.split('_');
  if (groups.length < 1 || groups.length > MAX_STATES) {
    return { ok: false, error: `Expected 1..${MAX_STATES} state groups, got ${groups.length}` };
  }

  const numStates = groups.length;
  const writeSym = new Uint8Array(TABLE_SLOTS);
  const moveDir = new Int8Array(TABLE_SLOTS);
  const nextState = new Int8Array(TABLE_SLOTS).fill(UNDEF_STATE);

  for (let s = 0; s < numStates; s++) {
    const group = groups[s];
    if (group.length !== 6) {
      return {
        ok: false,
        error: `State ${STATE_LABELS[s]} group "${group}" must be 6 characters (two 3-char transitions)`,
      };
    }

    for (let sym = 0; sym < 2; sym++) {
      const tok = group.slice(sym * 3, sym * 3 + 3);
      const parsed = parseHalfTransition(tok, numStates);
      if (!parsed.ok) return parsed;
      const slot = (s << 1) | sym;
      writeSym[slot] = parsed.write;
      moveDir[slot] = parsed.dir;
      nextState[slot] = parsed.next;
    }
  }

  return {
    ok: true,
    table: { numStates, writeSym, moveDir, nextState },
  };
}

export function formatTnfString(table: TuringMachineTable): string {
  const haltChar = table.numStates >= 8 ? 'Z' : 'H';
  const groups: string[] = [];
  for (let s = 0; s < table.numStates; s++) {
    let g = '';
    for (let sym = 0; sym < 2; sym++) {
      const slot = (s << 1) | sym;
      const nxt = table.nextState[slot];
      if (nxt === UNDEF_STATE) {
        g += '---';
      } else {
        const w = table.writeSym[slot] ? '1' : '0';
        const d = table.moveDir[slot] === 1 ? 'R' : 'L';
        const st = nxt === HALT_STATE ? haltChar : STATE_LABELS[nxt];
        g += `${w}${d}${st}`;
      }
    }
    groups.push(g);
  }
  return groups.join('_');
}

export function cloneTable(table: TuringMachineTable): TuringMachineTable {
  return {
    numStates: table.numStates,
    writeSym: new Uint8Array(table.writeSym),
    moveDir: new Int8Array(table.moveDir),
    nextState: new Int8Array(table.nextState),
  };
}

export function mutateTransition(
  table: TuringMachineTable,
  stateIdx: number,
  readSym: 0 | 1,
  writeSym: 0 | 1,
  moveDir: MoveDir,
  nextState: number
): TuringMachineTable {
  if (!Number.isInteger(stateIdx) || stateIdx < 0 || stateIdx >= table.numStates) {
    throw new RangeError(`stateIdx ${stateIdx} out of bounds for ${table.numStates} states`);
  }
  if (readSym !== 0 && readSym !== 1) {
    throw new RangeError(`readSym must be 0 or 1, got ${String(readSym)}`);
  }
  if (writeSym !== 0 && writeSym !== 1) {
    throw new RangeError(`writeSym must be 0 or 1, got ${String(writeSym)}`);
  }
  if (moveDir !== -1 && moveDir !== 1) {
    throw new RangeError(`moveDir must be -1 or 1, got ${String(moveDir)}`);
  }
  if (!Number.isInteger(nextState) || nextState < UNDEF_STATE || nextState >= table.numStates) {
    throw new RangeError(`nextState ${nextState} out of bounds for ${table.numStates} states`);
  }
  const next = cloneTable(table);
  const slot = (stateIdx << 1) | readSym;
  next.writeSym[slot] = writeSym;
  next.moveDir[slot] = moveDir;
  next.nextState[slot] = nextState;
  return next;
}

function seedInitialTape(vm: TuringVmState, initialTape: string): void {
  const compact = initialTape.replace(/\s+/g, '');
  const len = Math.min(compact.length, TAPE_CAPACITY - TAPE_ORIGIN - 2);
  for (let i = 0; i < len; i++) {
    const ch = compact[i];
    const idx = TAPE_ORIGIN + i;
    if (ch === '1') {
      vm.tape[idx] = 1;
      vm.tapeColor[idx] = 1;
      vm.onesCount++;
      if (idx > vm.maxHead) vm.maxHead = idx;
    } else if (ch === '0' && idx > vm.maxHead) {
      vm.maxHead = idx;
    }
  }
}

export function createTuringVm(
  table: TuringMachineTable,
  initialTape = ''
): TuringVmState {
  const vm: TuringVmState = {
    table: cloneTable(table),
    tape: new Uint8Array(TAPE_CAPACITY),
    tapeColor: new Uint8Array(TAPE_CAPACITY),
    head: TAPE_ORIGIN,
    minHead: TAPE_ORIGIN,
    maxHead: TAPE_ORIGIN,
    state: 0,
    stepCount: 0,
    onesCount: 0,
    status: 'ready',
    transitionHits: new Uint32Array(TABLE_SLOTS),
    lastState: 0,
    lastRead: 0,
    lastWrite: 0,
    lastDir: 1,
  };
  if (initialTape.length > 0) {
    seedInitialTape(vm, initialTape);
  }
  return vm;
}

export function resetTuringVm(
  vm: TuringVmState,
  table?: TuringMachineTable,
  initialTape = ''
): void {
  if (table) {
    vm.table = cloneTable(table);
  }
  const clearStart = Math.max(0, vm.minHead - 1);
  const clearEnd = Math.min(TAPE_CAPACITY, vm.maxHead + 2);
  vm.tape.fill(0, clearStart, clearEnd);
  vm.tapeColor.fill(0, clearStart, clearEnd);
  vm.transitionHits.fill(0);
  vm.head = TAPE_ORIGIN;
  vm.minHead = TAPE_ORIGIN;
  vm.maxHead = TAPE_ORIGIN;
  vm.state = 0;
  vm.stepCount = 0;
  vm.onesCount = 0;
  vm.status = 'ready';
  vm.lastState = 0;
  vm.lastRead = 0;
  vm.lastWrite = 0;
  vm.lastDir = 1;
  if (initialTape.length > 0) {
    seedInitialTape(vm, initialTape);
  }
}

export function toggleTapeCell(vm: TuringVmState, absIndex: number): boolean {
  if (!Number.isInteger(absIndex) || absIndex < 1 || absIndex >= TAPE_CAPACITY - 1) {
    return false;
  }
  const prev = vm.tape[absIndex];
  const next = prev === 1 ? 0 : 1;
  vm.tape[absIndex] = next;
  vm.tapeColor[absIndex] = next === 1 ? Math.max(0, vm.state) + 1 : 0;
  vm.onesCount += next - prev;
  if (absIndex < vm.minHead) vm.minHead = absIndex;
  if (absIndex > vm.maxHead) vm.maxHead = absIndex;
  return true;
}

/**
 * Executes up to `maxSteps` deterministic transitions in a tight, allocation-free loop.
 * Idempotent no-op when VM is already in a terminal state or when `maxSteps` is invalid/<=0.
 */
export function stepTuringBatch(vm: TuringVmState, maxSteps: number): BatchStepResult {
  if (
    vm.status === 'halted' ||
    vm.status === 'tape_overflow' ||
    vm.status === 'undefined_transition' ||
    !Number.isFinite(maxSteps) ||
    maxSteps < 1
  ) {
    return {
      stepsExecuted: 0,
      status: vm.status,
      writesCount: 0,
      lastState: vm.lastState,
      lastRead: vm.lastRead,
      lastWrite: vm.lastWrite,
      lastDir: vm.lastDir,
    };
  }

  const budget = Math.min(MAX_STEP_BUDGET, Math.floor(maxSteps));
  const tape = vm.tape;
  const tapeColor = vm.tapeColor;
  const writeSym = vm.table.writeSym;
  const moveDir = vm.table.moveDir;
  const nextState = vm.table.nextState;
  const hits = vm.transitionHits;

  let head = vm.head;
  let minHead = vm.minHead;
  let maxHead = vm.maxHead;
  let state = vm.state;
  let ones = vm.onesCount;
  let executed = 0;
  let writes = 0;
  let lastState = vm.lastState;
  let lastRead = vm.lastRead;
  let lastWrite = vm.lastWrite;
  let lastDir: MoveDir = vm.lastDir;
  let status: TmStatus = 'running';

  while (executed < budget) {
    const read = tape[head];
    const slot = (state << 1) | read;
    const nxt = nextState[slot];

    if (nxt === UNDEF_STATE) {
      status = 'undefined_transition';
      break;
    }

    const w = writeSym[slot];
    const d = moveDir[slot] as MoveDir;

    if (w !== read) {
      tape[head] = w;
      ones += w - read;
      writes++;
    }
    tapeColor[head] = w === 1 ? state + 1 : 0;
    hits[slot]++;

    lastState = state;
    lastRead = read;
    lastWrite = w;
    lastDir = d;

    head += d;
    executed++;

    if (head < minHead) minHead = head;
    if (head > maxHead) maxHead = head;

    if (nxt === HALT_STATE) {
      status = 'halted';
      break;
    }

    if (head <= 0 || head >= TAPE_CAPACITY - 1) {
      status = 'tape_overflow';
      break;
    }

    state = nxt;
  }

  vm.head = head;
  vm.minHead = minHead;
  vm.maxHead = maxHead;
  vm.state = state;
  vm.onesCount = ones;
  vm.stepCount += executed;
  vm.status = status;
  vm.lastState = lastState;
  vm.lastRead = lastRead;
  vm.lastWrite = lastWrite;
  vm.lastDir = lastDir;

  return {
    stepsExecuted: executed,
    status,
    writesCount: writes,
    lastState,
    lastRead,
    lastWrite,
    lastDir,
  };
}

/**
 * Projects the current tape window [viewMin..viewMax] into a fixed-width spacetime raster row.
 * Each pixel stores 0 (all zeros in bin), 1..8 (state color of 1s in bin), or 9 (head marker).
 */
export function projectSpacetimeRow(
  vm: TuringVmState,
  outRow: Uint8Array,
  width: number,
  viewMin: number,
  viewMax: number
): void {
  const w = Math.min(width, outRow.length);
  if (w <= 0) return;

  const span = Math.max(1, viewMax - viewMin + 1);
  const tape = vm.tape;
  const tapeColor = vm.tapeColor;

  if (span <= w) {
    for (let px = 0; px < w; px++) {
      const cell = viewMin + Math.floor((px * span) / w);
      if (cell === vm.head) {
        outRow[px] = 9;
      } else if (cell >= 0 && cell < TAPE_CAPACITY && tape[cell] === 1) {
        outRow[px] = tapeColor[cell] || 1;
      } else {
        outRow[px] = 0;
      }
    }
    return;
  }

  // Exact zero-skip N:1 downsampling: preserves thin 1-bit BB(5) highway trails
  for (let px = 0; px < w; px++) {
    const rawStart = viewMin + Math.floor((px * span) / w);
    const rawNext = viewMin + Math.floor(((px + 1) * span) / w);
    const cStart = Math.max(0, rawStart);
    const cEnd = Math.min(TAPE_CAPACITY - 1, Math.max(rawStart, rawNext - 1));
    let color = 0;
    for (let c = cStart; c <= cEnd; c++) {
      if (tape[c] === 1) {
        color = tapeColor[c] || 1;
        break;
      }
    }
    outRow[px] = color;
  }

  if (vm.head >= viewMin && vm.head <= viewMax) {
    const headPx = Math.max(0, Math.min(w - 1, Math.floor(((vm.head - viewMin) * w) / span)));
    outRow[headPx] = 9;
  }
}

/**
 * Creates a bounded, zero-GC 2D space-time ring buffer.
 * Automatically rescales existing rows horizontally by 2x when the tape span grows,
 * preserving exact geometric cone proportions across 47M+ step runs.
 */
export function createSpacetimeBuffer(
  width = 512,
  height = 300,
  initialHalfSpan = 16
): SpacetimeBuffer {
  const w = Math.max(32, Math.min(1024, Math.floor(width)));
  const h = Math.max(32, Math.min(600, Math.floor(height)));
  const hs = Math.max(8, Math.floor(initialHalfSpan));
  return {
    width: w,
    height: h,
    pixels: new Uint8Array(w * h),
    scratchRow: new Uint8Array(w),
    rowSteps: new Float64Array(h),
    rowHeads: new Int32Array(h),
    rowStates: new Uint8Array(h),
    headRow: 0,
    filledRows: 0,
    viewMin: TAPE_ORIGIN - hs,
    viewMax: TAPE_ORIGIN + hs,
    halfSpan: hs,
  };
}

export function resetSpacetimeBuffer(buf: SpacetimeBuffer, initialHalfSpan = 16): void {
  const hs = Math.max(8, Math.floor(initialHalfSpan));
  buf.pixels.fill(0);
  buf.rowSteps.fill(0);
  buf.rowHeads.fill(TAPE_ORIGIN);
  buf.rowStates.fill(0);
  buf.headRow = 0;
  buf.filledRows = 0;
  buf.halfSpan = hs;
  buf.viewMin = TAPE_ORIGIN - hs;
  buf.viewMax = TAPE_ORIGIN + hs;
}

function rescaleSpacetimeHorizontally(
  buf: SpacetimeBuffer,
  oldMin: number,
  oldMax: number,
  newMin: number,
  newMax: number
): void {
  const w = buf.width;
  const oldSpan = Math.max(1, oldMax - oldMin + 1);
  const newSpan = Math.max(1, newMax - newMin + 1);
  const scratch = buf.scratchRow;
  const pixels = buf.pixels;
  const count = buf.filledRows;

  for (let i = 0; i < count; i++) {
    const rowIdx = count < buf.height ? i : (buf.headRow + i) % buf.height;
    const base = rowIdx * w;
    scratch.fill(0);

    for (let oldPx = 0; oldPx < w; oldPx++) {
      const val = pixels[base + oldPx];
      if (val === 0) continue;
      const cellCenter = oldMin + ((oldPx + 0.5) * oldSpan) / w;
      const newPx = Math.floor(((cellCenter - newMin) * w) / newSpan);
      if (newPx >= 0 && newPx < w) {
        // Priority: head (9) > state color (1..8) > empty (0)
        if (val === 9 || scratch[newPx] === 0) {
          scratch[newPx] = val;
        }
      }
    }
    pixels.set(scratch, base);
  }
}

export function appendSpacetimeRow(buf: SpacetimeBuffer, vm: TuringVmState): void {
  // Expand window by powers of 2 if tape outgrows current symmetric bounds
  let neededHalf = buf.halfSpan;
  const distLeft = TAPE_ORIGIN - vm.minHead;
  const distRight = vm.maxHead - TAPE_ORIGIN;
  const maxDist = Math.max(distLeft, distRight);
  while (maxDist > neededHalf && neededHalf < TAPE_ORIGIN) {
    neededHalf = Math.min(TAPE_ORIGIN, neededHalf * 2);
  }

  if (neededHalf !== buf.halfSpan) {
    const oldMin = buf.viewMin;
    const oldMax = buf.viewMax;
    buf.halfSpan = neededHalf;
    buf.viewMin = Math.max(0, TAPE_ORIGIN - neededHalf);
    buf.viewMax = Math.min(TAPE_CAPACITY - 1, TAPE_ORIGIN + neededHalf);
    if (buf.filledRows > 0) {
      rescaleSpacetimeHorizontally(buf, oldMin, oldMax, buf.viewMin, buf.viewMax);
    }
  }

  const rowIdx = buf.headRow;
  const rowSlice = buf.pixels.subarray(rowIdx * buf.width, (rowIdx + 1) * buf.width);
  projectSpacetimeRow(vm, rowSlice, buf.width, buf.viewMin, buf.viewMax);
  buf.rowSteps[rowIdx] = vm.stepCount;
  buf.rowHeads[rowIdx] = vm.head;
  buf.rowStates[rowIdx] = Math.max(0, vm.state);

  buf.headRow = (rowIdx + 1) % buf.height;
  if (buf.filledRows < buf.height) {
    buf.filledRows++;
  }
}

/**
 * Computes binary Shannon entropy H(p) in [0, 1] bits over the active tape span.
 */
export function computeTapeEntropy(vm: TuringVmState): number {
  const span = vm.maxHead - vm.minHead + 1;
  if (span <= 0) return 0;
  const p = vm.onesCount / span;
  if (p <= 0 || p >= 1) return 0;
  return -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
}

function nextXorshift32(state: number): number {
  let x = state | 0;
  if (x === 0) x = 0x6d2b79f5;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  return x >>> 0;
}

const HUNT_TAPE_CAP = 16384;
const HUNT_ORIGIN = 8192;
const MAX_RECENT_RECORDS = 8;

function clampInt(raw: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(raw)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(raw)));
}

/**
 * Creates a zero-GC streaming Busy Beaver Hunter session for Plus Mode.
 */
export function createBbHunterSession(
  numStatesRaw = 4,
  stepLimitRaw = 512,
  seedRaw = 0x1337c0de
): BbHunterSession {
  const numStates = clampInt(numStatesRaw, 2, 5, 4);
  const stepLimit = clampInt(stepLimitRaw, 16, 8192, 512);
  const seed = Number.isFinite(seedRaw) ? (seedRaw >>> 0) || 0x1337c0de : 0x1337c0de;
  return {
    numStates,
    stepLimit,
    rngState: seed,
    totalTested: 0,
    haltedCount: 0,
    overflowCount: 0,
    timedOutCount: 0,
    bestSteps: null,
    bestOnes: null,
    recentRecords: [],
    lastHalted: null,
    scratchTape: new Uint8Array(HUNT_TAPE_CAP),
    wArr: new Uint8Array(TABLE_SLOTS),
    dArr: new Int8Array(TABLE_SLOTS),
    nArr: new Int8Array(TABLE_SLOTS),
  };
}

export function resetBbHunterSession(
  session: BbHunterSession,
  numStatesRaw?: number,
  stepLimitRaw?: number,
  seedRaw?: number
): void {
  if (numStatesRaw !== undefined) {
    session.numStates = clampInt(numStatesRaw, 2, 5, session.numStates);
  }
  if (stepLimitRaw !== undefined) {
    session.stepLimit = clampInt(stepLimitRaw, 16, 8192, session.stepLimit);
  }
  if (seedRaw !== undefined) {
    session.rngState = Number.isFinite(seedRaw) ? (seedRaw >>> 0) || 0x1337c0de : 0x1337c0de;
  }
  session.totalTested = 0;
  session.haltedCount = 0;
  session.overflowCount = 0;
  session.timedOutCount = 0;
  session.bestSteps = null;
  session.bestOnes = null;
  session.recentRecords = [];
  session.lastHalted = null;
  session.scratchTape.fill(0);
}

/**
 * Runs `trialsRaw` bounded random TNF-normalized machines inside a streaming BbHunterSession.
 * Returns true if a new S(n) or Sigma(n) record was broken in this batch.
 */
export function stepBbHunterBatch(session: BbHunterSession, trialsRaw: number): boolean {
  const trials = clampInt(trialsRaw, 1, 512, 32);
  const numStates = session.numStates;
  const stepLimit = session.stepLimit;
  const totalSlots = numStates * 2;
  const scratchTape = session.scratchTape;
  const wArr = session.wArr;
  const dArr = session.dArr;
  const nArr = session.nArr;
  let rng = session.rngState;
  let newRecord = false;

  for (let t = 0; t < trials; t++) {
    session.totalTested++;
    nArr.fill(UNDEF_STATE);
    // Canonical TNF symmetry break: A0 -> 1 R B
    wArr[0] = 1;
    dArr[0] = 1;
    nArr[0] = 1;

    // Place exactly one HALT transition so halting is reachable.
    // For n >= 3, skip slot 2 (B0) because A0->1RB always visits B0 on step 2,
    // which would trivially halt in 2 steps without ever reaching state C.
    rng = nextXorshift32(rng);
    let haltSlot: number;
    if (numStates >= 3) {
      const pick = rng % (totalSlots - 2);
      haltSlot = pick === 0 ? 1 : pick + 2;
    } else {
      haltSlot = 1 + (rng % (totalSlots - 1));
    }

    for (let slot = 1; slot < totalSlots; slot++) {
      rng = nextXorshift32(rng);
      wArr[slot] = rng & 1;
      dArr[slot] = rng & 2 ? 1 : -1;
      if (slot === haltSlot) {
        nArr[slot] = HALT_STATE;
      } else {
        nArr[slot] = (rng >>> 2) % numStates;
      }
    }

    let head = HUNT_ORIGIN;
    let minH = HUNT_ORIGIN;
    let maxH = HUNT_ORIGIN;
    let state = 0;
    let ones = 0;
    let steps = 0;
    let outcome: 'halted' | 'overflow' | 'timeout' = 'timeout';

    while (steps < stepLimit) {
      const read = scratchTape[head];
      const slot = (state << 1) | read;
      const wr = wArr[slot];
      if (wr !== read) {
        scratchTape[head] = wr;
        ones += wr - read;
      }
      head += dArr[slot];
      steps++;
      if (head < minH) minH = head;
      if (head > maxH) maxH = head;

      const nxt = nArr[slot];
      if (nxt === HALT_STATE) {
        outcome = 'halted';
        break;
      }
      if (head <= 0 || head >= HUNT_TAPE_CAP - 1) {
        outcome = 'overflow';
        break;
      }
      state = nxt;
    }

    scratchTape.fill(0, Math.max(0, minH - 1), Math.min(HUNT_TAPE_CAP, maxH + 2));

    if (outcome === 'halted') {
      session.haltedCount++;
      const isStepRec =
        !session.bestSteps ||
        steps > session.bestSteps.steps ||
        (steps === session.bestSteps.steps && ones > session.bestSteps.ones);
      const isOnesRec =
        !session.bestOnes ||
        ones > session.bestOnes.ones ||
        (ones === session.bestOnes.ones && steps > session.bestOnes.steps);

      if (isStepRec || isOnesRec) {
        const tbl: TuringMachineTable = {
          numStates,
          writeSym: wArr,
          moveDir: dArr,
          nextState: nArr,
        };
        const cand: BbHunterCandidate = {
          tnf: formatTnfString(tbl),
          steps,
          ones,
          span: maxH - minH + 1,
          trialIndex: session.totalTested,
        };
        session.lastHalted = cand;
        if (isStepRec) {
          session.bestSteps = cand;
          newRecord = true;
        }
        if (isOnesRec) {
          session.bestOnes = cand;
          newRecord = true;
        }
        if (isStepRec || isOnesRec) {
          const dupIdx = session.recentRecords.findIndex((r) => r.tnf === cand.tnf);
          if (dupIdx !== -1) {
            session.recentRecords.splice(dupIdx, 1);
          }
          session.recentRecords.unshift(cand);
          if (session.recentRecords.length > MAX_RECENT_RECORDS) {
            // Evict oldest entry that is neither current S(n) nor Σ(n) champion
            let evictIdx = session.recentRecords.length - 1;
            while (
              evictIdx > 0 &&
              (session.recentRecords[evictIdx].tnf === session.bestSteps?.tnf ||
                session.recentRecords[evictIdx].tnf === session.bestOnes?.tnf)
            ) {
              evictIdx--;
            }
            session.recentRecords.splice(evictIdx, 1);
          }
        }
      }
    } else if (outcome === 'overflow') {
      session.overflowCount++;
    } else {
      session.timedOutCount++;
    }
  }

  session.rngState = rng;
  return newRecord;
}

/**
 * Pure stateless deterministic Busy Beaver hunter (convenience wrapper over BbHunterSession).
 */
export function huntBusyBeavers(
  numStatesRaw: number,
  trialsRaw: number,
  stepLimitRaw: number,
  seedRaw: number
): BbHunterResult {
  const numStates = clampInt(numStatesRaw, 2, 5, 4);
  const trials = clampInt(trialsRaw, 1, 512, 64);
  const stepLimit = clampInt(stepLimitRaw, 16, 8192, 512);
  const session = createBbHunterSession(numStates, stepLimit, seedRaw);
  stepBbHunterBatch(session, trials);
  return {
    numStates: session.numStates,
    trialsRun: session.totalTested,
    haltedCount: session.haltedCount,
    overflowCount: session.overflowCount,
    timedOutCount: session.timedOutCount,
    best: session.bestSteps,
    bestOnes: session.bestOnes,
  };
}
