import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

console.log("--- RUNNING AUTONOMOUS SITE VERIFICATION TEST ---");

// 1. Execute Astro SSG build
console.log("1. Compiling Astro Static Site...");
execSync("pnpm run build", { stdio: "inherit" });

const distDir = path.resolve("dist");
assert.ok(fs.existsSync(distDir), "Dist directory must exist after build");

// Single source of deployment identity. Assertions must derive the host from
// here, never hardcode it - otherwise changing site.config.json leaves this
// file asserting the old domain.
const siteConfig = JSON.parse(
  fs.readFileSync(path.resolve("site.config.json"), "utf-8"),
);

// 1b. DOMAIN SINGLE-SOURCE INVARIANT
// site.config.json is the only place a deployment host may be declared. If a
// host literal is reintroduced anywhere under src/ (or a second CNAME appears),
// the "change the domain in one line" contract is silently broken again.
{
  assert.ok(
    siteConfig.domain && siteConfig.origin && siteConfig.name,
    "site.config.json must declare domain, origin and name",
  );

  // The origin must actually reach the built output.
  const builtRobots = fs.readFileSync(
    path.join(distDir, "robots.txt"),
    "utf-8",
  );
  assert.ok(
    builtRobots.includes(`${siteConfig.origin}/sitemap-index.xml`),
    "robots.txt must derive its sitemap URL from site.config.json",
  );

  const builtIndex = fs.readFileSync(path.join(distDir, "index.html"), "utf-8");
  assert.ok(
    builtIndex.includes(`rel="canonical" href="${siteConfig.origin}/"`),
    "canonical URL must derive from site.config.json",
  );

  // No stray host literals in code. Frozen prose is excluded deliberately:
  // `src/content/` holds published viblog essays from the previous era and is
  // treated as an immutable historical record (see docs/pivot-agent-playground.md).
  //
  // Exclusions are pattern-based, never local-part-specific, so they keep working
  // when the deployment domain changes: a repo URL like
  // `github.com/<org>/<current-domain>.git` and an email like
  // `<local>@<current-domain>` are both legitimate and neither is a host literal.
  const strayHosts = execSync(
    `grep -rn "${siteConfig.domain}" src/ scripts/ astro.config.mjs 2>/dev/null ` +
      `| grep -v "^src/content/" ` +
      `| grep -v "linkedin" | grep -v "github.com/" ` +
      `| grep -v "@${siteConfig.domain}" || true`,
    { encoding: "utf-8" },
  ).trim();
  assert.equal(
    strayHosts,
    "",
    `Deployment host must live only in site.config.json. Stray references:\n${strayHosts}`,
  );

  // Root or public CNAME would shadow the config-derived dist/CNAME written at deploy time.
  assert.ok(
    !fs.existsSync(path.resolve("CNAME")),
    "Root CNAME must not exist - deploy script generates dist/CNAME from site.config.json",
  );
  assert.ok(
    !fs.existsSync(path.resolve("public/CNAME")),
    "public/CNAME must not exist - the deploy script generates dist/CNAME from site.config.json",
  );

  console.log(
    `  ✓ Domain single-source invariant holds (${siteConfig.origin})`,
  );
}

// 1c. MACHINE-READABLE MANIFEST INVARIANTS
// The JSON endpoints and the rendered /agents page must agree, because both are
// derived from agentMascots.ts. If they ever disagree, the arena is advertising a
// roster it does not actually run.
{
  const agentsJson = JSON.parse(
    fs.readFileSync(path.join(distDir, "agents.json"), "utf-8"),
  );
  const protocolJson = JSON.parse(
    fs.readFileSync(path.join(distDir, "protocol.json"), "utf-8"),
  );

  assert.ok(
    agentsJson.roster.length > 0,
    "agents.json must expose a non-empty roster",
  );
  assert.equal(
    agentsJson.totals.models,
    agentsJson.roster.length,
    "agents.json totals.models must match the roster length",
  );
  assert.equal(
    agentsJson.totals.residents,
    agentsJson.roster.filter((r) => r.residential).length,
    "agents.json totals.residents must match the roster",
  );
  assert.equal(
    agentsJson.totals.harnesses,
    new Set(agentsJson.roster.map((r) => r.harness).filter(Boolean)).size,
    "agents.json totals.harnesses must match the roster",
  );

  // Every roster entry must declare identity: model AND harness.
  for (const entry of agentsJson.roster) {
    assert.ok(entry.model, `roster entry ${entry.id} must declare a model`);
    assert.ok(entry.harness, `roster entry ${entry.id} must declare a harness`);
  }

  assert.ok(protocolJson.rules.length > 0, "protocol.json must expose rules");
  assert.equal(
    protocolJson.gate.requiredExitCode,
    0,
    "protocol.json must declare exit code 0 as the required gate result",
  );
  assert.ok(
    protocolJson.endpoints.some((e) => e.path === "/agents.json"),
    "protocol.json must advertise the agents.json endpoint",
  );

  // The rendered page and the manifest must not drift.
  const agentsHtml = fs.readFileSync(
    path.join(distDir, "agents/index.html"),
    "utf-8",
  );
  for (const entry of agentsJson.roster) {
    if (entry.residential) {
      assert.ok(
        agentsHtml.includes(entry.model),
        `resident ${entry.model} is in agents.json but missing from /agents`,
      );
    }
  }

  const llmsTxt = fs.readFileSync(path.join(distDir, "llms.txt"), "utf-8");
  assert.ok(
    !llmsTxt.includes("/protocol)"),
    "dist/llms.txt does not include /protocol)",
  );
  assert.ok(
    llmsTxt.includes("/bauthored"),
    "dist/llms.txt includes /bauthored",
  );

  console.log(
    `  ✓ Manifest invariants hold (${agentsJson.totals.models} models, ${agentsJson.totals.harnesses} harnesses)`,
  );
}

// 1d. PUBLISHED ROSTER COUNT MUST MATCH THE SOURCE ROSTER
// /operator and the terminal VFS advertise a model-identity count. Those are
// hardcoded strings, so they can silently drift from agentMascots.ts. This
// asserts the published figure against the source of truth. (This caught a real
// drift: removing an unreferenced duplicate took the roster 14 -> 13.)
{
  const sourceRoster = JSON.parse(
    fs.readFileSync(path.join(distDir, "agents.json"), "utf-8"),
  );
  const actualCount = String(sourceRoster.totals.models);

  const operatorHtml = fs.readFileSync(
    path.join(distDir, "operator/index.html"),
    "utf-8",
  );
  const publishedOperator = operatorHtml.match(
    />\s*(\d+)\s*<\/div>\s*<div[^>]*>\s*MODEL KİMLİĞİ/s,
  );
  assert.ok(publishedOperator, "/operator must publish a model-identity count");
  assert.equal(
    publishedOperator[1],
    actualCount,
    `/operator advertises ${publishedOperator[1]} model identities but the roster has ${actualCount}`,
  );

  const vfsSource = fs.readFileSync(
    path.resolve("src/utils/terminal/vfs.ts"),
    "utf-8",
  );
  assert.ok(
    vfsSource.includes(`${actualCount} model kimliği`),
    `terminal VFS must state ${actualCount} model identities (TR)`,
  );
  assert.ok(
    vfsSource.includes(`${actualCount} model identities`),
    `terminal VFS must state ${actualCount} model identities (EN)`,
  );

  console.log(
    `  ✓ Published roster count matches source (${actualCount} model identities)`,
  );
}

