/**
 * Pure theme resolution. Serialised verbatim into the inline <head> script
 * (BaseLayout) so the pre-paint choice and the runtime share one definition.
 * Must stay self-contained: no imports, no closures.
 *
 * Order: ?theme= (view only) > saved choice > fallback. Unknown ids are ignored.
 */
export function resolveTheme(
  param: string | null,
  stored: string | null,
  ids: readonly string[],
  fallback: string,
): string {
  if (param !== null && ids.indexOf(param) !== -1) return param;
  if (stored !== null && ids.indexOf(stored) !== -1) return stored;
  return fallback;
}
