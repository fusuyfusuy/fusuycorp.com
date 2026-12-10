/**
 * Pure-TS Bytebeat Expression Compiler & Punk Deck Helpers.
 * Zero eval / zero `new Function`: strict token allowlist + bounded AST depth.
 * Shared between the home Frame-1 BootlegDeck and `/sandboxes/bytebeat`.
 */

export type EvalFn = (t: number) => number;

export interface CompileResult {
  ok: true;
  fn: EvalFn;
}

export interface CompileError {
  ok: false;
  error: string;
}

export interface PunkPreset {
  readonly id: 'RIOT' | 'DIALUP' | 'GLITCH' | '8BIT';
  readonly formula: string;
  readonly sampleRate: number;
}

export const PUNK_BYTEBEAT_PRESETS: readonly PunkPreset[] = [
  {
    id: 'RIOT',
    formula: '((t*(t>>8|t>>9)&46&t>>8))^(t&t>>13|t>>6)',
    sampleRate: 8000,
  },
  {
    id: 'DIALUP',
    formula: '((t<<1)^((t<<1)+(t>>7)&t>>12))|t>>(4-(1^7&(t>>19)))|t>>7',
    sampleRate: 8000,
  },
  {
    id: 'GLITCH',
    formula: '(t>>6|t|t>>(t>>16))*10+((t>>11)&7)',
    sampleRate: 8000,
  },
  {
    id: '8BIT',
    formula: 't*((t>>12|t>>8)&63&t>>4)',
    sampleRate: 8000,
  },
] as const;

const MAX_FORMULA_LEN = 512;
const MAX_AST_NODES = 256;

function clampLocal(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function formatErr(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  return String(err);
}

const SAFE_MATH_FUNCS: Record<string, (...args: number[]) => number> = {
  sin: (x) => Math.sin(x),
  cos: (x) => Math.cos(x),
  tan: (x) => Math.tan(x),
  abs: (x) => Math.abs(x),
  floor: (x) => Math.floor(x),
  ceil: (x) => Math.ceil(x),
  round: (x) => Math.round(x),
  sqrt: (x) => Math.sqrt(Math.max(0, x)),
  cbrt: (x) => Math.cbrt(x),
  log: (x) => (x > 0 ? Math.log(x) : 0),
  min: (...args) => Math.min(...args),
  max: (...args) => Math.max(...args),
  pow: (a, b) => Math.pow(a, clampLocal(b, -16, 16, 1)),
  atan2: (a, b) => Math.atan2(a, b ?? 1),
  imul: (a, b) => Math.imul(a | 0, (b ?? 1) | 0),
  int: (x) => x | 0,
};

const SAFE_CONSTANTS: Record<string, number> = {
  PI: Math.PI,
  E: Math.E,
  TAU: Math.PI * 2,
};

const FORBIDDEN_IDENTIFIERS = new Set([
  'window',
  'document',
  'globalThis',
  'self',
  'global',
  'process',
  'require',
  'import',
  'export',
  'eval',
  'Function',
  'constructor',
  'prototype',
  '__proto__',
  'this',
  'new',
  'class',
  'function',
  'return',
  'while',
  'for',
  'do',
  'fetch',
  'XMLHttpRequest',
  'WebSocket',
  'localStorage',
  'sessionStorage',
  'alert',
  'prompt',
  'confirm',
]);

type TokKind = 'num' | 'id' | 'op' | 'punct' | 'eof';

interface Token {
  kind: TokKind;
  value: string;
  pos: number;
}

function tokenizeFormula(src: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const n = src.length;

  while (i < n) {
    const ch = src[i];
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      i++;
      continue;
    }

    if ((ch >= '0' && ch <= '9') || (ch === '.' && i + 1 < n && src[i + 1] >= '0' && src[i + 1] <= '9')) {
      const start = i;
      if (ch === '0' && (src[i + 1] === 'x' || src[i + 1] === 'X')) {
        i += 2;
        while (i < n && /[0-9a-fA-F]/.test(src[i])) i++;
      } else {
        while (i < n && src[i] >= '0' && src[i] <= '9') i++;
        if (i < n && src[i] === '.') {
          i++;
          while (i < n && src[i] >= '0' && src[i] <= '9') i++;
        }
      }
      tokens.push({ kind: 'num', value: src.slice(start, i), pos: start });
      continue;
    }

    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_') {
      const start = i;
      while (i < n && /[a-zA-Z0-9_]/.test(src[i])) i++;
      const id = src.slice(start, i);
      if (FORBIDDEN_IDENTIFIERS.has(id)) {
        throw new Error(`Forbidden token "${id}" at col ${start + 1}`);
      }
      tokens.push({ kind: 'id', value: id, pos: start });
      continue;
    }

    const three = src.slice(i, i + 3);
    if (three === '>>>' || three === '===' || three === '!==') {
      tokens.push({ kind: 'op', value: three, pos: i });
      i += 3;
      continue;
    }
    const two = src.slice(i, i + 2);
    if (
      two === '<<' ||
      two === '>>' ||
      two === '**' ||
      two === '&&' ||
      two === '||' ||
      two === '==' ||
      two === '!=' ||
      two === '<=' ||
      two === '>='
    ) {
      tokens.push({ kind: 'op', value: two, pos: i });
      i += 2;
      continue;
    }

    if ('+-*/%&|^~<>!?:'.includes(ch)) {
      tokens.push({ kind: 'op', value: ch, pos: i });
      i++;
      continue;
    }

    if ('(),.[]'.includes(ch)) {
      tokens.push({ kind: 'punct', value: ch, pos: i });
      i++;
      continue;
    }

    throw new Error(`Unexpected character "${ch}" at col ${i + 1}`);
  }

  tokens.push({ kind: 'eof', value: '', pos: n });
  return tokens;
}

