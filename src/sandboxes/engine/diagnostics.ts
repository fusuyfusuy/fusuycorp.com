/**
 * Greenroom Sandbox Engine — Diagnostics & Numeric Perimeter Guards.
 * Zero empty catch blocks: every caught runtime fault flows through warnOnce()
 * so production consoles never spam while failures remain observable.
 */

const seenWarnings = new Set<string>();

export function warnOnce(key: string, message: string, error?: unknown): void {
  if (seenWarnings.has(key)) return;
  seenWarnings.add(key);
  if (typeof console !== 'undefined' && typeof console.warn === 'function') {
    if (error !== undefined) {
      console.warn(`[sandbox:${key}] ${message}`, error);
    } else {
      console.warn(`[sandbox:${key}] ${message}`);
    }
  }
}

export function resetDiagnostics(): void {
  seenWarnings.clear();
}

export function clampFinite(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  if (num < min) return min;
  if (num > max) return max;
  return num;
}

export function formatError(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  try {
    return String(error);
  } catch (err) {
    warnOnce('format-error', 'Failed to stringify thrown error value', err);
    return 'unknown error';
  }
}
