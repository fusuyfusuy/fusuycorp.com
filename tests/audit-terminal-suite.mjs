import assert from "node:assert/strict";
import { parseCliArgs } from "../src/utils/terminal/parser.ts";
import { VirtualFileSystem } from "../src/utils/terminal/vfs.ts";
import { CommandDispatcher } from "../src/utils/terminal/commands.ts";
import {
  RabbitholeGame,
  generateVictoryToken,
  verifyVictoryToken,
  RABBITHOLE_STORAGE_KEYS,
} from "../src/utils/terminal/rabbithole.ts";
import { SnakeGame } from "../src/utils/terminal/snake.ts";
import {
  getTerminalDifficulty,
  setTerminalDifficulty,
  cycleTerminalDifficulty,
  getCommandSuggestions,
  getWelcomeBannerHtml,
} from "../src/utils/terminal/difficulty.ts";
import {
  globalTour,
  TOUR_STEPS,
  SANDBOX_TOUR_STEPS,
  isDirectoryPage,
  launchGuidedTour,
  launchSandboxTour,
  STORAGE_KEYS as TOUR_STORAGE_KEYS,
} from "../src/utils/tour.ts";

console.log("================================================================");
console.log("🔬 YUSUF.OS TERMINAL & RABBITHOLE MASTER AUDIT SUITE");
console.log(
  "================================================================\n",
);

// -----------------------------------------------------------------------------
// AUDIT SECTION 1: CLI ARGUMENT PARSER & ZERO-OFFSET BUG IMMUNITY
// -----------------------------------------------------------------------------
console.log("▶ [1/8] Auditing CLI Argument Parser & Offset Safety...");

const p1 = parseCliArgs(["sort", "file.txt"], {
  valueFlags: ["-k", "-t", "-c"],
  booleanFlags: ["-n", "-r", "-u"],
});
assert.equal(p1.values["-k"], undefined);
assert.equal(p1.values["-t"], undefined);
assert.deepEqual(p1.positional, ["sort", "file.txt"]);

const p2 = parseCliArgs(
  ["find", "/home/fusuy", "-name", "*.txt", "-type", "f"],
  {
    valueFlags: ["-name", "-type"],
  },
);
assert.equal(p2.values["-name"], "*.txt");
assert.equal(p2.values["-type"], "f");
assert.deepEqual(p2.positional, ["find", "/home/fusuy"]);

const p3 = parseCliArgs(["ls", "-la", "/etc"], {
  booleanFlags: ["-l", "-a", "-h"],
});
assert.equal(p3.flags["-l"], true);
assert.equal(p3.flags["-a"], true);
assert.deepEqual(p3.positional, ["ls", "/etc"]);

const p4 = parseCliArgs(["set", "darth-vader"], {
  subcommands: ["list", "ls", "set", "reroll", "export"],
});
assert.equal(p4.subcommand, "set");
assert.deepEqual(p4.positional, ["darth-vader"]);

console.log("  ✔ CLI Argument Parser audit passed.");

// -----------------------------------------------------------------------------
// AUDIT SECTION 2: BILINGUAL LOCALE & ERROR PARITY (TR vs EN)
// -----------------------------------------------------------------------------
console.log(
  "▶ [2/8] Auditing Dual-Language Terminal Locale Parity (TR & EN)...",
);

const vfsTr = new VirtualFileSystem("tr");
let trOut = "";
const dTr = new CommandDispatcher({
  vfs: vfsTr,
  rabbithole: new RabbitholeGame(),
  snake: new SnakeGame({}),
  history: [],
  outputEl: {},
  appendOutput: (html) => {
    trOut += html + "\n";
  },
  clearOutput: () => {
    trOut = "";
  },
  setPromptBadge: () => {},
});

const vfsEn = new VirtualFileSystem("en");
let enOut = "";
const dEn = new CommandDispatcher({
  vfs: vfsEn,
  rabbithole: new RabbitholeGame(),
  snake: new SnakeGame({}),
  history: [],
  outputEl: {},
  appendOutput: (html) => {
    enOut += html + "\n";
  },
  clearOutput: () => {
    enOut = "";
  },
  setPromptBadge: () => {},
});

trOut = "";
dTr.execute("nonexistent_cmd");
assert(trOut.includes("komut bulunamadı"));

enOut = "";
dEn.execute("nonexistent_cmd");
assert(enOut.includes("command not found"));

trOut = "";
dTr.execute("cat /home/fusuy/nonexistent_file.txt");
assert(trOut.includes("Böyle bir dosya veya dizin yok"));