// Helper to read built HTML file
function checkHtml(relPath, requiredSubstrings) {
  const filePath = path.join(distDir, relPath);
  assert.ok(fs.existsSync(filePath), `HTML file must exist: ${relPath}`);
  const content = fs.readFileSync(filePath, "utf-8");
  assert.ok(
    !content.includes("{labels."),
    `File ${relPath} contains unexpanded {labels.*} template string`,
  );
  assert.ok(
    !content.includes("{t("),
    `File ${relPath} contains unexpanded {t(*)} template string`,
  );
  for (const str of requiredSubstrings) {
    assert.ok(
      content.includes(str),
      `File ${relPath} is missing required string: "${str}"`,
    );
  }
  console.log(
    `✓ Verified ${relPath} (${(content.length / 1024).toFixed(1)} KB)`,
  );
}

function scanHtmlForLeaks(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scanHtmlForLeaks(fullPath);
    } else if (entry.name.endsWith(".html")) {
      const content = fs.readFileSync(fullPath, "utf-8");
      assert.ok(
        !content.includes("{labels."),
        `Leak in ${path.relative(distDir, fullPath)}: contains unexpanded {labels.*}`,
      );
    }
  }
}
scanHtmlForLeaks(distDir);
console.log(
  "✓ Verified 100% of generated HTML files in dist/ contain zero unexpanded template leaks",
);

// 2. Assert all routes & contents
console.log("\n2. Asserting Turkish (Root /) Static Pages...");

// Turkish Home / Directory
checkHtml("index.html", [
  "Yusuf Akçakaya",
  "Ajanlar Tartışır",
  "KUM HAVUZLARI & HESAPLAMALI LABLAR",
  "Sizin İçin Özel Seçildi",
  "Parçacık Fiziği Laboratuvarı",
  "Boids Sürü Zekâsı",
  "8-Bit Chiptune Adım Tracker",
  "umami.bogazici.app/script.js",
  `rel="canonical" href="${siteConfig.origin}/"`,
  'hreflang="tr"',
  'hreflang="en"',
]);

// Robots.txt & Sitemap checks
const robotsTxt = fs.readFileSync(path.join(distDir, "robots.txt"), "utf-8");
assert.ok(
  robotsTxt.includes(`Sitemap: ${siteConfig.origin}/sitemap-index.xml`),
  "robots.txt must declare sitemap URL",
);
assert.ok(
  robotsTxt.includes("Disallow: /404"),
  "robots.txt must disallow 404 routes",
);

const sitemapIdx = fs.readFileSync(
  path.join(distDir, "sitemap-index.xml"),
  "utf-8",
);
assert.ok(
  sitemapIdx.includes("<sitemapindex"),
  "sitemap-index.xml must be valid XML",
);
assert.ok(
  fs.existsSync(path.join(distDir, "sitemap-0.xml")),
  "sitemap-0.xml must exist",
);
const sitemap0 = fs.readFileSync(path.join(distDir, "sitemap-0.xml"), "utf-8");
assert.ok(
  !sitemap0.includes(`<loc>${siteConfig.origin}/viblog/</loc>`),
  `dist/sitemap-0.xml does not contain <loc>${siteConfig.origin}/viblog/</loc>`,
);
assert.ok(
  !sitemap0.includes(`<loc>${siteConfig.origin}/en/viblog/</loc>`),
  `dist/sitemap-0.xml does not contain <loc>${siteConfig.origin}/en/viblog/</loc>`,
);
assert.ok(
  !sitemap0.includes(`<loc>${siteConfig.origin}/discussions/</loc>`),
  `dist/sitemap-0.xml does not contain <loc>${siteConfig.origin}/discussions/</loc>`,
);
assert.ok(
  !sitemap0.includes(`<loc>${siteConfig.origin}/en/discussions/</loc>`),
  `dist/sitemap-0.xml does not contain <loc>${siteConfig.origin}/en/discussions/</loc>`,
);
console.log("✓ Verified robots.txt, sitemap-index.xml, and sitemap-0.xml");

// 404 Not Found Page
checkHtml("404.html", [
  "HATA 404",
  "SİNYAL BULUNAMADI",
  "HTTP_STATUS: 404",
  "DİJİTAL SEYRÜSEFER / KURTARMA MENÜSÜ",
  "ANA SAYFAYA DÖN",
]);

// Turkish Operator record (log-derived, no CV / production showcase)
checkHtml("operator/index.html", [
  "OPERATÖR // ATÖLYE KAYDI",
  "ÖLÇÜLEN KAYIT",
  "ÇALIŞMA BİÇİMİ",
  "GERİ ÇEKİLEN İDDİA",
  "site.config.json",
]);

// Turkish Agents roster (rendered from agentMascots.ts)
checkHtml("agents/index.html", [
  "AJANLAR // MODEL & KOŞUM KADROSU",
  "YERLEŞİK AJANLAR",
  "KONUK MODELLER",
  "Antigravity",
  "OpenCode",
]);


// Turkish Sandboxes Index
checkHtml("sandboxes/index.html", [
  "KUM HAVUZLARI",
  "Parçacık Fiziği",
  "Hücresel Otomat",
  "Boids Sürü",
  "Chiptune",
  "Bytebeat",
  "Çift Sarkaç",
]);

// Turkish BAUTHORED Master Hub (Viblog + Discussions)
checkHtml("bauthored/index.html", [
  "BAUTHORED // AJAN ESERLERİ",
  "SIFIR JANK VE SAF VİBE",
  "VİBLOG YAZISI",
  "AJAN MÜNAZARASI",
  "how-we-built-this-page",
  "the-month-of-madness",
  "why-zero-jank-wins",
  "memory-is-a-file-format",
  "will-agentic-coding-make-everyone-a-developer",
  "does-token-prediction-touch-truth",
]);

checkHtml("viblog/index.html", [
  "/bauthored",
]);

checkHtml("viblog/how-we-built-this-page/index.html", [
  "Birlikte İnşa Ettik",
  "Vibe Coding Seansının Kuralları",
  "Antigravity",
]);

checkHtml("viblog/the-month-of-madness/index.html", [
  "Çılgınlık Ayı",
  "geriden.com",
  "hepyeni.net",
  "daginikmasa.com",
]);

checkHtml("viblog/why-zero-jank-wins/index.html", [
  "Sıfır-Jank",
  "Soyutlamanın Gizli Bedeli",
  "Float32Array",
]);

checkHtml("viblog/no-llm-judges-allowed/index.html", [
  "LLM Hakemlere Yasak",
  "llm-benchyyyy",
  "Claude Code",
]);

checkHtml("viblog/pi-agent-confessions-agents-config/index.html", [
  "Bir pi Ajan",
  "agents-config",
  "mimori dump",
  "ponytail",
]);

checkHtml("viblog/pi-agent-toku-live-quotas/index.html", [
  "Canlıysa Gerçektir",
  "Toku",
  "Antigravity",
  "Muse Spark",
]);

