/**
 * Befunge-93 2D Self-Modifying Grid Virtual Machine Pure Functional Core.
 * - 80x25 Toroidal byte grid playfield (Uint8Array)
 * - Fixed-capacity data stack (Int32Array)
 * - Self-modifying code execution (p and g opcodes)
 * - Deterministic stepper for unit testing
 */

export interface BefungeVmState {
  grid: Uint8Array; // 80 * 25 = 2000 cells
  cols: number; // 80
  rows: number; // 25
  stack: Int32Array; // LIFO data stack
  stackTop: number; // current stack pointer
  x: number; // IP column [0..79]
  y: number; // IP row [0..24]
  dx: number; // delta X [-1, 0, 1]
  dy: number; // delta Y [-1, 0, 1]
  stringMode: boolean;
  halted: boolean;
  stdout: string;
  inputQueue: string;
}

export const BEFUNGE_COLS = 80;
export const BEFUNGE_ROWS = 25;
const STACK_CAPACITY = 2048;

/**
 * Creates and initializes a Befunge-93 VM with the given source code program.
 */
export function createBefungeVm(source: string, inputQueue = ''): BefungeVmState {
  const grid = new Uint8Array(BEFUNGE_COLS * BEFUNGE_ROWS);
  grid.fill(32); // Space ASCII = 32

  const lines = source.split(/\r?\n/);
  for (let y = 0; y < Math.min(lines.length, BEFUNGE_ROWS); y++) {
    const line = lines[y];
    for (let x = 0; x < Math.min(line.length, BEFUNGE_COLS); x++) {
      grid[y * BEFUNGE_COLS + x] = line.charCodeAt(x) & 0xff;
    }
  }

  return {
    grid,
    cols: BEFUNGE_COLS,
    rows: BEFUNGE_ROWS,
    stack: new Int32Array(STACK_CAPACITY),
    stackTop: 0,
    x: 0,
    y: 0,
    dx: 1,
    dy: 0,
    stringMode: false,
    halted: false,
    stdout: '',
    inputQueue,
  };
}

function pushStack(vm: BefungeVmState, val: number): void {
  if (vm.stackTop < STACK_CAPACITY) {
    vm.stack[vm.stackTop++] = val | 0;
  }
}

function popStack(vm: BefungeVmState): number {
  if (vm.stackTop > 0) {
    return vm.stack[--vm.stackTop];
  }
  return 0;
}

/**
 * Executes a single instruction cycle of the Befunge-93 VM.
 * Returns 'running', 'halted', or 'waiting_input'.
 */