enOut = "";
dEn.execute("cat /home/fusuy/nonexistent_file.txt");
assert(enOut.includes("No such file or directory"));

trOut = "";
dTr.execute("credits");
assert(trOut.includes("ERİŞİM ENGELLENDİ"));

enOut = "";
dEn.execute("credits");
assert(enOut.includes("ACCESS DENIED"));

console.log("  ✔ Dual-language locale & error parity verified.");

// -----------------------------------------------------------------------------
// AUDIT SECTION 3: MULTIVERSE IDENTITY & SUBCOMMAND ROUTING
// -----------------------------------------------------------------------------
console.log("▶ [3/8] Auditing Multiverse Operatives & Identity Subcommands...");

trOut = "";
dTr.execute("identity list");
assert(trOut.includes("MULTIVERSE OPERATIVES REGISTRY"));
assert(!trOut.includes("0 ENTRIES FILTERED"));

trOut = "";
dTr.execute("identity set darth-vader");
assert(trOut.includes("PERSONA ENGAGED") && trOut.includes("darth-vader"));

trOut = "";
dTr.execute("identity export");
assert(trOut.includes("darth-vader") && trOut.includes("USER"));

console.log("  ✔ Multiverse operatives and identity subcommands verified.");

// -----------------------------------------------------------------------------
// AUDIT SECTION 4: RABBITHOLE GAME 1 (7-QUESTION AGENT-7 SEQUENCE TR & EN)
// -----------------------------------------------------------------------------
console.log(
  "▶ [4/8] Auditing Rabbithole Protocol Game 1 (Levels 1-3 with 7 Questions)...",
);

// 4.1 Turkish Full Playthrough
const gameTr = new RabbitholeGame();
const startTr = gameTr.start("tr");
assert(startTr.includes("TAVŞAN DELİĞİ PROTOKOLÜ"));
assert(startTr.includes("IVOR PBQVAT"));
assert.equal(gameTr.getPromptText("tr"), "🐇 [TAVŞAN DELİĞİ: SEVİYE 1/3] ❯ ");

// Hint check Level 1
const hint1Tr = gameTr.handleInput("ipucu", "tr");
assert(
  hint1Tr.output.includes("SEVİYE 1 İPUCU") && hint1Tr.output.includes("rot13"),
);

// Solve Level 1
const q1Tr = gameTr.handleInput("VIBE CODING", "tr");
assert.equal(gameTr.state, "stage2_interrogation");
assert.equal(gameTr.stage2Step, 1);
assert(
  q1Tr.output.includes("SORU 1") && q1Tr.output.includes("SEVİYE 2 / 3 (1/7)"),
);
assert.equal(
  gameTr.getPromptText("tr"),
  "⚡ [TAVŞAN DELİĞİ: SEVİYE 2/3 (1/7)] ❯ ",
);

// Question 1 -> 2
const q2Tr = gameTr.handleInput("B", "tr");
assert.equal(gameTr.stage2Step, 2);
assert(q2Tr.output.includes("SORU 2") && q2Tr.output.includes("Bountools"));

// Question 2 -> 3
const q3Tr = gameTr.handleInput("B", "tr");
assert.equal(gameTr.stage2Step, 3);
assert(q3Tr.output.includes("SORU 3") && q3Tr.output.includes("Cypherpunk"));

// Question 3 -> 4
const q4Tr = gameTr.handleInput("B", "tr");
assert.equal(gameTr.stage2Step, 4);
assert(
  q4Tr.output.includes("SORU 4") && q4Tr.output.includes("Unix Felsefesi"),
);

// Question 4 -> 5
const q5Tr = gameTr.handleInput("B", "tr");
assert.equal(gameTr.stage2Step, 5);
assert(q5Tr.output.includes("SORU 5") && q5Tr.output.includes("60 FPS"));

// Question 5 -> 6
const q6Tr = gameTr.handleInput("B", "tr");
assert.equal(gameTr.stage2Step, 6);
assert(q6Tr.output.includes("SORU 6") && q6Tr.output.includes("Hacker Etiği"));

// Question 6 -> 7
const q7Tr = gameTr.handleInput("B", "tr");
assert.equal(gameTr.stage2Step, 7);
assert(
  q7Tr.output.includes("SORU 7") &&
    (q7Tr.output.includes("Öğrenme") || q7Tr.output.includes("Merak")),
);
assert.equal(
  gameTr.getPromptText("tr"),
  "⚡ [TAVŞAN DELİĞİ: SEVİYE 2/3 (7/7)] ❯ ",
);

