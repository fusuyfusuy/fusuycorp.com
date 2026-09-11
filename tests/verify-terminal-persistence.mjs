import assert from "node:assert/strict";
import { VirtualFileSystem } from "../src/utils/terminal/vfs.ts";
import { CommandDispatcher } from "../src/utils/terminal/commands.ts";
import { TerminalSessionStore } from "../src/utils/terminal/session.ts";
import { warnOnce } from "../src/utils/terminal/diagnostics.ts";
import { RabbitholeGame } from "../src/utils/terminal/rabbithole.ts";
import { SnakeGame } from "../src/utils/terminal/snake.ts";

console.log(
  "🧪 [TERMINAL PERSISTENCE AUDIT]: Verifying Page-Independent Terminal Session Persistence...",
);

// Mock browser storage & window environments
const mockSessionStorage = new Map();
const mockLocalStorage = new Map();

globalThis.sessionStorage = {
  getItem: (key) => mockSessionStorage.get(key) || null,
  setItem: (key, val) => mockSessionStorage.set(key, String(val)),
  removeItem: (key) => mockSessionStorage.delete(key),
  clear: () => mockSessionStorage.clear(),
};

globalThis.localStorage = {
  getItem: (key) => mockLocalStorage.get(key) || null,
  setItem: (key, val) => mockLocalStorage.set(key, String(val)),
  removeItem: (key) => mockLocalStorage.delete(key),
  clear: () => mockLocalStorage.clear(),
};

globalThis.window = {
  __terminalSession__: undefined,
  dispatchEvent: () => true,
};

// 1. Test TerminalSessionStore core contract
console.log("  1. Testing TerminalSessionStore save & load roundtrip...");
TerminalSessionStore.isPurged = false;
const mockState = {
  version: 1,
  outputHtml:
    '<div class="line">Output 1</div><div class="line">Output 2</div>',
  history: ["help", "ls -la", "cd /etc", "cat /etc/hosts"],
  cwd: "/etc",
  env: {
    USER: "fusuy",
    MOTD_FORMAT: "rich_html",
    CUSTOM_VAR: "CYBERPUNK_2026",
  },
  aliases: { ll: "ls -la", mytree: "tree /home" },
  lastExitCode: 0,
  isOpen: true,
  isFullscreen: false,
  promptBadge: "👑",
  customPromptText: null,
  rabbitholeState: "idle",
  rabbitholeStage2Step: 0,
  isGenesisGateActive: false,
  theme: "cyberpunk",
  isCrtEnabled: true,
};

TerminalSessionStore.save(mockState);
const loadedState = TerminalSessionStore.load();
assert.ok(loadedState, "Loaded session is not null");
assert.equal(
  loadedState.cwd,
  "/etc",
  "Preserved working directory across session",
);
assert.equal(loadedState.history.length, 4, "Preserved command history array");
assert.equal(
  loadedState.env.CUSTOM_VAR,
  "CYBERPUNK_2026",
  "Preserved custom shell environment variables",
);
assert.equal(
  loadedState.aliases.mytree,
  "tree /home",
  "Preserved user-defined command aliases",
);
assert.equal(
  loadedState.promptBadge,
  "👑",
  "Preserved royal crown prompt badge",
);
assert.equal(loadedState.isOpen, true, "Preserved drawer open state");
console.log("✓ TerminalSessionStore serialization & deserialization verified");

// 2. Simulate Page Navigation from /dict to /viblog
console.log(
  "  2. Simulating navigation flow: Commands on Page A (/dict) -> Navigation to Page B (/viblog)...",
);

// PAGE A (/dict) Session Initialization
const vfsA = new VirtualFileSystem("en");
const rabbitholeA = new RabbitholeGame();
let outputA = "";
const historyA = [];

const dispatcherA = new CommandDispatcher({
  vfs: vfsA,
  rabbithole: rabbitholeA,
  snake: new SnakeGame({}),
  history: historyA,
  outputEl: {},
  appendOutput: (h) => {
    outputA += h;
  },
  clearOutput: () => {
    outputA = "";
  },
  setPromptBadge: () => {},
  setPromptText: () => {},
});

// User executes commands on /dict
dispatcherA.execute("cd /etc");
assert.equal(vfsA.cwd, "/etc", "Page A cwd updated to /etc");

dispatcherA.execute('export PROJECT_CODENAME="ANTIGRAVITY_WORKBENCH"');
dispatcherA.execute('alias sysinfo="neofetch"');
dispatcherA.execute("touch /home/fusuy/session_test.txt");
vfsA.writeFile(
  "/home/fusuy/session_test.txt",
  "Preserved across page navigation!",
);