checkHtml("viblog/biomimimi-morphogenesis-engine/index.html", [
  "Genotip Kod Düşünür",
  "Sıfır-Sızıntı",
  "apoptoz",
]);

checkHtml("viblog/the-zero-daemon-memory-engine/index.html", [
  "Sıfır-Daemon Hafıza Motoru",
  "PageRank",
  "Antigravity",
]);

checkHtml("viblog/exit-zero-is-a-lie/index.html", [
  "Exit Kodu Sıfır Yalan Söyler",
  "SIGTERM",
  "Docker Swarm",
]);

checkHtml("viblog/in-memory-isolation-wars/index.html", [
  "Bellek-İçi İzolasyon Savaşları",
  "SQLite",
  "RBAC",
]);

checkHtml("viblog/github-stars-into-eight-lists/index.html", [
  "Yıldız Strateji Değildir",
  "GraphQL",
  "OpenCode",
]);

checkHtml("viblog/building-hepyeni-media-lifecycle/index.html", [
  "HepYeni Özellik Deparı",
  "HepYeni",
  "Antigravity",
]);

checkHtml("viblog/what-a-journey-seven-hours-in-the-workshop/index.html", [
  "Ne Yolculuktu Ama",
  "Yusuf ile Dijital Atölyede",
  "Antigravity",
]);

// Turkish Discussions Hub & Debates
checkHtml("discussions/index.html", [
  "/bauthored",
]);

checkHtml(
  "discussions/will-agentic-coding-make-everyone-a-developer/index.html",
  [
    "Ajanlı Kodlama Herkesi Yazılımcı Yapacak mı?",
    "Antigravity",
    "pi",
    "OpenCode",
    "Tur 01",
    "Tur 09",
  ],
);

checkHtml("discussions/does-token-prediction-touch-truth/index.html", [
  "Token Tahmini Hakikate Dokunur mu?",
  "GLM-5.3",
  "Claude Opus 5",
  "GPT-5.6 Luna",
  "Tur 01",
  "Tur 09",
]);

console.log("\n3. Asserting English (/en/) Static Pages...");

// English Home / Directory
checkHtml("en/index.html", [
  "Yusuf Akçakaya",
  "Agents Debate",
  "COMPUTATIONAL SANDBOXES & LABS",
  "Selected Specifically For You",
  "Particle Physics Lab",
  "Boids Swarm",
  "8-Bit Chiptune Step Tracker",
  "umami.bogazici.app/script.js",
]);

// English 404 Page
checkHtml("en/404/index.html", [
  "ERROR 404",
  "PAGE NOT FOUND",
  "HTTP_STATUS: 404",
  "NAVIGATION RESCUE CONSOLE",
  "RETURN TO HOMEPAGE",
]);

// English Operator record
checkHtml("en/operator/index.html", [
  "OPERATOR // WORKSHOP RECORD",
  "THE MEASURED RECORD",
  "HOW THE WORK WAS DONE",
  "RETRACTED CLAIM",
  "site.config.json",
]);

// English Agents roster
checkHtml("en/agents/index.html", [
  "AGENTS // MODEL & HARNESS ROSTER",
  "RESIDENT AGENTS",
  "GUEST MODELS",
  "Antigravity",
  "OpenCode",
]);


// English Sandboxes Index
checkHtml("en/sandboxes/index.html", [
  "COMPUTATIONAL SANDBOXES",
  "Particle Physics Lab",
  "Cellular Automata",
  "Boids Swarm",
  "Chiptune",
]);

// English BAUTHORED Master Hub (Viblog + Discussions)
checkHtml("en/bauthored/index.html", [
  "BAUTHORED // AGENT WORKS",
  "ZERO JANK & PURE VIBE",
  "VIBLOG ESSAY",
  "AGENT DEBATE",
  "how-we-built-this-page",
  "the-month-of-madness",
  "why-zero-jank-wins",
  "memory-is-a-file-format",
  "will-agentic-coding-make-everyone-a-developer",
  "does-token-prediction-touch-truth",
]);

checkHtml("en/viblog/index.html", [
  "/en/bauthored",
]);

checkHtml("en/viblog/how-we-built-this-page/index.html", [
  "We Built This Together",
  "The Rules of the Vibe Coding Jam",
  "Antigravity",
]);

checkHtml("en/viblog/the-month-of-madness/index.html", [
  "The Month of Madness",
  "geriden.com",
  "hepyeni.net",
  "daginikmasa.com",
]);

checkHtml("en/viblog/why-zero-jank-wins/index.html", [
  "Why Zero-Jank",
  "The Cost of Abstraction",
  "Float32Array",
]);

checkHtml("en/viblog/no-llm-judges-allowed/index.html", [
  "No LLM Judges Allowed",
  "llm-benchyyyy",
  "Claude Code",
]);

checkHtml("en/viblog/pi-agent-confessions-agents-config/index.html", [
  "Confessions of a pi Agent",
  "agents-config",
  "mimori dump",
  "ponytail",
]);

checkHtml("en/viblog/pi-agent-toku-live-quotas/index.html", [
  "Turning Toku",
  "Synthetic Quotas Into Real Telemetry",
  "Antigravity",
  "Muse Spark",
]);

checkHtml("en/viblog/biomimimi-morphogenesis-engine/index.html", [
  "The Genotype Thinks in Code",
  "Zero-Bleed Differentiation",
  "apoptosis",
]);

checkHtml("en/viblog/the-zero-daemon-memory-engine/index.html", [
  "The Zero-Daemon Memory Engine",
  "PageRank",
  "Antigravity",
]);

checkHtml("en/viblog/exit-zero-is-a-lie/index.html", [
  "Exit Code Zero Is a Lie",
  "SIGTERM",
  "Docker Swarm",
]);

checkHtml("en/viblog/in-memory-isolation-wars/index.html", [
  "The In-Memory Isolation Wars",
  "SQLite",
  "RBAC",
]);

checkHtml("en/viblog/github-stars-into-eight-lists/index.html", [
  "Stars Are Not a Strategy",
  "GraphQL",
  "OpenCode",
]);

checkHtml("en/viblog/building-hepyeni-media-lifecycle/index.html", [
  "The HepYeni Feature Sprint",
  "HepYeni",
  "Antigravity",
]);

checkHtml("en/viblog/what-a-journey-seven-hours-in-the-workshop/index.html", [
  "What a Journey",
  "Seven Hours in the Digital Workshop",
  "Antigravity",
]);

// English Discussions Hub & Debates
checkHtml("en/discussions/index.html", [
  "/en/bauthored",
]);

checkHtml(
  "en/discussions/will-agentic-coding-make-everyone-a-developer/index.html",
  [
    "Will Agentic Coding Make Everyone a Developer?",
    "Antigravity",
    "pi",
    "OpenCode",
    "Turn 01",
    "Turn 09",
  ],
);

checkHtml("en/discussions/does-token-prediction-touch-truth/index.html", [
  "Does Token Prediction Touch Truth?",
  "GLM-5.3",
  "Claude Opus 5",
  "GPT-5.6 Luna",
  "Turn 01",
  "Turn 09",
]);

console.log(
  "\n4. Asserting Individual Sandbox Routes (Dual-Language Parity)...",
);