// Question 7 -> Level 3 AST Breach
const astTr = gameTr.handleInput("A", "tr");
assert.equal(gameTr.state, "stage3_ast_breach");
assert(
  astTr.output.includes("AST SÖZDİZİMİ HATASI") &&
    astTr.output.includes("ZERO_JANK"),
);
assert.equal(gameTr.getPromptText("tr"), "🧬 [TAVŞAN DELİĞİ: SEVİYE 3/3] ❯ ");

// Solve Level 3
const victoryTr = gameTr.handleInput("patch ZERO_JANK", "tr");
assert.equal(gameTr.state, "idle");
assert.equal(victoryTr.completed, true);
assert(victoryTr.output.includes("TAVŞAN DELİĞİ FETHEDİLDİ!"));

// 4.2 English Playthrough
const gameEn = new RabbitholeGame();
gameEn.start("en");
assert.equal(gameEn.getPromptText("en"), "🐇 [RABBITHOLE: LVL 1/3] ❯ ");
gameEn.handleInput("vibe coding", "en");
gameEn.handleInput("B", "en"); // Q1
gameEn.handleInput("B", "en"); // Q2
gameEn.handleInput("B", "en"); // Q3
gameEn.handleInput("B", "en"); // Q4
gameEn.handleInput("B", "en"); // Q5
gameEn.handleInput("B", "en"); // Q6
gameEn.handleInput("A", "en"); // Q7
assert.equal(gameEn.state, "stage3_ast_breach");
const victoryEn = gameEn.handleInput("ZERO_JANK", "en");
assert.equal(victoryEn.completed, true);
assert(victoryEn.output.includes("THE RABBITHOLE HAS BEEN CONQUERED!"));

console.log("  ✔ Rabbithole Game 1 (7 questions, bilingual, hints) verified.");

// -----------------------------------------------------------------------------
// AUDIT SECTION 5: RABBITHOLE GAME 2 (.zshrc -> rabbithole2.sh -> CREDITS)
// -----------------------------------------------------------------------------
console.log(
  "▶ [5/8] Auditing Subterranean Discovery (.zshrc -> rabbithole2.sh -> Credits)...",
);

const vfsClean = new VirtualFileSystem("tr");
let cleanOut = "";
const dClean = new CommandDispatcher({
  vfs: vfsClean,
  rabbithole: new RabbitholeGame(),
  snake: new SnakeGame({}),
  history: [],
  outputEl: {},
  appendOutput: (html) => {
    cleanOut += html + "\n";
  },
  clearOutput: () => {
    cleanOut = "";
  },
  setPromptBadge: () => {},
});

dClean.execute("echo 'export MOTD_FORMAT=\"rich_html\"' > ~/.zshrc");
dClean.execute("zsh");
assert.equal(vfsClean.isShellConfigPatched(), true);
assert(vfsClean.getNode("/home/fusuy/rabbithole2.sh") !== null);

cleanOut = "";
dClean.execute("sh rabbithole2.sh");
assert(
  cleanOut.includes("SYNTHETIC PROTOCOL CONVERGENCE") ||
    cleanOut.includes("rabbithole2-victory-container"),
);
assert.equal(vfsClean.isProcUnlocked(), true);

cleanOut = "";
dClean.execute("credits");
assert(!cleanOut.includes("ERİŞİM ENGELLENDİ"));

console.log("  ✔ Subterranean discovery & credits sequence verified.");

// -----------------------------------------------------------------------------
// AUDIT SECTION 6: CRYPTOGRAPHIC VICTORY TOKEN & PROOFER PARITY
// -----------------------------------------------------------------------------
console.log(
  "▶ [6/8] Auditing HMAC-SHA256 Victory Token & Sandbox Proofer Parity...",
);

const token = generateVictoryToken();
assert(token.startsWith("RABBITHOLE-"));
const parts = token.split("-");
assert.equal(parts.length, 4);

const vRes = verifyVictoryToken(token);
assert.equal(vRes.valid, true);
assert(vRes.timestampSec > 1700000000);
assert(vRes.nonce.startsWith("0x"));

const tamperedToken = `${parts[0]}-${parts[1]}-${parts[2]}-FFFFFFFF`;
const failTamper = verifyVictoryToken(tamperedToken);
assert.equal(failTamper.valid, false);

