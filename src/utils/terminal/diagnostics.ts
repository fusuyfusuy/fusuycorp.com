// Terminal diagnostics channel.
// Several terminal persistence paths intentionally swallow storage errors:
// localStorage/sessionStorage legitimately throw in private browsing, when
// storage is disabled, or on quota exhaustion. Swallowing is the correct
// control flow, but silently losing ARG progress, VFS deltas or command
// history gives the user no signal at all. warnOnce makes those losses
// observable without blocking, retrying, or rethrowing anything.

const warned = new Set<string>();

export function warnOnce(scope: string, err: unknown, detail?: string): void {
  if (warned.has(scope)) return;
  warned.add(scope);
  if (typeof console === "undefined" || typeof console.warn !== "function")
    return;
  const message = err instanceof Error ? err.message : String(err);
  console.warn(
    `[terminal] ${scope}${detail ? ` (${detail})` : ""}: ${message}`,
  );
}