export function compileBytebeatFormula(rawInput: string): CompileResult | CompileError {
  if (typeof rawInput !== 'string') {
    return { ok: false, error: 'Formula must be a string' };
  }
  const trimmed = rawInput.trim();
  if (trimmed.length === 0) {
    return { ok: false, error: 'Empty formula' };
  }
  if (trimmed.length > MAX_FORMULA_LEN) {
    return { ok: false, error: `Formula exceeds ${MAX_FORMULA_LEN} chars` };
  }

  let tokens: Token[];
  try {
    tokens = tokenizeFormula(trimmed);
  } catch (err) {
    return { ok: false, error: formatErr(err) };
  }

  let cursor = 0;
  let nodes = 0;

  function bumpNode(): void {
    nodes++;
    if (nodes > MAX_AST_NODES) {
      throw new Error(`Expression exceeds ${MAX_AST_NODES} AST nodes`);
    }
  }

  function peek(): Token {
    return tokens[cursor] ?? { kind: 'eof', value: '', pos: trimmed.length };
  }

  function consume(expected?: string): Token {
    const tok = peek();
    if (expected !== undefined && tok.value !== expected) {
      throw new Error(`Expected "${expected}" at col ${tok.pos + 1}, got "${tok.value || 'EOF'}"`);
    }
    cursor++;
    return tok;
  }

  function parseTernary(): EvalFn {
    const cond = parseLogicalOr();
    if (peek().value === '?') {
      consume('?');
      bumpNode();
      const thenBranch = parseTernary();
      consume(':');
      const elseBranch = parseTernary();
      return (t) => (cond(t) ? thenBranch(t) : elseBranch(t));
    }
    return cond;
  }

  function parseLogicalOr(): EvalFn {
    let left = parseLogicalAnd();
    while (peek().value === '||') {
      consume('||');
      bumpNode();
      const right = parseLogicalAnd();
      const l = left;
      left = (t) => (l(t) || right(t));
    }
    return left;
  }

  function parseLogicalAnd(): EvalFn {
    let left = parseBitOr();
    while (peek().value === '&&') {
      consume('&&');
      bumpNode();
      const right = parseBitOr();
      const l = left;
      left = (t) => (l(t) && right(t));
    }
    return left;
  }

  function parseBitOr(): EvalFn {
    let left = parseBitXor();
    while (peek().value === '|') {
      consume('|');
      bumpNode();
      const right = parseBitXor();
      const l = left;
      left = (t) => (l(t) | right(t));
    }
    return left;
  }

  function parseBitXor(): EvalFn {
    let left = parseBitAnd();
    while (peek().value === '^') {
      consume('^');
      bumpNode();
      const right = parseBitAnd();
      const l = left;
      left = (t) => (l(t) ^ right(t));
    }
    return left;
  }

  function parseBitAnd(): EvalFn {
    let left = parseEquality();
    while (peek().value === '&') {
      consume('&');
      bumpNode();
      const right = parseEquality();
      const l = left;
      left = (t) => (l(t) & right(t));
    }
    return left;
  }

  function parseEquality(): EvalFn {
    let left = parseRelational();
    while (['==', '!=', '===', '!=='].includes(peek().value)) {
      const op = consume().value;
      bumpNode();
      const right = parseRelational();
      const l = left;
      left =
        op === '==' || op === '==='
          ? (t) => (l(t) === right(t) ? 1 : 0)
          : (t) => (l(t) !== right(t) ? 1 : 0);
    }
    return left;
  }

  function parseRelational(): EvalFn {
    let left = parseShift();
    while (['<', '<=', '>', '>='].includes(peek().value)) {
      const op = consume().value;
      bumpNode();
      const right = parseShift();
      const l = left;
      if (op === '<') left = (t) => (l(t) < right(t) ? 1 : 0);
      else if (op === '<=') left = (t) => (l(t) <= right(t) ? 1 : 0);
      else if (op === '>') left = (t) => (l(t) > right(t) ? 1 : 0);
      else left = (t) => (l(t) >= right(t) ? 1 : 0);
    }
    return left;
  }

  function parseShift(): EvalFn {
    let left = parseAdditive();
    while (['<<', '>>', '>>>'].includes(peek().value)) {
      const op = consume().value;
      bumpNode();
      const right = parseAdditive();
      const l = left;
      if (op === '<<') left = (t) => (l(t) << right(t));
      else if (op === '>>') left = (t) => (l(t) >> right(t));
      else left = (t) => (l(t) >>> right(t));
    }
    return left;
  }

  function parseAdditive(): EvalFn {
    let left = parseMultiplicative();
    while (peek().value === '+' || peek().value === '-') {
      const op = consume().value;
      bumpNode();
      const right = parseMultiplicative();
      const l = left;
      left = op === '+' ? (t) => l(t) + right(t) : (t) => l(t) - right(t);
    }
    return left;
  }

  function parseMultiplicative(): EvalFn {
    let left = parsePower();
    while (peek().value === '*' || peek().value === '/' || peek().value === '%') {
      const op = consume().value;
      bumpNode();
      const right = parsePower();
      const l = left;
      if (op === '*') {
        left = (t) => l(t) * right(t);
      } else if (op === '/') {
        left = (t) => {
          const d = right(t);
          return d === 0 ? 0 : l(t) / d;
        };
      } else {
        left = (t) => {
          const d = right(t);
          return d === 0 ? 0 : l(t) % d;
        };
      }
    }
    return left;
  }

  function parsePower(): EvalFn {
    const base = parseUnary();
    if (peek().value === '**') {
      consume('**');
      bumpNode();
      const exp = parsePower();
      return (t) => Math.pow(base(t), clampLocal(exp(t), -16, 16, 1));
    }
    return base;
  }

  function parseUnary(): EvalFn {
    const v = peek().value;
    if (v === '+' || v === '-' || v === '~' || v === '!') {
      consume();
      bumpNode();
      const inner = parseUnary();
      if (v === '+') return (t) => +inner(t);
      if (v === '-') return (t) => -inner(t);
      if (v === '~') return (t) => ~inner(t);
      return (t) => (inner(t) ? 0 : 1);
    }
    return parsePrimary();
  }

  function parseCallArgs(): EvalFn[] {
    consume('(');
    const args: EvalFn[] = [];
    if (peek().value !== ')') {
      args.push(parseTernary());
      while (peek().value === ',') {
        consume(',');
        args.push(parseTernary());
        if (args.length > 4) throw new Error('Too many function arguments');
      }
    }
    consume(')');
    return args;
  }

  function parsePrimary(): EvalFn {
    const tok = peek();
    bumpNode();

    if (tok.kind === 'num') {
      consume();
      const val = Number(tok.value);
      if (!Number.isFinite(val)) throw new Error(`Invalid number "${tok.value}"`);
      return () => val;
    }

    if (tok.value === '(') {
      consume('(');
      const expr = parseTernary();
      consume(')');
      return expr;
    }

    if (tok.value === '[') {
      consume('[');
      const elems: EvalFn[] = [];
      if (peek().value !== ']') {
        elems.push(parseTernary());
        while (peek().value === ',') {
          consume(',');
          elems.push(parseTernary());
          if (elems.length > 32) throw new Error('Array literal too large');
        }
      }
      consume(']');
      consume('[');
      const idxExpr = parseTernary();
      consume(']');
      if (elems.length === 0) return () => 0;
      return (t) => {
        const rawIdx = Math.floor(idxExpr(t));
        if (!Number.isFinite(rawIdx)) return 0;
        const safeIdx = ((rawIdx % elems.length) + elems.length) % elems.length;
        return elems[safeIdx](t);
      };
    }

    if (tok.kind === 'id') {
      consume();
      if (tok.value === 't') {
        return (t) => t;
      }

      let fnName = tok.value;
      if (tok.value === 'Math') {
        consume('.');
        const member = peek();
        if (member.kind !== 'id') throw new Error(`Expected Math member at col ${member.pos + 1}`);
        consume();
        fnName = member.value;
      }

      if (Object.prototype.hasOwnProperty.call(SAFE_CONSTANTS, fnName)) {
        const c = SAFE_CONSTANTS[fnName];
        return () => c;
      }

      if (Object.prototype.hasOwnProperty.call(SAFE_MATH_FUNCS, fnName)) {
        const mathFn = SAFE_MATH_FUNCS[fnName];
        const args = parseCallArgs();
        if (args.length === 0) throw new Error(`Function "${fnName}" requires at least 1 argument`);
        if (args.length === 1) {
          const a0 = args[0];
          return (t) => mathFn(a0(t));
        }
        if (args.length === 2) {
          const a0 = args[0];
          const a1 = args[1];
          return (t) => mathFn(a0(t), a1(t));
        }
        if (fnName === 'min' || fnName === 'max') {
          if (args.length === 3) {
            const [a0, a1, a2] = args;
            return (t) => mathFn(a0(t), a1(t), a2(t));
          }
          const [a0, a1, a2, a3] = args;
          return (t) => mathFn(a0(t), a1(t), a2(t), a3(t));
        }
        throw new Error(`Function "${fnName}" accepts at most 2 arguments`);
      }

      throw new Error(`Unknown identifier "${fnName}" at col ${tok.pos + 1}`);
    }

    throw new Error(`Unexpected token "${tok.value || 'EOF'}" at col ${tok.pos + 1}`);
  }

  try {
    const compiled = parseTernary();
    if (peek().kind !== 'eof') {
      const leftover = peek();
      return { ok: false, error: `Unexpected token "${leftover.value}" at col ${leftover.pos + 1}` };
    }
    const probe0 = compiled(0);
    const probe1 = compiled(1024);
    if (typeof probe0 !== 'number' || typeof probe1 !== 'number') {
      return { ok: false, error: 'Formula must evaluate to a number' };
    }
    return { ok: true, fn: compiled };
  } catch (err) {
    return { ok: false, error: formatErr(err) };
  }
}

