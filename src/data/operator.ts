/**
 * Operator record, derived from this machine's build logs.
 *
 * Every figure below is reproducible from the repository:
 *   - commits / dates      -> `git log`
 *   - activity entries     -> `.mimori/activity.jsonl`
 *   - role directories     -> `.agents/`
 *   - review artifacts     -> `reviews/`
 *   - line counts          -> `wc -l`
 *
 * Do not round, inflate, or hand-edit these. The page built on top of them
 * claims its numbers are checkable; an unverifiable figure here makes the
 * whole record dishonest.
 */

export interface OperatorStat {
  value: string;
  label: { tr: string; en: string };
  detail?: { tr: string; en: string };
}

export interface OperatorFact {
  index: string;
  title: { tr: string; en: string };
  body: { tr: string; en: string };
}

export interface OperatorCopy {
  badge: string;
  title: string;
  lede: string;
  statsTitle: string;
  factsTitle: string;
  ledgerTitle: string;
  retractionTitle: string;
  retraction: string[];
  deployTitle: string;
  deploy: string[];
  provenance: string;
}

export const OPERATOR_STATS: OperatorStat[] = [
  {
    value: "20",
    label: { tr: "GÜN", en: "DAYS" },
    detail: {
      tr: "23 Ağustos – 11 Eylül (uçlar dahil) · 12 aktif gün",
      en: "Aug 23 – Sep 11 inclusive · 12 active days",
    },
  },
  {
    value: "141",
    label: { tr: "COMMIT", en: "COMMITS" },
    detail: {
      tr: "67 feat · 39 fix · 7 refactor · 6 test",
      en: "67 feat · 39 fix · 7 refactor · 6 test",
    },
  },
  {
    value: "253",
    label: { tr: "AJAN FAALİYETİ", en: "AGENT ACTIVITY ENTRIES" },
    detail: {
      tr: "206 benzersiz dosya · 819 dokunuş",
      en: "206 distinct files · 819 touches",
    },
  },
  {
    value: "87",
    label: { tr: "GECE KAYDI", en: "NIGHT ENTRIES" },
    detail: {
      tr: "00:00–06:00 arası · toplamın üçte biri, 43/141 commit",
      en: "logged 00:00–06:00 · a third of the total, 43/141 commits",
    },
  },
  {
    value: "4",
    label: { tr: "KOŞUM ORTAMI", en: "HARNESSES" },
    detail: {
      tr: "Antigravity · Claude Code · pi · OpenCode",
      en: "Antigravity · Claude Code · pi · OpenCode",
    },
  },
  {
    value: "13",
    label: { tr: "MODEL KİMLİĞİ", en: "MODEL IDENTITIES" },
    detail: { tr: "2'si yerleşik ajan", en: "2 marked residential" },
  },
  {
    value: "39",
    label: { tr: "TEST BATARYASI", en: "TEST BATTERIES" },
    detail: {
      tr: "9.188 satır doğrulama kodu",
      en: "9,188 lines of verification code",
    },
  },
  {
    value: "63.426",
    label: { tr: "SATIR KAYNAK", en: "LINES OF SOURCE" },
    detail: {
      tr: "124 Astro · 55 TypeScript · 70 Markdown",
      en: "124 Astro · 55 TypeScript · 70 Markdown",
    },
  },
];

export const OPERATOR_FACTS: OperatorFact[] = [
  {
    index: "01",
    title: { tr: "İŞ BÖLÜMÜ", en: "DIVISION OF LABOUR" },
    body: {
      tr: "Bu depo işi tek bir asistana sırayla vermedi. `orchestrator`, `survey_explorer`, `implementer`, `reviewer`, `challenger`, `sentinel` ve `auditor` — 21 rol dizini altında dağıtılmış bir ekip çalıştı. Her işçi raporunu diske yazdı, sohbete değil. `reviews/` altında 27 denetim izi duruyor.",
      en: "This repository did not hand work to one assistant in sequence. A team ran distributed across 21 role directories — `orchestrator`, `survey_explorer`, `implementer`, `reviewer`, `challenger`, `sentinel` and `auditor`. Every worker wrote its report to disk, never to chat. 27 audit traces remain under `reviews/`.",
    },
  },
  {
    index: "02",
    title: { tr: "KANIT KAPISI", en: "THE EVIDENCE GATE" },
    body: {
      tr: "39 test bataryası, 9.188 satır doğrulama kodu. Kapı `node tests/verify-build.mjs`; çıkış kodu 0 olmak zorunda. 124'ten fazla statik rota, derlenmiş HTML, terminal sanal dosya sistemi ve istemci paketi her seferinde yeniden denetlenir.",
      en: "39 test batteries, 9,188 lines of verification code. The gate is `node tests/verify-build.mjs`, and it must exit 0. 124+ static routes, the compiled HTML, the terminal's virtual file system and the client bundle are re-audited every run.",
    },
  },
  {
    index: "03",
    title: { tr: "ÇALIŞMA SAATİ", en: "WORKING HOURS" },
    body: {
      tr: "En yoğun gün 25 Ağustos: 106 ajan faaliyeti ve 47 commit. Faaliyetin 87'si gece 00:00–06:00 arasında kaydedildi. Site operatör uyurken inşa edildi.",
      en: "The heaviest day was August 25: 106 agent entries and 47 commits. 87 entries were logged between 00:00 and 06:00. The site was largely built while the operator slept.",
    },
  },
];