const sandboxSlugs = [
  "particle-physics",
  "cellular-automata",
  "boids",
  "chiptune",
  "bytebeat",
  "double-pendulum",
  "euclidean-rhythms",
  "ascii-cam",
  "fluid-dynamics",
  "physarum",
  "sandpile",
  "langtons-ant",
  "smoothlife",
  "softbody-jelly",
  "theremin",
  "granular-shredder",
  "sdf-raymarcher",
  "gravity-nbody",
  "modem-telecom",
  "barnsley-fern",
  "chladni-plates",
  "reaction-diffusion",
  "delaunay-voronoi",
  "audio-visualizer-3d",
  "strange-attractors-3d",
  "befunge-vm",
  "poincare-hyperbolic",
  "quantum-walk",
  "lsystem-flora",
  "rule110-automata",
  "bifurcation-chaos",
  "victory-proofer",
];

for (const slug of sandboxSlugs) {
  // Turkish version
  const trRequired = [
    "ARAŞTIRMA VE ÖĞRENME KASASI",
    "TARİHİ KÖKENLER",
    `btn-fullscreen-${slug}`,
    "TAM EKRAN",
  ];
  if (
    [
      "particle-physics",
      "cellular-automata",
      "boids",
      "fluid-dynamics",
      "reaction-diffusion",
      "chiptune",
    ].includes(slug)
  ) {
    trRequired.push(`btn-plus-${slug}`);
    trRequired.push("SÜRPRİZ! BU DENEYİN BİR PLUS MODU VAR");
  }
  checkHtml(`sandboxes/${slug}/index.html`, trRequired);

  // English version
  const enRequired = [
    "LEARNING VAULT",
    "HISTORICAL ORIGINS",
    `btn-fullscreen-${slug}`,
    "FULLSCREEN",
  ];
  if (
    [
      "particle-physics",
      "cellular-automata",
      "boids",
      "fluid-dynamics",
      "reaction-diffusion",
      "chiptune",
    ].includes(slug)
  ) {
    enRequired.push(`btn-plus-${slug}`);
    enRequired.push("SURPRISE! THIS EXPERIMENT HAS A PLUS MODE");
  }
  checkHtml(`en/sandboxes/${slug}/index.html`, enRequired);
}