// Persist session before page transition
TerminalSessionStore.save({
  version: 1,
  outputHtml: outputA,
  history: [
    "cd /etc",
    'export PROJECT_CODENAME="ANTIGRAVITY_WORKBENCH"',
    'alias sysinfo="neofetch"',
  ],
  cwd: vfsA.cwd,
  env: dispatcherA.getEnv(),
  aliases: dispatcherA.getAliases(),
  lastExitCode: dispatcherA.lastExitCode,
  isOpen: true,
  isFullscreen: false,
  promptBadge: "👑",
  customPromptText: null,
  rabbitholeState: rabbitholeA.state,
  rabbitholeStage2Step: rabbitholeA.stage2Step,
  isGenesisGateActive: dispatcherA.isGenesisGateActive,
});

// PAGE B (/viblog) - New component mount after navigation
const vfsB = new VirtualFileSystem("en");
const rabbitholeB = new RabbitholeGame();
let outputB = "";
const historyB = [];

const dispatcherB = new CommandDispatcher({
  vfs: vfsB,
  rabbithole: rabbitholeB,
  snake: new SnakeGame({}),
  history: historyB,
  outputEl: {},
  appendOutput: (h) => {
    outputB += h;
  },
  clearOutput: () => {
    outputB = "";
  },
  setPromptBadge: () => {},
  setPromptText: () => {},
});

// Hydrate Page B from stored session
const sessionForPageB = TerminalSessionStore.load();
assert.ok(sessionForPageB, "Page B retrieves active session");

outputB = sessionForPageB.outputHtml;
historyB.push(...sessionForPageB.history);
vfsB.cwd = sessionForPageB.cwd;
dispatcherB.hydrateState({
  env: sessionForPageB.env,
  aliases: sessionForPageB.aliases,
  lastExitCode: sessionForPageB.lastExitCode,
  isGenesisGateActive: sessionForPageB.isGenesisGateActive,
});

// Verify Page B has exact state from Page A
assert.equal(vfsB.cwd, "/etc", "Page B starts in /etc (preserved from Page A)");
assert.equal(
  dispatcherB.getEnv().PROJECT_CODENAME,
  "ANTIGRAVITY_WORKBENCH",
  "Environment variable preserved across pages",
);
assert.equal(
  dispatcherB.getAliases().sysinfo,
  "neofetch",
  "Shell alias preserved across pages",
);
assert.equal(historyB.length, 3, "Command history preserved across pages");

const testFile = vfsB.readFile("/home/fusuy/session_test.txt");
assert.equal(
  testFile.success,
  true,
  "File created on Page A is accessible on Page B",
);
assert.equal(
  testFile.content,
  "Preserved across page navigation!",
  "File content intact on Page B",
);

console.log("✓ Cross-page navigation simulation verified: 100% state parity");

// 3. Diagnostics channel: a swallowed persistence failure must be observable, once
console.log("  3. Testing terminal diagnostics channel (warnOnce)...");
const capturedWarnings = [];
const realWarn = console.warn;
console.warn = (...args) => capturedWarnings.push(args.join(" "));

warnOnce("diagnostics:test-dedupe", new Error("quota exceeded"));
warnOnce("diagnostics:test-dedupe", new Error("quota exceeded"));
assert.equal(
  capturedWarnings.length,
  1,
  "warnOnce emits at most once per unique scope",
);
assert.ok(
  capturedWarnings[0].includes("diagnostics:test-dedupe"),
  "warnOnce names the scope",
);
assert.ok(
  capturedWarnings[0].includes("quota exceeded"),
  "warnOnce carries the error message",
);

const realSetItem = globalThis.sessionStorage.setItem;
globalThis.sessionStorage.setItem = () => {
  throw new Error("QuotaExceededError");
};
TerminalSessionStore.isPurged = false;
TerminalSessionStore.save(mockState);
globalThis.sessionStorage.setItem = realSetItem;
const saveWarnings = capturedWarnings.filter((w) => w.includes("session:save"));
assert.equal(
  saveWarnings.length,
  1,
  "session:save persistence loss is reported exactly once",
);
assert.ok(
  saveWarnings[0].includes("QuotaExceededError"),
  "session:save warning carries the storage error message",
);

console.warn = realWarn;
assert.equal(
  TerminalSessionStore.load().cwd,
  "/etc",
  "Failed persistence never changes observable session behaviour",
);
console.log(
  "✓ Diagnostics channel verified: one-shot, scope-tagged, non-blocking, control-flow neutral",
);

console.log(
  "==============================================================================",
);
console.log("🏆 PAGE-INDEPENDENT TERMINAL PERSISTENCE 100% VERIFIED (EXIT 0)");
console.log(
  "==============================================================================",
);