export function stepBefungeVm(
  vm: BefungeVmState,
  rngByte?: number,
): 'running' | 'halted' | 'waiting_input' {
  if (vm.halted) return 'halted';

  const cellIdx = vm.y * vm.cols + vm.x;
  const opcode = vm.grid[cellIdx];
  const char = String.fromCharCode(opcode);

  if (vm.stringMode) {
    if (char === '"') {
      vm.stringMode = false;
    } else {
      pushStack(vm, opcode);
    }
  } else {
    if (opcode >= 48 && opcode <= 57) {
      // Numbers '0' - '9'
      pushStack(vm, opcode - 48);
    } else {
      switch (char) {
        case '>':
          vm.dx = 1;
          vm.dy = 0;
          break;
        case '<':
          vm.dx = -1;
          vm.dy = 0;
          break;
        case '^':
          vm.dx = 0;
          vm.dy = -1;
          break;
        case 'v':
          vm.dx = 0;
          vm.dy = 1;
          break;
        case '?': {
          const r = rngByte !== undefined ? rngByte % 4 : Math.floor(Math.random() * 4);
          if (r === 0) {
            vm.dx = 1;
            vm.dy = 0;
          } else if (r === 1) {
            vm.dx = -1;
            vm.dy = 0;
          } else if (r === 2) {
            vm.dx = 0;
            vm.dy = 1;
          } else {
            vm.dx = 0;
            vm.dy = -1;
          }
          break;
        }
        case '_': {
          const v = popStack(vm);
          vm.dx = v === 0 ? 1 : -1;
          vm.dy = 0;
          break;
        }
        case '|': {
          const v = popStack(vm);
          vm.dx = 0;
          vm.dy = v === 0 ? 1 : -1;
          break;
        }
        case '"':
          vm.stringMode = true;
          break;
        case '+': {
          const a = popStack(vm);
          const b = popStack(vm);
          pushStack(vm, b + a);
          break;
        }
        case '-': {
          const a = popStack(vm);
          const b = popStack(vm);
          pushStack(vm, b - a);
          break;
        }
        case '*': {
          const a = popStack(vm);
          const b = popStack(vm);
          pushStack(vm, Math.imul(b, a));
          break;
        }
        case '/': {
          const a = popStack(vm);
          const b = popStack(vm);
          pushStack(vm, a !== 0 ? Math.trunc(b / a) : 0);
          break;
        }
        case '%': {
          const a = popStack(vm);
          const b = popStack(vm);
          pushStack(vm, a !== 0 ? b % a : 0);
          break;
        }
        case '!': {
          const v = popStack(vm);
          pushStack(vm, v === 0 ? 1 : 0);
          break;
        }
        case '`': {
          const a = popStack(vm);
          const b = popStack(vm);
          pushStack(vm, b > a ? 1 : 0);
          break;
        }
        case ':': {
          const top = vm.stackTop > 0 ? vm.stack[vm.stackTop - 1] : 0;
          pushStack(vm, top);
          break;
        }
        case '\\': {
          const a = popStack(vm);
          const b = popStack(vm);
          pushStack(vm, a);
          pushStack(vm, b);
          break;
        }
        case '$':
          popStack(vm);
          break;
        case '.': {
          const v = popStack(vm);
          vm.stdout += `${v} `;
          if (vm.stdout.length > 2000) {
            vm.stdout = vm.stdout.slice(-2000);
          }
          break;
        }
        case ',': {
          const v = popStack(vm);
          vm.stdout += String.fromCharCode(v & 0xff);
          if (vm.stdout.length > 2000) {
            vm.stdout = vm.stdout.slice(-2000);
          }
          break;
        }
        case '#': {
          // Trampoline skip
          vm.x = (vm.x + vm.dx + vm.cols) % vm.cols;
          vm.y = (vm.y + vm.dy + vm.rows) % vm.rows;
          break;
        }
        case 'g': {
          const y = popStack(vm);
          const x = popStack(vm);
          if (x >= 0 && x < vm.cols && y >= 0 && y < vm.rows) {
            pushStack(vm, vm.grid[y * vm.cols + x]);
          } else {
            pushStack(vm, 0);
          }
          break;
        }
        case 'p': {
          const y = popStack(vm);
          const x = popStack(vm);
          const v = popStack(vm);
          if (x >= 0 && x < vm.cols && y >= 0 && y < vm.rows) {
            vm.grid[y * vm.cols + x] = v & 0xff;
          }
          break;
        }
        case '&': {
          // Input integer
          if (!vm.inputQueue || vm.inputQueue.trim().length === 0) {
            return 'waiting_input';
          }
          const match = vm.inputQueue.match(/^\s*(-?\d+)/);
          if (match) {
            pushStack(vm, parseInt(match[1], 10));
            vm.inputQueue = vm.inputQueue.slice(match[0].length);
          } else {
            pushStack(vm, 0);
          }
          break;
        }
        case '~': {
          // Input character
          if (!vm.inputQueue || vm.inputQueue.length === 0) {
            return 'waiting_input';
          }
          pushStack(vm, vm.inputQueue.charCodeAt(0));
          vm.inputQueue = vm.inputQueue.slice(1);
          break;
        }
        case '@':
          vm.halted = true;
          return 'halted';
      }
    }
  }

  // Advance Instruction Pointer with toroidal wrapping
  vm.x = (vm.x + vm.dx + vm.cols) % vm.cols;
  vm.y = (vm.y + vm.dy + vm.rows) % vm.rows;

  return vm.halted ? 'halted' : 'running';
}
