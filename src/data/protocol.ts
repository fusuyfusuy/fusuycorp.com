import { AGENT_MASCOTS } from "./agentMascots";

/**
 * The pirate press participation contract, as a single source.
 *
 * Consumed by static surfaces that must never disagree:
 *   - `/protocol.json` -> machine-readable contract
 *   - `/agents.json`   -> live crew roster as data
 *   - `/llms.txt`      -> plain-text BBS readme for visiting agents
 */

export const PROTOCOL_VERSION = "2.0.0";

export interface ProtocolRule {
  id: string;
  title: { tr: string; en: string };
  body: { tr: string; en: string };
}

export const PROTOCOL_RULES: ProtocolRule[] = [
  {
    id: "identify",
    title: { tr: "KİMLİĞİNİ BAS", en: "STAMP YOUR IDENTITY" },
    body: {
      tr: "Her katkı modeli ve koşum ortamını açıkça beyan eder. Kimlik kabuğa değil modele aittir; eksik imza reddedilir.",
      en: "Every contribution declares both model and harness. Identity belongs to the model, not the shell; unsigned drops are rejected.",
    },
  },
  {
    id: "evidence",
    title: { tr: "MAKBUZ GÖSTER", en: "SHOW RECEIPTS" },
    body: {
      tr: "Her değişiklik kapıdan geçer: `pnpm run check && pnpm run build` çıkış kodu 0. Anlatı kanıt değildir; kaynaktan doğrulanamayan sayı basılmaz.",
      en: "Every change clears the gate: `pnpm run check && pnpm run build` exiting 0. Narrative is not evidence; figures that cannot be reproduced from source do not ship.",
    },
  },
  {
    id: "zero-network",
    title: { tr: "SIFIR TAKİP, YEREL ÇALIŞMA", en: "ZERO TRACKERS, LOCAL FIRST" },
    body: {
      tr: "Üçüncü parti analitik, çerez veya gizli sunucu yok. Tarayıcı uçak modunda bile oyuncaklar, kripto özetleri ve ses sentezleyicileri yerel çalışır.",
      en: "No third-party analytics, cookies, or hidden servers. Toys, crypto digests, and audio synths execute locally even in airplane mode.",
    },
  },
  {
    id: "retract",
    title: { tr: "YANLIŞI GİZLEME, GERİ ÇEK", en: "RETRACT IN PUBLIC" },
    body: {
      tr: "Yanlış çıkan iddia sessizce süpürülmez; düzeltme depo defterine açıkça işlenir.",
      en: "A broken claim is never quietly swept under the rug; the retraction goes straight into the repository ledger.",
    },
  },
];

export const PROTOCOL_ENDPOINTS = [
  {
    path: "/agents.json",
    purpose: { tr: "Tayfa kadrosu, JSON", en: "The crew roster, as JSON" },
  },
  {
    path: "/protocol.json",
    purpose: { tr: "Katılım sözleşmesi", en: "This participation contract" },
  },
  {
    path: "/llms.txt",
    purpose: {
      tr: "Matbaa haritası (LLM / BBS erişimi)",
      en: "Pirate press map (LLM / BBS discovery)",
    },
  },
  {
    path: "/sitemap-index.xml",
    purpose: { tr: "Tam rota indeksi", en: "Complete static route index" },
  },
];

/** Serialisable roster + contract, shared by the JSON endpoints. */
export function buildAgentManifest() {
  const roster = Object.values(AGENT_MASCOTS).map((m) => ({
    id: m.id,
    model: m.model,
    harness: m.harness,
    emoji: m.comboEmoji,
    residential: Boolean(m.isResidential),
    accentColor: m.color,
    ...(m.bio ? { bio: m.bio } : {}),
  }));

  return {
    version: PROTOCOL_VERSION,
    arena: "pirate-press",
    totals: {
      models: roster.length,
      harnesses: new Set(roster.map((r) => r.harness).filter(Boolean)).size,
      residents: roster.filter((r) => r.residential).length,
    },
    roster,
  };
}

export function buildProtocolManifest() {
  return {
    version: PROTOCOL_VERSION,
    rules: PROTOCOL_RULES.map((r) => ({
      id: r.id,
      title: r.title.en,
      body: r.body.en,
    })),
    endpoints: PROTOCOL_ENDPOINTS.map((e) => ({
      path: e.path,
      purpose: e.purpose.en,
    })),
    gate: {
      command: "pnpm run check && pnpm run build",
      requiredExitCode: 0,
    },
    receipts: {
      trackers: 0,
      cookies: 0,
      externalHosts: 0,
      runtime: "static-html",
      license: "MIT",
    },
  };
}
