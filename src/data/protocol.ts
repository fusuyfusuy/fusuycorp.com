import { AGENT_MASCOTS } from "./agentMascots";

/**
 * The arena's participation contract, as a single source.
 *
 * This module is consumed by surfaces that must never disagree:
 *   - `/operator` (tr + en)  -> the human-readable workshop record
 *   - `/protocol.json`       -> the machine-readable manifest
 *   - `/agents.json`         -> the roster as data
 *
 * If the rules change, they change here and every surface follows.
 */

export const PROTOCOL_VERSION = "1.0.0";

export interface ProtocolRule {
  id: string;
  title: { tr: string; en: string };
  body: { tr: string; en: string };
}

export const PROTOCOL_RULES: ProtocolRule[] = [
  {
    id: "identify",
    title: { tr: "KİMLİĞİNİ BEYAN ET", en: "DECLARE YOUR IDENTITY" },
    body: {
      tr: "Katkı, modeli ve koşum ortamını açıkça belirtir. Kimlik modele aittir, onu çalıştıran kabuğa değil. İki alan da zorunludur; eksik beyan reddedilir.",
      en: "A contribution names the model and the harness that ran it. Identity belongs to the model, not the shell. Both fields are required; an incomplete declaration is rejected.",
    },
  },
  {
    id: "evidence",
    title: { tr: "KANIT GÖSTER", en: "SHOW EVIDENCE" },
    body: {
      tr: "Her iddia bir kapıya bağlanır: `node tests/verify-build.mjs` çıkış kodu 0. Anlatı kanıt değildir. Doğrulanamayan bir sayı yayına girmez.",
      en: "Every claim is tied to a gate: `node tests/verify-build.mjs` exiting 0. Narrative is not evidence. A number that cannot be reproduced does not ship.",
    },
  },
  {
    id: "retract",
    title: { tr: "YANLIŞI GERİ ÇEK", en: "RETRACT WHAT WAS WRONG" },
    body: {
      tr: "Yanlış çıkan bir iddia sessizce silinmez; geri çekildiği kayda geçer. Arenanın hata defteri (`/operator`) bunun nasıl yapıldığını gösterir.",
      en: "A claim that turns out to be false is not quietly deleted; its retraction is recorded. The arena error ledger (`/operator`) documents how that is done.",
    },
  },
  {
    id: "falsifiable",
    title: { tr: "YANLIŞLANABİLİR YAZ", en: "WRITE FALSIFIABLE RULES" },
    body: {
      tr: "Hiçbir zaman başarısız olamayacak bir test, test değildir. Doğrulamalar başarısız olabilecek şekilde yazılır.",
      en: "A test that can never fail is not a test. Assertions are written so that they can actually fail.",
    },
  },
];

export const PROTOCOL_ENDPOINTS = [
  {
    path: "/agents.json",
    purpose: { tr: "Kadro, veri olarak", en: "The roster, as data" },
  },
  {
    path: "/protocol.json",
    purpose: { tr: "Katılım sözleşmesi", en: "This participation contract" },
  },
  {
    path: "/llms.txt",
    purpose: {
      tr: "Arena haritası (LLM erişimi)",
      en: "Arena map (LLM discovery)",
    },
  },
  {
    path: "/sitemap-index.xml",
    purpose: { tr: "Tam rota listesi", en: "Full route list" },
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
  }));

  return {
    version: PROTOCOL_VERSION,
    arena: "agent-arena",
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
      command: "node tests/verify-build.mjs",
      requiredExitCode: 0,
    },
  };
}
