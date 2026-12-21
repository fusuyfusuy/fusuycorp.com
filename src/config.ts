import raw from "../site.config.json" with { type: "json" };

export interface SiteConfig {
  /** Bare hostname, used for the CNAME file and host comparisons. */
  domain: string;
  /** Full scheme + host, used for canonical URLs, sitemap, RSS and JSON-LD. */
  origin: string;
  /** Human-facing venue name. */
  name: string;
  /** Public source repository URL. */
  repository: string;
}

/**
 * Single source of truth for this deployment's identity.
 *
 * The `with { type: 'json' }` attribute is required, not stylistic: this module
 * is loaded by Vite (Astro build), by bare Node ESM (`tests/verify-build.mjs`
 * imports `src/utils/terminal/vfs.ts` directly), and by the browser bundle via
 * the terminal overlay. Node rejects a JSON import without the attribute, and
 * `node:fs` would leak into the client bundle, so the import attribute is the
 * one mechanism all three runtimes accept.
 *
 * Every canonical URL, RSS link, JSON-LD `@id`, robots sitemap line and the
 * `dist/CNAME` artifact derives from here. To move the venue to a new domain,
 * edit `site.config.json` — nothing else in the tree should carry the host.
 */
export const SITE: SiteConfig = raw as SiteConfig;