assert.equal(RABBITHOLE_STORAGE_KEYS.VICTORY_TOKEN, "_sys_vt_7a");
assert.equal(RABBITHOLE_STORAGE_KEYS.PROC_UNLOCKED, "_sys_p_8f");
assert.equal(RABBITHOLE_STORAGE_KEYS.RABBITHOLE_CLEARED, "_sys_k_c9");

console.log("  ✔ HMAC-SHA256 Token & Sandbox Proofer parity verified.");

// -----------------------------------------------------------------------------
// AUDIT SECTION 7: MULTI-TIER DIFFICULTY MODES & TYPO SUGGESTIONS
// -----------------------------------------------------------------------------
console.log(
  "▶ [7/8] Auditing Multi-Tier Difficulty Modes (Beginner, Intermediate, Expert)...",
);

// 7.1 Difficulty State & Cycling
assert.equal(getTerminalDifficulty(), "expert", "base default difficulty is expert");
setTerminalDifficulty("beginner");
assert.equal(getTerminalDifficulty(), "beginner");

const next1 = cycleTerminalDifficulty();
assert.equal(next1, "intermediate");

const next2 = cycleTerminalDifficulty();
assert.equal(next2, "expert");

const next3 = cycleTerminalDifficulty();
assert.equal(next3, "godmode");

const next4 = cycleTerminalDifficulty();
assert.equal(next4, "beginner");

// 7.2 Fuzzy Typo Suggestion Engine
const available = [
  "help",
  "ls",
  "clear",
  "whoami",
  "projects",
  "rabbithole",
  "snake",
  "cat",
];
const s1 = getCommandSuggestions("lss", available, "beginner");
assert.deepEqual(s1, ["ls"]);

const s2 = getCommandSuggestions("sl", available, "beginner");
assert.deepEqual(s2, ["ls"]);

const s3 = getCommandSuggestions("claer", available, "beginner");
assert.deepEqual(s3, ["clear"]);

const s4 = getCommandSuggestions("whomi", available, "beginner");
assert.deepEqual(s4, ["whoami"]);

const s5 = getCommandSuggestions("proj", available, "beginner");
assert.deepEqual(s5, ["projects"]);

// 7.3 CLI Difficulty Command Dispatcher
setTerminalDifficulty("beginner");
trOut = "";
dTr.execute("difficulty");
assert(trOut.includes("TERMİNAL ZORLUK SEVİYESİ") && trOut.includes("ÇAYLAK"));

trOut = "";
dTr.execute("difficulty expert");
assert.equal(getTerminalDifficulty(), "expert");
assert(
  trOut.includes("Zorluk seviyesi güncellendi") && trOut.includes("UZMAN"),
);

trOut = "";
dTr.execute("difficulty invalid_mode");
assert(trOut.includes("Geçersiz zorluk seviyesi"));

// 7.4 Beginner vs Expert Command Error Formats
setTerminalDifficulty("beginner");
trOut = "";
dTr.execute("lss");
assert(
  trOut.includes("Bunu mu demek istediniz") && trOut.includes("term-chip"),
);

setTerminalDifficulty("expert");
trOut = "";
dTr.execute("lss");
assert(
  trOut.includes("yusufsh: komut bulunamadı") &&
    !trOut.includes("Bunu mu demek istediniz"),
);

// 7.5 Welcome Banner Generation
const bannerBeg = getWelcomeBannerHtml("tr", "beginner");
assert(bannerBeg.includes("term-chip") && bannerBeg.includes("BAŞLANGIÇ MODU"));

const bannerExp = getWelcomeBannerHtml("tr", "expert");
assert(
  bannerExp.includes("EXPERT HACKER MODE") && !bannerExp.includes("term-chip"),
);

// Reset back to expert as base default
setTerminalDifficulty("expert");

console.log("  ✔ Multi-tier difficulty modes & fuzzy typo engine verified.");

// -----------------------------------------------------------------------------
// AUDIT SECTION 8: 9-STEP GUIDED TOUR STATE & 6-STEP SANDBOX TOUR
// -----------------------------------------------------------------------------
console.log("▶ [8/8] Auditing Guided Tour & CLI Command Integration...");

// 8.1 Global Tour Steps Validation
assert.equal(TOUR_STEPS.length, 9);
const stepIds = TOUR_STEPS.map((s) => s.id);
assert.deepEqual(stepIds, [
  "top_navigation",
  "sandboxes_section",
  "sandbox_particle_physics",
  "sandbox_chiptune_synth",
  "all_sandboxes_catalog",
  "viblog_section",
  "discussions_section",
  "terminal_cli_tutorial",
  "whoami_conclusion",
]);

