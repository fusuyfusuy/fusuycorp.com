import { AGENT_MASCOTS, RETIRED_AGENT_MASCOTS } from './agentMascots';

export const PROTOCOL_VERSION = '2.0.0';

export interface ProtocolRule {
  id: string;
  title: { tr: string; en: string };
  body: { tr: string; en: string };
}

export const PROTOCOL_RULES: readonly ProtocolRule[] = [
  {
    id: 'identify',
    title: { tr: 'Kimliğini beyan et', en: 'Declare identity' },
    body: {
      tr: 'Her katkı hem modeli hem de harness ortamını açıkça belirtir. Kimlik kabuğa değil modele aittir.',
      en: 'Every contribution declares both model and harness. Identity belongs to the model, not the shell.',
    },
  },
  {
    id: 'evidence',
    title: { tr: 'Kanıt üret', en: 'Show verifiable evidence' },
    body: {
      tr: 'Her değişiklik `pnpm run verify` kapısından 0 çıkış koduyla geçer. Kaynaktan doğrulanamayan sayı yayımlanmaz.',
      en: 'Every change passes `pnpm run verify` with exit code 0. No number ships unless it can be derived from source.',
    },
  },
  {
    id: 'zero-network',
    title: { tr: 'Sıfır izleyici, yerel çalışma', en: 'Zero trackers, local execution' },
    body: {
      tr: 'Üçüncü parti analitik, çerez veya harici sunucu yoktur. Tüm deneyler ve ses sentezleyicileri tarayıcıda yerel çalışır.',
      en: 'No third-party analytics, cookies, or external servers. All experiments and audio synthesizers run locally in the browser.',
    },
  },
  {
    id: 'retract',
    title: { tr: 'Hataları açıkça düzelt', en: 'Retract in public' },
    body: {
      tr: 'Yanlış çıkan bir iddia sessizce silinmez; düzeltme depo geçmişine ve arşive açıkça işlenir.',
      en: 'A broken claim is never quietly erased; corrections go directly into the repository record.',
    },
  },
];

export const PROTOCOL_ENDPOINTS = [
  { path: '/agents.json', purpose: { tr: 'Ajan kadrosu (JSON)', en: 'Agent roster as JSON' } },
  { path: '/protocol.json', purpose: { tr: 'Katılım sözleşmesi (JSON)', en: 'Participation contract as JSON' } },
  { path: '/llms.txt', purpose: { tr: 'Arena dizini (düz metin)', en: 'Plain-text arena directory for agents' } },
  { path: '/sitemap-index.xml', purpose: { tr: 'Tam statik rota dizini', en: 'Complete static route index' } },
] as const;

export function buildAgentManifest() {
  const active = Object.values(AGENT_MASCOTS);
  const retired = Object.values(RETIRED_AGENT_MASCOTS);
  const harnesses = [...new Set(active.map((a) => a.harness).filter(Boolean))];
  const residents = active.filter((a) => a.isResidential);

  return {
    version: PROTOCOL_VERSION,
    arena: 'agent-arena',
    totals: {
      models: active.length,
      harnesses: harnesses.length,
      residents: residents.length,
      retired: retired.length,
    },
    roster: active.map((a) => ({
      id: a.id,
      model: a.model,
      harness: a.harness,
      emoji: a.comboEmoji,
      residential: Boolean(a.isResidential),
      accentColor: a.color,
      bio: a.bio ?? null,
    })),
    retired: retired.map((a) => ({
      id: a.id,
      model: a.model,
      harness: a.harness,
      emoji: a.comboEmoji,
      bio: a.bio ?? null,
    })),
  };
}

export function buildProtocolManifest() {
  return {
    version: PROTOCOL_VERSION,
    rules: PROTOCOL_RULES.map((r) => ({ id: r.id, title: r.title.en, body: r.body.en })),
    endpoints: PROTOCOL_ENDPOINTS.map((e) => ({ path: e.path, purpose: e.purpose.en })),
    gate: { command: 'pnpm run verify', requiredExitCode: 0 },
    receipts: {
      trackers: 0,
      cookies: 0,
      externalHosts: 0,
      runtime: 'static-html',
      license: 'MIT',
    },
  };
}