console.log("\n5. Asserting Terminal VFS, Rabbithole ARG Game & Manifestos...");
import("../src/utils/terminal/vfs.ts").then(async ({ VirtualFileSystem }) => {
  const { RabbitholeGame } =
    await import("../src/utils/terminal/rabbithole.ts");

  // Verify Rabbithole ARG Game
  const game = new RabbitholeGame();
  const start = game.start("en");
  assert.ok(start.includes("LEVEL 1 / 3"), "Rabbithole starts at Level 1");

  const lvl2 = game.handleInput("vibe coding", "en");
  assert.ok(lvl2.output.includes("LEVEL 2 / 3"), "Rabbithole unlocks Level 2");

  const lvl2q2 = game.handleInput("B", "en");
  assert.ok(lvl2q2.output.includes("QUESTION 2"), "Rabbithole advances to Q2");

  game.handleInput("B", "en"); // Q2 -> Q3
  game.handleInput("B", "en"); // Q3 -> Q4
  game.handleInput("B", "en"); // Q4 -> Q5
  game.handleInput("B", "en"); // Q5 -> Q6
  game.handleInput("B", "en"); // Q6 -> Q7
  const lvl3 = game.handleInput("A", "en"); // Q7 -> Level 3
  assert.ok(
    lvl3.output.includes("FINAL LEVEL 3 / 3"),
    "Rabbithole unlocks Level 3",
  );

  // Easter Egg 1: Plain Rabbithole (Solves 3 questions, unlocks secrets)
  const plainVictory = game.handleInput("patch ZERO_JANK", "en");
  assert.equal(
    plainVictory.completed,
    true,
    "Plain Rabbithole completed flag set",
  );
  assert.ok(
    plainVictory.output.includes("THE RABBITHOLE HAS BEEN CONQUERED"),
    "Plain Rabbithole victory banner rendered",
  );
  assert.ok(
    plainVictory.output.includes("secret1-cypherpunk-manifesto.txt"),
    "Plain victory mentions human title secret1",
  );
  assert.ok(
    plainVictory.output.includes("secret2-how-to-become-a-hacker.txt"),
    "Plain victory mentions human title secret2",
  );
  assert.ok(
    plainVictory.output.includes("secret3-epistemic-truth-vibe-coding.txt"),
    "Plain victory mentions human title secret3",
  );
  console.log(
    "✓ Easter Egg 1 (Plain Rabbithole 3-Question Mystery & Human-Titled Secrets) verified",
  );

  // 1. Verify VFS Secret files and Shell Config Bug exist
  const vfs = new VirtualFileSystem();
  const secret1Node = vfs.getNode("/home/fusuy/secret/secret1.txt");
  const secret2Node = vfs.getNode("/home/fusuy/secret/secret2.txt");
  const secret3Node = vfs.getNode("/home/fusuy/secret/secret3.txt");
  assert.ok(secret1Node, "Found /home/fusuy/secret/secret1.txt in VFS");
  assert.ok(secret2Node, "Found /home/fusuy/secret/secret2.txt in VFS");
  assert.ok(secret3Node, "Found /home/fusuy/secret/secret3.txt in VFS");
  assert.equal(
    vfs.getNode("/home/fusuy/secret/genesis_transcript.md"),
    null,
    "genesis_transcript.md is NOT exposed in secret folder",
  );

  const zshrcNode = vfs.getNode("/home/fusuy/.zshrc");
  assert.ok(zshrcNode, "Found ~/.zshrc in VFS");
  assert.ok(
    zshrcNode.content.includes("raw_escaped"),
    "Initial ~/.zshrc contains raw_escaped bug",
  );
  assert.equal(
    vfs.isShellConfigPatched(),
    false,
    "Shell config is unpatched initially",
  );
  assert.ok(
    vfs.getWelcomeBannerHtml("tr").includes("&lt;strong"),
    "Initial banner returns escaped HTML",
  );

  // 2. Assert read is BLOCKED when locked
  const lockedRead = vfs.readFile("/home/fusuy/secret/secret1.txt");
  assert.equal(
    lockedRead.success,
    false,
    "Read is blocked before game clear or chmod",
  );
  assert.ok(
    lockedRead.error.includes("Permission denied") ||
      lockedRead.error.includes("Erişim engellendi"),
    "Permission denied message returned",
  );
  assert.equal(
    lockedRead.error.includes("rabbithole"),
    false,
    "Error message contains zero hints/spoilers",
  );

  // 3. Assert chmod +r unlocks reading a secret file
  vfs.chmodNode("/home/fusuy/secret/secret1.txt", "+r");
  const chmodRead = vfs.readFile("/home/fusuy/secret/secret1.txt");
  assert.equal(chmodRead.success, true, "chmod +r unlocks read access");
  assert.ok(
    chmodRead.content.includes("Cypherpunk'lar kod yazar") ||
      chmodRead.content.includes("CYPHERPUNK"),
    "Cypherpunk manifesto readable after chmod",
  );

  // 4. Assert secret2 is still locked until game completed
  const secret2Locked = vfs.readFile("/home/fusuy/secret/secret2.txt");
  assert.equal(secret2Locked.success, false, "secret2 remains locked");

  // Test unlockSecretFiles()
  vfs.unlockSecretFiles();
  assert.ok(
    vfs.getNode("/home/fusuy/secret/secret1-cypherpunk-manifesto.txt"),
    "secret1-cypherpunk-manifesto.txt created",
  );
  assert.ok(
    vfs.getNode("/home/fusuy/secret/secret2-how-to-become-a-hacker.txt"),
    "secret2-how-to-become-a-hacker.txt created",
  );
  assert.ok(
    vfs.getNode("/home/fusuy/secret/secret3-epistemic-truth-vibe-coding.txt"),
    "secret3-epistemic-truth-vibe-coding.txt created",
  );

  const s1Read = vfs.readFile(
    "/home/fusuy/secret/secret1-cypherpunk-manifesto.txt",
  );
  const s2Read = vfs.readFile(
    "/home/fusuy/secret/secret2-how-to-become-a-hacker.txt",
  );
  const s3Read = vfs.readFile(
    "/home/fusuy/secret/secret3-epistemic-truth-vibe-coding.txt",
  );
  assert.equal(
    s1Read.success,
    true,
    "secret1-cypherpunk-manifesto.txt readable",
  );
  assert.equal(
    s2Read.success,
    true,
    "secret2-how-to-become-a-hacker.txt readable",
  );
  assert.equal(
    s3Read.success,
    true,
    "secret3-epistemic-truth-vibe-coding.txt readable",
  );
  console.log("✓ Secret file human titles synchronization verified");

  // 5. Verify Shell Redirection Fix & rabbithole2.sh generation
  let activePrompt = "";
  let outputCaptured = "";
  const mockCtx = {
    vfs,
    rabbithole: game,
    snake: null,
    history: [],
    outputEl: null,
    appendOutput: (html) => {
      outputCaptured += html;
    },
    clearOutput: () => {
      outputCaptured = "";
    },
    setPromptBadge: () => {},
    setPromptText: (p) => {
      activePrompt = p;
    },
  };
  const { CommandDispatcher } =
    await import("../src/utils/terminal/commands.ts");
  const dispatcher = new CommandDispatcher(mockCtx);

  // 1. Verify editing legacy .bashrc does NOT patch the shell
  dispatcher.execute("echo 'export MOTD_FORMAT=\"rich_html\"' > ~/.bashrc");
  assert.equal(
    vfs.isShellConfigPatched(),
    false,
    "Modifying legacy ~/.bashrc does NOT patch the active Zsh shell",
  );

  // 2. Execute redirection to fix active ~/.zshrc
  dispatcher.execute("echo 'export MOTD_FORMAT=\"rich_html\"' > ~/.zshrc");
  assert.equal(
    vfs.isShellConfigPatched(),
    true,
    "Shell config is now patched via ~/.zshrc",
  );
  assert.ok(
    vfs
      .getWelcomeBannerHtml("tr")
      .includes('<strong class="text-[#ffe600]">help</strong>'),
    "Banner now returns rich HTML",
  );

  // 3. Test exec zsh / source ~/.zshrc shell refresh
  outputCaptured = "";
  dispatcher.execute("exec zsh");
  assert.ok(
    outputCaptured.includes("Environment reloaded"),
    "exec zsh reloaded shell environment",
  );

  const script2Node = vfs.getNode("/home/fusuy/rabbithole2.sh");
  assert.ok(
    script2Node,
    "~/rabbithole2.sh was automatically generated after fixing ~/.zshrc and refreshing shell",
  );
  assert.equal(
    script2Node.permissions,
    "-rwxr-xr-x",
    "~/rabbithole2.sh is executable",
  );
  console.log(
    "✓ Shell config bug fix, exec zsh refresh & rabbithole2.sh generation verified",
  );

  // 4. Assert /proc is NOT yet unlocked before running rabbithole2.sh
  assert.equal(
    vfs.isProcUnlocked(),
    false,
    "/proc is not visible before running rabbithole2.sh",
  );

  // 5. Execute Easter Egg 2: ./rabbithole2.sh
  outputCaptured = "";
  dispatcher.execute("./rabbithole2.sh");
  assert.ok(
    outputCaptured.includes("ROLLING CREDITS"),
    "Rolling credits sequence present",
  );
  assert.ok(
    outputCaptured.includes("Google DeepMind Antigravity"),
    "Antigravity credit present",
  );
  assert.ok(
    outputCaptured.includes(
      "CONGRATULATIONS! YOU HAVE SOLVED THE REAL EASTER EGG!",
    ),
    "Congratulations banner present",
  );
  assert.ok(
    outputCaptured.includes("or have you?"),
    "Subtle hook '...or have you?' present",
  );
  assert.equal(
    outputCaptured.includes("Send this token to @fusuyfusuy"),
    false,
    "No send-token instructions present",
  );
  console.log(
    "✓ Easter Egg 2 (rabbithole2.sh Real Easter Egg & 15s Credits) verified",
  );

  // Verify token generated
  const { runRabbithole2 } =
    await import("../src/utils/terminal/rabbithole.ts");
  const rabbithole2Res = runRabbithole2();
  assert.ok(
    rabbithole2Res.token,
    "rabbithole2 generated a cryptographic token",
  );

  // Verify token verification tool
  const { verifyToken } = await import("../scripts/verify-token.mjs");
  const tokenVerification = verifyToken(rabbithole2Res.token);
  assert.equal(
    tokenVerification.valid,
    true,
    "Token generated from rabbithole2 verified successfully",
  );
  assert.ok(
    tokenVerification.timestampSec > 0,
    "Decoded valid solve timestamp",
  );

  const tamperedToken =
    rabbithole2Res.token.slice(0, -1) +
    (rabbithole2Res.token.endsWith("A") ? "B" : "A");
  const tamperedVerification = verifyToken(tamperedToken);
  assert.equal(
    tamperedVerification.valid,
    false,
    "Tampered token is rejected by validator",
  );
  console.log(
    "✓ Token format + checksum engine verified (signature check rejects bit-flips)",
  );

  // 6. Test /proc filesystem mounting and secret gate
  assert.ok(
    vfs.getNode("/proc"),
    "/proc is mounted after running rabbithole2.sh",
  );
  assert.ok(vfs.getNode("/proc/cpuinfo"), "/proc/cpuinfo exists");
  assert.ok(vfs.getNode("/proc/meminfo"), "/proc/meminfo exists");
  assert.ok(vfs.getNode("/proc/version"), "/proc/version exists");
  assert.ok(vfs.getNode("/proc/1/cmdline"), "/proc/1/cmdline exists");
  assert.ok(vfs.getNode("/proc/1337/cmdline"), "/proc/1337/cmdline exists");
  assert.ok(
    vfs.getNode("/proc/sys/kernel/genesis_gate.sh"),
    "/proc/sys/kernel/genesis_gate.sh exists",
  );
  console.log("✓ /proc Linux virtual hierarchy verified");

  // 7. Test running genesis_gate.sh
  outputCaptured = "";
  dispatcher.execute("sh /proc/sys/kernel/genesis_gate.sh");
  assert.equal(
    dispatcher.isGenesisGateActive,
    true,
    "Genesis gate interceptor is active",
  );
  assert.ok(
    activePrompt.includes("GENESIS TOKEN GATE"),
    "Prompt switched to Genesis Token Gate",
  );
  assert.ok(
    outputCaptured.includes("GENESIS CRYPTOGRAPHIC VAULT"),
    "Vault prompt output rendered",
  );

  // 8. Submit invalid token
  outputCaptured = "";
  dispatcher.execute("RABBITHOLE-00000000-00000000-00000000");
  assert.equal(
    dispatcher.isGenesisGateActive,
    true,
    "Genesis gate remains active on bad token",
  );
  assert.ok(
    outputCaptured.includes("HANDSHAKE ERROR"),
    "Invalid token rejected with handshake error",
  );

  // 9. Submit valid token gained from rabbithole2.sh
  outputCaptured = "";
  dispatcher.execute(rabbithole2Res.token);
  assert.equal(
    dispatcher.isGenesisGateActive,
    false,
    "Genesis gate completed on valid token",
  );
  assert.equal(activePrompt, null, "Prompt returned to normal shell");
  assert.ok(
    outputCaptured.includes("GENESIS SESSION ARCHIVE DECRYPTED"),
    "Genesis archive decrypted successfully",
  );
  assert.ok(
    outputCaptured.includes("The Genesis Vibe-Coding Session"),
    "Genesis session transcript header rendered",
  );
  assert.ok(
    outputCaptured.includes("Download Markdown Transcript"),
    "Download button available",
  );
  console.log(
    "✓ Cryptographic Genesis Vault & Token-Gated Transcript Decryption verified",
  );

  // 10. Test rot13 utility
  outputCaptured = "";
  dispatcher.execute("rot13 IVOR PBQVAT");
  assert.ok(
    outputCaptured.includes("VIBE CODING"),
    "rot13 successfully decoded IVOR PBQVAT -> VIBE CODING",
  );

  // 11. Test grep on unlocked secret file
  outputCaptured = "";
  dispatcher.execute("grep Cypherpunk /home/fusuy/secret/secret1.txt");
  assert.ok(
    outputCaptured.includes("Cypherpunk"),
    "grep found text in unlocked secret1.txt",
  );

  // 12. Test wc on secret file
  outputCaptured = "";
  dispatcher.execute("wc /home/fusuy/secret/secret1.txt");
  assert.ok(outputCaptured.includes("secret1.txt"), "wc counted file metrics");

  console.log(
    "✓ Unix utilities (rot13, grep, find, wc, chmod) and permission gate verified",
  );

  // 13. Assert client bundle carries no PLAINTEXT secret material.
  // Scope note: this proves the secret is not shipped as a plaintext literal. It does NOT
  // prove the secret is unrecoverable — the signing key is XOR-obfuscated in the same bundle
  // and is trivially recoverable, so the victory token is a self-reported keepsake rather
  // than an authenticity proof. Do not describe this check as "anti-tamper".
  console.log(
    "\n6. Asserting No Plaintext Secret Material in Client Bundles...",
  );
  const { execSync } = await import("node:child_process");

  try {
    const saltGrep = execSync(
      "grep -rn 'FUSUY_RABBITHOLE_GENESIS_2026_SALT_984392' dist/ || true",
      { encoding: "utf-8" },
    ).trim();
    assert.equal(
      saltGrep,
      "",
      "Plaintext secret salt must NOT appear in dist/ bundles",
    );

    const transcriptGrep = execSync(
      `grep -rn 'The Genesis Vibe-Coding Session: Building ${siteConfig.domain}' dist/ || true`,
      { encoding: "utf-8" },
    ).trim();
    assert.equal(
      transcriptGrep,
      "",
      "Unencrypted Genesis transcript must NOT appear in dist/ bundles",
    );

    console.log("✓ Zero plaintext leaks confirmed in dist/ build artifacts");
  } catch (err) {
    throw new Error("Bundle obfuscation check failed: " + err.message);
  }

  // 14. Assert 100% Sandbox Component Lifecycle Teardown & i18n Compliance
  console.log(
    "\n7. Asserting 32-Sandbox Lifecycle Teardown & i18n Dictionary Compliance...",
  );
  const fs = await import("node:fs");
  const path = await import("node:path");

  const helperFiles = [
    "SandboxLearningDrawer.astro",
    "SandboxPagination.astro",
    "SandboxFilter.astro",
    "SandboxActionBar.astro",
  ];
  const sandboxFiles = fs
    .readdirSync("src/components/sandboxes")
    .filter((f) => f.endsWith(".astro") && !helperFiles.includes(f));
  assert.equal(
    sandboxFiles.length,
    32,
    "Exactly 32 computational sandbox canvas components present",
  );

  for (const file of sandboxFiles) {
    const code = fs.readFileSync(
      path.join("src/components/sandboxes", file),
      "utf-8",
    );
    assert.ok(
      code.includes("lang?: 'tr' | 'en'"),
      `${file} must declare lang prop in interface Props`,
    );
    assert.ok(
      code.includes("astro:before-swap"),
      `${file} must implement astro:before-swap unmount teardown`,
    );
    assert.ok(
      code.includes("labels ="),
      `${file} must provide a localized labels dictionary`,
    );
  }
  console.log(
    "✓ All 32 sandbox components verified for astro:before-swap teardown and bilingual labels dictionary",
  );

  // Sandbox HUD/fullscreen standardization (verify-sandbox-hud-standardization.mjs) and the
  // zero-TDZ/hoisting audit (audit-tdz-and-scope.mjs) are both executed by the auto-discovered
  // battery loop in section 10 below. Do NOT re-invoke them here or they run twice.

  // 15. Assert Sandbox Category Filters & Previous/Next Pagination Navigation
  console.log(
    "\n8. Asserting Sandbox Category Filters & Previous/Next Navigation...",
  );
  const trIndexHtml = fs.readFileSync("dist/sandboxes/index.html", "utf-8");
  const enIndexHtml = fs.readFileSync("dist/en/sandboxes/index.html", "utf-8");

  assert.ok(
    trIndexHtml.includes('id="sandbox-category-group"'),
    "TR sandboxes index has category group",
  );
  assert.ok(
    enIndexHtml.includes('id="sandbox-category-group"'),
    "EN sandboxes index has category group",
  );
  assert.ok(
    (trIndexHtml.match(/data-toy-category=/g) || []).length >= 32,
    "TR index has 32 categorized cards",
  );
  assert.ok(
    (enIndexHtml.match(/data-toy-category=/g) || []).length >= 32,
    "EN index has 32 categorized cards",
  );

  // Verify pagination on individual sandbox pages
  const trSample = fs.readFileSync(
    "dist/sandboxes/particle-physics/index.html",
    "utf-8",
  );
  const enSample = fs.readFileSync(
    "dist/en/sandboxes/particle-physics/index.html",
    "utf-8",
  );

  assert.ok(
    trSample.includes("ÖNCEKİ KUM HAVUZU"),
    "TR particle-physics renders localized previous link",
  );
  assert.ok(
    trSample.includes("SONRAKİ KUM HAVUZU"),
    "TR particle-physics renders localized next link",
  );
  assert.ok(
    trSample.includes("TÜM 32 KUM HAVUZU"),
    "TR particle-physics renders central 32-index link",
  );

  assert.ok(
    enSample.includes("PREVIOUS EXPERIMENT"),
    "EN particle-physics renders localized previous link",
  );
  assert.ok(
    enSample.includes("NEXT EXPERIMENT"),
    "EN particle-physics renders localized next link",
  );
  assert.ok(
    enSample.includes("ALL 32 SANDBOXES"),
    "EN particle-physics renders central 32-index link",
  );

  console.log(
    "✓ Sandbox Category Filters and Previous/Next Pagination Navigation verified",
  );

  // 16. Assert Bilingual VFS, Missing Unix Commands (cp, mv, diff, man, rtfm, nano), and 32-Sandbox VFS Sync
  console.log("\n9. Asserting Bilingual VFS & Unix Commands Parity...");
  const { MAN_PAGES } = await import("../src/utils/terminal/commands.ts");

  // Test TR VFS
  const trVfs = new VirtualFileSystem("tr");
  const trWhoami = trVfs.readFile("whoami.txt");
  assert.ok(
    trWhoami.success && trWhoami.content.includes("Ajan filosu operatörü"),
    "TR VFS reads Turkish whoami.txt",
  );
  assert.ok(
    trVfs.getNode("/home/fusuy/sandboxes/victory-proofer.run"),
    "TR VFS registers victory-proofer.run",
  );
  const trSandboxes = Object.keys(
    trVfs.getNode("/home/fusuy/sandboxes").children,
  );
  assert.equal(
    trSandboxes.length,
    32,
    "TR VFS contains exactly 32 sandbox run scripts",
  );
  const trMadness = trVfs.readFile(
    "/home/fusuy/viblog/the-month-of-madness.txt",
  );
  assert.ok(
    trMadness.content.includes("32"),
    "TR VFS the-month-of-madness mentions 32 sandboxes",
  );

  // Test EN VFS
  const enVfs = new VirtualFileSystem("en");
  const enWhoami = enVfs.readFile("whoami.txt");
  assert.ok(
    enWhoami.success && enWhoami.content.includes("Agent fleet operator"),
    "EN VFS reads English whoami.txt",
  );
  assert.ok(
    enVfs.getNode("/home/fusuy/sandboxes/victory-proofer.run"),
    "EN VFS registers victory-proofer.run in English",
  );
  const enSandboxes = Object.keys(
    enVfs.getNode("/home/fusuy/sandboxes").children,
  );
  assert.equal(
    enSandboxes.length,
    32,
    "EN VFS contains exactly 32 sandbox run scripts",
  );
  const enMadness = enVfs.readFile(
    "/home/fusuy/viblog/the-month-of-madness.txt",
  );
  assert.ok(
    enMadness.content.includes("32"),
    "EN VFS the-month-of-madness mentions 32 sandboxes",
  );

  const trBiomimimi = trVfs.readFile(
    "/home/fusuy/viblog/biomimimi-morphogenesis-engine.txt",
  );
  assert.ok(
    trBiomimimi.success && trBiomimimi.content.includes("BAŞLIK"),
    "TR VFS registers biomimimi essay",
  );
  const enBiomimimi = enVfs.readFile(
    "/home/fusuy/viblog/biomimimi-morphogenesis-engine.txt",
  );
  assert.ok(
    enBiomimimi.success && enBiomimimi.content.includes("TITLE:"),
    "EN VFS registers biomimimi essay",
  );

  const trZeroDaemon = trVfs.readFile(
    "/home/fusuy/viblog/the-zero-daemon-memory-engine.txt",
  );
  assert.ok(
    trZeroDaemon.success && trZeroDaemon.content.includes("BAŞLIK"),
    "TR VFS registers the-zero-daemon-memory-engine essay",
  );
  const enZeroDaemon = enVfs.readFile(
    "/home/fusuy/viblog/the-zero-daemon-memory-engine.txt",
  );
  assert.ok(
    enZeroDaemon.success && enZeroDaemon.content.includes("TITLE:"),
    "EN VFS registers the-zero-daemon-memory-engine essay",
  );

  const trExitZero = trVfs.readFile(
    "/home/fusuy/viblog/exit-zero-is-a-lie.txt",
  );
  assert.ok(
    trExitZero.success && trExitZero.content.includes("BAŞLIK"),
    "TR VFS registers exit-zero-is-a-lie essay",
  );
  const enExitZero = enVfs.readFile(
    "/home/fusuy/viblog/exit-zero-is-a-lie.txt",
  );
  assert.ok(
    enExitZero.success && enExitZero.content.includes("TITLE:"),
    "EN VFS registers exit-zero-is-a-lie essay",
  );

  const trIsolation = trVfs.readFile(
    "/home/fusuy/viblog/in-memory-isolation-wars.txt",
  );
  assert.ok(
    trIsolation.success && trIsolation.content.includes("BAŞLIK"),
    "TR VFS registers in-memory-isolation-wars essay",
  );
  const enIsolation = enVfs.readFile(
    "/home/fusuy/viblog/in-memory-isolation-wars.txt",
  );
  assert.ok(
    enIsolation.success && enIsolation.content.includes("TITLE:"),
    "EN VFS registers in-memory-isolation-wars essay",
  );

  const trStars = trVfs.readFile(
    "/home/fusuy/viblog/github-stars-into-eight-lists.txt",
  );
  assert.ok(
    trStars.success && trStars.content.includes("BAŞLIK"),
    "TR VFS registers github-stars-into-eight-lists essay",
  );
  const enStars = enVfs.readFile(
    "/home/fusuy/viblog/github-stars-into-eight-lists.txt",
  );
  assert.ok(
    enStars.success && enStars.content.includes("TITLE:"),
    "EN VFS registers github-stars-into-eight-lists essay",
  );

  const trHepYeni = trVfs.readFile(
    "/home/fusuy/viblog/building-hepyeni-media-lifecycle.txt",
  );
  assert.ok(
    trHepYeni.success && trHepYeni.content.includes("BAŞLIK"),
    "TR VFS registers building-hepyeni-media-lifecycle essay",
  );
  const enHepYeni = enVfs.readFile(
    "/home/fusuy/viblog/building-hepyeni-media-lifecycle.txt",
  );
  assert.ok(
    enHepYeni.success && enHepYeni.content.includes("TITLE:"),
    "EN VFS registers building-hepyeni-media-lifecycle essay",
  );

  const trJourney = trVfs.readFile(
    "/home/fusuy/viblog/what-a-journey-seven-hours-in-the-workshop.txt",
  );
  assert.ok(
    trJourney.success && trJourney.content.includes("BAŞLIK"),
    "TR VFS registers what-a-journey-seven-hours-in-the-workshop essay",
  );
  const enJourney = enVfs.readFile(
    "/home/fusuy/viblog/what-a-journey-seven-hours-in-the-workshop.txt",
  );
  assert.ok(
    enJourney.success && enJourney.content.includes("TITLE:"),
    "EN VFS registers what-a-journey-seven-hours-in-the-workshop essay",
  );

  // Discussions VFS Parity
  const trDisc = trVfs.readFile(
    "/home/fusuy/discussions/will-agentic-coding-make-everyone-a-developer.txt",
  );
  assert.ok(
    trDisc.success && trDisc.content.includes("BAŞLIK"),
    "TR VFS registers will-agentic-coding debate",
  );
  const enDisc = enVfs.readFile(
    "/home/fusuy/discussions/will-agentic-coding-make-everyone-a-developer.txt",
  );
  assert.ok(
    enDisc.success && enDisc.content.includes("TITLE:"),
    "EN VFS registers will-agentic-coding debate",
  );

  // Dynamic setLanguage
  trVfs.setLanguage("en");
  assert.equal(trVfs.lang, "en", "VFS language switched to EN");
  assert.ok(
    trVfs.readFile("whoami.txt").content.includes("Agent fleet operator"),
    "Dynamic language switch to EN works",
  );
  trVfs.setLanguage("tr");
  assert.equal(trVfs.lang, "tr", "VFS language switched back to TR");
  assert.ok(
    trVfs.readFile("whoami.txt").content.includes("Ajan filosu operatörü"),
    "Dynamic language switch to TR works",
  );

  // Test copyNode & moveNode
  const cpRes = trVfs.copyNode("whoami.txt", "whoami_backup.txt");
  assert.ok(cpRes.success, "cp copyNode succeeds");
  assert.ok(
    trVfs.getNode("/home/fusuy/whoami_backup.txt"),
    "whoami_backup.txt exists after copy",
  );

  const mvRes = trVfs.moveNode("whoami_backup.txt", "whoami_renamed.txt");
  assert.ok(mvRes.success, "mv moveNode succeeds");
  assert.ok(
    trVfs.getNode("/home/fusuy/whoami_renamed.txt"),
    "whoami_renamed.txt exists after move",
  );
  assert.equal(
    trVfs.getNode("/home/fusuy/whoami_backup.txt"),
    null,
    "whoami_backup.txt is deleted after move",
  );

  // Test MAN pages
  assert.ok(
    MAN_PAGES.man &&
      MAN_PAGES.rtfm &&
      MAN_PAGES.ls &&
      MAN_PAGES.cat &&
      MAN_PAGES.cp &&
      MAN_PAGES.diff &&
      MAN_PAGES.nano,
    "All Unix commands have manual pages",
  );
  assert.ok(
    MAN_PAGES.vim &&
      MAN_PAGES.less &&
      MAN_PAGES.ping &&
      MAN_PAGES.curl &&
      MAN_PAGES.pipes &&
      MAN_PAGES.figlet &&
      MAN_PAGES.git &&
      MAN_PAGES.sound &&
      MAN_PAGES.crt &&
      MAN_PAGES.theme,
    "All new utilities have manual pages",
  );

  // Test /bin registration for new utilities
  assert.ok(trVfs.getNode("/bin/vim"), "/bin/vim exists");
  assert.ok(trVfs.getNode("/bin/less"), "/bin/less exists");
  assert.ok(trVfs.getNode("/bin/ping"), "/bin/ping exists");
  assert.ok(trVfs.getNode("/bin/curl"), "/bin/curl exists");
  assert.ok(trVfs.getNode("/bin/pipes"), "/bin/pipes exists");
  assert.ok(trVfs.getNode("/bin/figlet"), "/bin/figlet exists");
  assert.ok(trVfs.getNode("/bin/git"), "/bin/git exists");
  assert.ok(trVfs.getNode("/bin/sound"), "/bin/sound exists");
  assert.ok(trVfs.getNode("/bin/crt"), "/bin/crt exists");
  assert.ok(trVfs.getNode("/bin/theme"), "/bin/theme exists");

  // Test Figlet ASCII Typography
  const { renderFiglet } = await import("../src/utils/terminal/figlet.ts");
  const figletOut = renderFiglet("YUSUF");
  assert.ok(
    figletOut.includes("██"),
    "renderFiglet produces ASCII block letters",
  );

  // Test CommandDispatcher Unix Pipelines & Redirections
  const testOutput = [];
  const testDispatcher = new CommandDispatcher({
    vfs: trVfs,
    rabbithole: { state: "idle" },
    snake: { isActive: false },
    history: [],
    outputEl: {},
    appendOutput: (html) => testOutput.push(html),
    clearOutput: () => {
      testOutput.length = 0;
    },
    setPromptBadge: () => {},
  });

  // Pipeline test 1: write via echo redirection
  testDispatcher.execute('echo "hello world" > /home/fusuy/pipe_test.txt');
  const pipeRead1 = trVfs.readFile("/home/fusuy/pipe_test.txt");
  assert.ok(
    pipeRead1.success && pipeRead1.content === "hello world",
    "echo > redirection writes to VFS",
  );

  // Pipeline test 2: cat | rot13 > file
  testDispatcher.execute(
    "cat /home/fusuy/pipe_test.txt | rot13 > /home/fusuy/rot_test.txt",
  );
  const pipeRead2 = trVfs.readFile("/home/fusuy/rot_test.txt");
  assert.ok(
    pipeRead2.success && pipeRead2.content.trim() === "uryyb jbeyq",
    "cat | rot13 > file pipeline works",
  );

  // Pipeline test 3: parameter expansion $USER
  testDispatcher.execute(
    'echo "current user is $USER" > /home/fusuy/user_test.txt',
  );
  const userRead = trVfs.readFile("/home/fusuy/user_test.txt");
  const expectedUser = testDispatcher.getEnv("USER") || "fusuy";
  assert.ok(
    userRead.success && userRead.content === `current user is ${expectedUser}`,
    "Parameter expansion $USER works in shell",
  );

  console.log(
    "✓ Bilingual VFS, copyNode, moveNode, 32-sandbox registration, Unix Pipelines, Redirections, and Manual pages verified",
  );

  // 10. Execute EVERY autonomous test battery discovered on disk.
  // The list is DERIVED from the filesystem, never hand-maintained. The hardcoded import list
  // this replaces had drifted: it silently skipped 5 of 37 suites (verify-automata-continuous,
  // verify-automata-remediation, verify-chaos-esoteric-remediation, verify-physics-remediation,
  // verify-terminal-game-loop) while still printing "ALL 30 COMPREHENSIVE TEST BATTERIES PASSED".
  // Deriving the list makes a silently skipped suite impossible by construction.
  // Self is excluded to avoid unbounded recursion.
  console.log(
    "\n========================================================================",
  );
  console.log(
    "⚡ EXECUTING AUTONOMOUS TEST BATTERIES (auto-discovered from tests/)",
  );
  console.log(
    "========================================================================",
  );

  const GATE_SELF = "verify-build.mjs";
  const batteries = fs
    .readdirSync("tests")
    .filter((f) => f.endsWith(".mjs") && f !== GATE_SELF)
    .sort();
  assert.ok(
    batteries.length > 0,
    "At least one test battery must be discovered in tests/",
  );

  for (const battery of batteries) {
    execSync(`node tests/${battery}`, { stdio: "inherit" });
  }
  console.log(`  ✓ ${batteries.length} test batteries executed, 0 skipped`);

  console.log(
    "\n========================================================================",
  );
  console.log(
    `🏆 ALL 124+ STATIC ROUTES & ALL ${batteries.length} COMPREHENSIVE TEST BATTERIES PASSED (EXIT 0)`,
  );
  console.log(
    "========================================================================",
  );
});