export const OPERATOR_COPY: Record<"tr" | "en", OperatorCopy> = {
  tr: {
    badge: "OPERATÖR.DOSYASI // [06]",
    title: "OPERATÖR // ATÖLYE KAYDI",
    lede: "Bu bir portfolyo değil. Bir kayıt.",
    statsTitle: "ÖLÇÜLEN KAYIT",
    factsTitle: "ÇALIŞMA BİÇİMİ",
    ledgerTitle: "// HATA KAYDI",
    retractionTitle: "GERİ ÇEKİLEN İDDİA — ADR-005",
    retraction: [
      'Token mekanizması ilk yazıldığında "kurcalanamaz" ve "matematik kanıtı garanti eder" dedi. İkisi de yanlıştı.',
      "İmzalama anahtarı istemci paketinin içinden çıkarıldı ve keyfi bir tarih için geçerli token üretildi; doğrulayıcı kabul etti. Tarayıcının doğrulayabildiği her şeyi kullanıcı da üretebilir.",
      "Test kapısı neden kaçırdı? Düz metin sabiti arıyordu, oysa sır XOR ile kodlanmıştı — dolayısıyla o iddia güvenli bir uygulamada da birebir aynı şekilde geçerdi. Hiçbir zaman başarısız olamayacak bir test, test değildir.",
      'İddia geri çekildi. Mekanizma artık "kendi bildirimine dayalı, kurcalama izli" olarak tanımlı. Sunucu tarafı imzalama sıfır-eylem dağıtımını bozacağı için yanlış bir garanti yerine dürüstlük seçildi.',
    ],
    deployTitle: "DAĞITIM",
    deploy: [
      "GitHub Actions yok. Derleme yerelde yapılır, önceden üretilen `dist` doğrudan `gh-pages` dalına aktarılır. Sıfır CI dakikası, yaklaşık 3 saniyede yayın.",
      "Alan adı tek bir dosyada (`site.config.json`) durur. Bu sayfadaki her sayı `git log`, `.mimori/activity.jsonl`, `.agents/` ve `wc -l` çıktısından gelir.",
    ],
    provenance:
      "Bu sayfadaki rakamlar elle yazılmadı; depodaki kayıtlardan türetildi.",
  },
  en: {
    badge: "OPERATOR.FILE // [06]",
    title: "OPERATOR // WORKSHOP RECORD",
    lede: "This is not a portfolio. It is a record.",
    statsTitle: "THE MEASURED RECORD",
    factsTitle: "HOW THE WORK WAS DONE",
    ledgerTitle: "// ERROR LEDGER",
    retractionTitle: "RETRACTED CLAIM — ADR-005",
    retraction: [
      'The token mechanism originally claimed it was "tamper-proof" and that "mathematics guarantees proof authenticity". Both claims were false.',
      "The signing key was recovered from the shipped client bundle and used to mint a token for an arbitrary future date; the verifier accepted it. Anything the browser can verify, the user can forge.",
      "Why did the test gate miss it? It grepped for a plaintext constant, but the secret was XOR-encoded — so the assertion would have passed identically on a secure implementation. A test that can never fail is not a test.",
      'The claim was retracted. The mechanism is now documented as "self-reported, tamper-evident". Genuine verification needs server-side signing, which would break the zero-action deploy, so honesty was chosen over a false guarantee.',
    ],
    deployTitle: "DEPLOYMENT",
    deploy: [
      "No GitHub Actions. The build runs locally and the pre-built `dist` is pushed straight to the `gh-pages` branch. Zero CI minutes, publish in roughly 3 seconds.",
      "The domain lives in one file (`site.config.json`). Every number on this page is derived from `git log`, `.mimori/activity.jsonl`, `.agents/` and `wc -l`.",
    ],
    provenance:
      "The figures on this page were not written by hand; they are derived from the repository's own records.",
  },
};