/**
 * Perturbs one integer literal or bitwise operator in a Bytebeat formula.
 * Guarantees the mutated string still compiles cleanly.
 */
export function mutateBytebeatFormula(source: string): string {
  const trimmed = source.trim();
  const candidates: Array<{ start: number; end: number; replace: () => string }> = [];

  const numRegex = /\b(\d{1,3})\b/g;
  let m: RegExpExecArray | null;
  while ((m = numRegex.exec(trimmed)) !== null) {
    const val = Number(m[1]);
    const start = m.index;
    const end = start + m[0].length;
    candidates.push({
      start,
      end,
      replace: () => {
        const delta = Math.random() < 0.5 ? 1 : -1;
        const next = Math.max(1, Math.min(255, val + delta * (val > 16 ? 3 : 1)));
        return String(next === val ? val + 1 : next);
      },
    });
  }

  const bitOps = ['&', '|', '^'];
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (bitOps.includes(ch) && trimmed[i - 1] !== ch && trimmed[i + 1] !== ch) {
      const start = i;
      candidates.push({
        start,
        end: start + 1,
        replace: () => {
          const alts = bitOps.filter((o) => o !== ch);
          return alts[Math.floor(Math.random() * alts.length)];
        },
      });
    }
  }

  for (let attempt = 0; attempt < 6 && candidates.length > 0; attempt++) {
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    const mutated = trimmed.slice(0, pick.start) + pick.replace() + trimmed.slice(pick.end);
    if (mutated !== trimmed && compileBytebeatFormula(mutated).ok) {
      return mutated;
    }
  }

  const fallback = PUNK_BYTEBEAT_PRESETS[Math.floor(Math.random() * PUNK_BYTEBEAT_PRESETS.length)].formula;
  return fallback === trimmed ? `(${trimmed})^(t>>7)` : fallback;
}

/**
 * Encode a Bytebeat formula into a `#bb=<base64url>` hash fragment.
 */
export function encodeFormulaHash(formula: string): string {
  const bytes = new TextEncoder().encode(formula.trim());
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  return `#bb=${b64}`;
}

/**
 * Decode a `#bb=<base64url>` hash fragment and validate it compiles safely.
 */
export function decodeFormulaHash(hash: string): string | null {
  if (!hash || !hash.includes('bb=')) return null;
  const match = hash.match(/bb=([A-Za-z0-9_-]+)/);
  if (!match || match[1].length > 1024) return null;
  try {
    let b64 = match[1].replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const formula = new TextDecoder().decode(bytes).trim();
    if (!formula || formula.length > MAX_FORMULA_LEN) return null;
    const compiled = compileBytebeatFormula(formula);
    return compiled.ok ? formula : null;
  } catch {
    return null;
  }
}