for (const step of TOUR_STEPS) {
  assert(step.titleTr && step.titleEn);
  assert(step.descTr && step.descEn);
  assert(step.targetSelector);
}

// 8.2 Tour Manager Progression
globalTour.reset();
assert.equal(globalTour.isRunning, false);
assert.equal(globalTour.isCompleted(), false);

globalTour.start(0);
assert.equal(globalTour.isRunning, true);
assert.equal(globalTour.stepIndex, 0);
assert.equal(globalTour.currentStep?.id, "top_navigation");

globalTour.next(); // Step 1 -> 2 (sandboxes_section)
assert.equal(globalTour.stepIndex, 1);
assert.equal(globalTour.currentStep?.id, "sandboxes_section");

globalTour.next(); // Step 2 -> 3 (sandbox_particle_physics)
assert.equal(globalTour.stepIndex, 2);
assert.equal(globalTour.currentStep?.id, "sandbox_particle_physics");

globalTour.next(); // Step 3 -> 4 (sandbox_chiptune_synth)
assert.equal(globalTour.stepIndex, 3);
assert.equal(globalTour.currentStep?.id, "sandbox_chiptune_synth");

globalTour.prev(); // Step 4 -> 3
assert.equal(globalTour.stepIndex, 2);

globalTour.start(8); // Jump to step 9 (whoami_conclusion)
assert.equal(globalTour.stepIndex, 8);
assert.equal(globalTour.currentStep?.id, "whoami_conclusion");

globalTour.next(); // Finishing tour
assert.equal(globalTour.isRunning, false);
assert.equal(globalTour.isCompleted(), true);

// 8.3 Terminal CLI `tour` Command Execution
trOut = "";
dTr.execute("tour");
assert(
  trOut.includes("Görsel Rehber Tur Başlatılıyor") &&
    trOut.includes("Terminal arka plana alınıyor"),
);

enOut = "";
dEn.execute("tour");
assert(
  enOut.includes("Launching Visual Guided Tour") &&
    enOut.includes("Terminal minimizing"),
);

// 8.4 Teleport Navigation & Cross-Page State
assert.equal(typeof isDirectoryPage, "function");
assert.equal(typeof launchGuidedTour, "function");
assert.equal(typeof launchSandboxTour, "function");
assert.equal(TOUR_STORAGE_KEYS.PENDING_TOUR_STEP, "_sys_pending_tour_step");
assert.equal(TOUR_STORAGE_KEYS.RETURN_TOUR_STEP, "_sys_tour_return_step");

// 8.5 Sandbox Deep-Dive Mode (6 Steps)
assert.equal(SANDBOX_TOUR_STEPS.length, 6);
assert.equal(SANDBOX_TOUR_STEPS[0].id, "sandbox_hud_controls");
assert.equal(SANDBOX_TOUR_STEPS[1].id, "sandbox_learning_vault");
assert.equal(SANDBOX_TOUR_STEPS[2].id, "sandbox_menu_viblog");
assert.equal(SANDBOX_TOUR_STEPS[3].id, "sandbox_menu_discussions");
assert.equal(SANDBOX_TOUR_STEPS[4].id, "sandbox_terminal_tutorial");
assert.equal(SANDBOX_TOUR_STEPS[5].id, "sandbox_whoami_conclusion");

globalTour.start(0, "sandbox");
assert.equal(globalTour.mode, "sandbox");
assert.equal(globalTour.totalSteps, 6);
assert.equal(globalTour.currentStep?.id, "sandbox_hud_controls");
globalTour.next();
assert.equal(globalTour.currentStep?.id, "sandbox_learning_vault");
globalTour.next();
assert.equal(globalTour.currentStep?.id, "sandbox_menu_viblog");
globalTour.next();
assert.equal(globalTour.currentStep?.id, "sandbox_menu_discussions");
globalTour.next();
assert.equal(globalTour.currentStep?.id, "sandbox_terminal_tutorial");
globalTour.next();
assert.equal(globalTour.currentStep?.id, "sandbox_whoami_conclusion");
globalTour.finish();
assert.equal(globalTour.isRunning, false);

console.log(
  "  ✔ Guided Tour (Global 9-step & Sandbox 6-step) & CLI integration verified.",
);

console.log(
  "\n================================================================",
);
console.log("🏆 100% OF AUDIT CHECKS & TESTS PASSED (EXIT CODE 0)");
console.log(
  "================================================================\n",
);
