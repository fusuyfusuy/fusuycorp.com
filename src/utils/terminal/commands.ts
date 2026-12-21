import type {
  CommandContext,
  ExecutionContext,
  CommandResult,
  ManPage,
} from "./types.ts";
import { CommandRegistry } from "./registry.ts";
import { ProcessManager } from "./process.ts";
import { ShellLexer, ShellEvaluator } from "./ast.ts";
import { coreCommands } from "./modules/core.ts";
import { fsCommands } from "./modules/fs.ts";
import { textCommands } from "./modules/text.ts";
import { sysCommands } from "./modules/sys.ts";
import { uiCommands } from "./modules/ui.ts";
import { appCommands, FORTUNES } from "./modules/apps.ts";
import { punkCommands } from "./modules/punk.ts";
import { verifyVictoryToken } from "./rabbithole.ts";
import { escapeHtml } from "./ansi.ts";
import { TerminalSessionStore } from "./session.ts";
import { warnOnce } from "./diagnostics.ts";

import {
  getOrAssignUserIdentity,
  DEFAULT_HOSTNAME,
  type SciFiIdentity,
} from "./identities.ts";
import { setTerminalDifficulty } from "./difficulty.ts";

export type {
  CommandContext,
  ExecutionContext,
  CommandResult,
  ManPage,
  SciFiIdentity,
};
export { FORTUNES, getOrAssignUserIdentity };

// Global registry instance initialized with all modular domain commands
export function createDefaultRegistry(): CommandRegistry {
  const registry = new CommandRegistry();
  const allModules = [
    ...coreCommands,
    ...fsCommands,
    ...textCommands,
    ...sysCommands,
    ...uiCommands,
    ...appCommands,
    ...punkCommands,
  ];

  for (const cmd of allModules) {
    registry.register(cmd);
  }

  return registry;
}

export const defaultRegistry = createDefaultRegistry();
export const MAN_PAGES: Record<string, ManPage> = defaultRegistry.getManPages();

// Env keys derived from the persisted sci-fi identity (see constructor). These are
// carried across ground-zero resets while every other custom var/alias is purged.
export const IDENTITY_ENV_KEYS = [
  "USER",
  "LOGNAME",
  "HOSTNAME",
  "TOKEN",
  "ALIAS",
  "UID",
  "GID",
  "GROUP",
  "GROUPS",
  "NEURAL_LINK",
  "SPECIALTY",
  "CLEARANCE",
  "UNIVERSE",
  "UNIVERSE_ICON",
  "QUOTE",
  "INVENTORY",
  "THREAT_RATING",
  "HOMEWORLD",
] as const;

export function carryIdentityEnv(
  prev: Record<string, string>,
): Record<string, string> {
  const carried: Record<string, string> = {};
  for (const key of IDENTITY_ENV_KEYS) {
    const val = prev[key];
    if (val !== undefined) carried[key] = val;
  }
  return carried;
}

// Clears terminal-owned browser keys back to ground zero: difficulty (reset to
// experienced), guided-tour progress/banner flags, and the CRT scanline toggle.
// (Theme rides in the terminal session, which reset flows clear separately.)
export function clearTerminalOwnedStorage(): void {
  setTerminalDifficulty("experienced");
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.removeItem("yusuf_terminal_crt");
    } catch (err) {
      warnOnce("commands:crt-remove", err, "yusuf_terminal_crt");
    }
  }
}

export class CommandDispatcher {
  ctx: CommandContext;
  isGenesisGateActive = false;
  lastExitCode = 0;

  private registry: CommandRegistry;
  private evaluator: ShellEvaluator;
  private processManager: ProcessManager;

  private env: Record<string, string>;

  private aliases: Record<string, string> = {
    ll: "ls -la",
    la: "ls -a",
    cls: "clear",
  };

  constructor(ctx: CommandContext, registry?: CommandRegistry) {
    this.ctx = ctx;
    this.registry = registry || defaultRegistry;
    this.evaluator = new ShellEvaluator(this.registry);
    this.processManager = new ProcessManager();

    const ident = getOrAssignUserIdentity();
    this.env = {
      USER: ident?.username || "anonymous",
      LOGNAME: ident?.username || "anonymous",
      HOSTNAME: ident?.hostname || DEFAULT_HOSTNAME,
      HOME: "/home/fusuy",
      SHELL: "/bin/zsh",
      TERM: "xterm-256color",
      LANG: "en_US.UTF-8",
      PATH: "/bin:/usr/bin:/usr/local/bin",
      EDITOR: "vim",
      PAGER: "less",
      TOKEN: ident?.token || "VOID-0xDE-AD77",
      ALIAS: ident?.alias || "Cyber-Drifter",
      UID: String(ident?.uid || 1337),
      GID: String(ident?.gid || 1337),
      GROUP: ident?.group || "netrunners",
      GROUPS: Array.isArray(ident?.groups)
        ? ident.groups.join(",")
        : ident?.group || "netrunners",
      NEURAL_LINK: ident?.neuralLink || "tty/neural-link-0 (Cortex Sub-Mesh)",
      SPECIALTY: ident?.specialty || "Military-Grade ICE Penetration",
      CLEARANCE: ident?.clearanceLevel || "⚡ [NETRUNNER CLASS-3]",
      UNIVERSE: ident?.universe || "Sci-Fi",
      UNIVERSE_ICON: ident?.universeIcon || "⚡",
      QUOTE: ident?.quote || "In the neon rain, all code returns to silence.",
      INVENTORY: Array.isArray(ident?.inventory)
        ? ident.inventory.join(", ")
        : "",
      THREAT_RATING: ident?.threatRating || "Class-3 Active Netrunner",
      HOMEWORLD: ident?.homeworld || "Subterranean Sector",
    };
  }

  getCommandList(): string[] {
    return this.registry.getNames();
  }

  getProcessManager(): ProcessManager {
    return this.processManager;
  }

  getEnv(key?: string): any {
    if (key) return this.env[key];
    return { ...this.env };
  }

  getAliases(): Record<string, string> {
    return { ...this.aliases };
  }

  exportState(): {
    env: Record<string, string>;
    aliases: Record<string, string>;
    lastExitCode: number;
    isGenesisGateActive: boolean;
  } {
    return {
      env: { ...this.env },
      aliases: { ...this.aliases },
      lastExitCode: this.lastExitCode,
      isGenesisGateActive: this.isGenesisGateActive,
    };
  }

  hydrateState(state: {
    env?: Record<string, string>;
    aliases?: Record<string, string>;
    lastExitCode?: number;
    isGenesisGateActive?: boolean;
  }): void {
    // Stored env/aliases REPLACE fresh defaults wholesale so an unset var/alias
    // stays unset after reload instead of resurrecting from defaults.
    if (state.env) this.env = { ...state.env };
    if (state.aliases) this.aliases = { ...state.aliases };
    if (state.lastExitCode !== undefined)
      this.lastExitCode = state.lastExitCode;
    if (state.isGenesisGateActive !== undefined)
      this.isGenesisGateActive = state.isGenesisGateActive;
  }

  reset(): void {
    this.isGenesisGateActive = false;
    this.lastExitCode = 0;
    const carriedIdentity = carryIdentityEnv(this.env);
    this.env = {
      USER: "fusuy",
      HOME: "/home/fusuy",
      SHELL: "/bin/zsh",
      TERM: "xterm-256color",
      LANG: "en_US.UTF-8",
      PATH: "/bin:/usr/bin:/usr/local/bin",
      EDITOR: "vim",
      PAGER: "less",
      HOSTNAME: "workbench",
      ...carriedIdentity,
    };
    this.aliases = {
      ll: "ls -la",
      la: "ls -a",
      cls: "clear",
    };
    clearTerminalOwnedStorage();
    this.processManager.abortForeground();
    this.ctx.stopAllModals?.();
    if (this.ctx.tmux?.isSplitActive) {
      this.ctx.tmux.closeSplit();
    }
    this.ctx.vfs.reset();
    this.ctx.history.length = 0;
    if (this.ctx.rabbithole) {
      this.ctx.rabbithole.state = "idle";
      this.ctx.rabbithole.stage2Step = 0;
    }
    if (this.ctx.setPromptBadge) this.ctx.setPromptBadge("");
    if (this.ctx.setPromptText) this.ctx.setPromptText(null);
  }

  private getExecutionContext(
    stdinText: string | null = null,
    signal?: AbortSignal,
  ): ExecutionContext {
    return {
      vfs: this.ctx.vfs,
      env: this.env,
      aliases: this.aliases,
      stdinText,
      signal,
      lastExitCode: this.lastExitCode,
      ctx: this.ctx,
      dispatcher: this,
      spawnProcess: (cmd, runner) => this.processManager.spawn(cmd, runner),
      executeCommand: (raw) => this.execute(raw),
    };
  }

  public interrupt(): void {
    this.processManager.abortForeground();
  }

  execute(rawInput: string): void {
    const trimmed = rawInput.trim();
    if (!trimmed) return;

    // 0. Unconditional Full Reset Interception
    if (trimmed === "full-reset" || trimmed.startsWith("full-reset ")) {
      const parts = trimmed.split(" ");
      const args = parts.slice(1);
      const isFull = args.includes("--full") || args.includes("-f");
      this.reset();
      TerminalSessionStore.clear();
      this.ctx.clearOutput();

      if (isFull) {
        TerminalSessionStore.purge();
        const purgeScopedLocalStorage = () => {
          if (typeof localStorage === "undefined") return;
          const prefixes = ["_sys_", "yusuf_", "fusuy_"];
          const toRemove: string[] = [];
          try {
            if (typeof localStorage.key === "function" && typeof localStorage.length === "number") {
              for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (k && prefixes.some((p) => k.startsWith(p))) {
                  toRemove.push(k);
                }
              }
            } else {
              for (const k of Object.keys(localStorage)) {
                if (prefixes.some((p) => k.startsWith(p))) {
                  toRemove.push(k);
                }
              }
            }
            for (const k of toRemove) {
              localStorage.removeItem(k);
            }
          } catch {
            // ignore storage access errors
          }
        };
        purgeScopedLocalStorage();
        if (typeof sessionStorage !== "undefined") sessionStorage.clear();
        if (typeof window !== "undefined") {
          (window as any).__terminalIsPurged = true;
          window.dispatchEvent(
            new CustomEvent("terminal-set-theme", {
              detail: { theme: "cyberpunk" },
            }),
          );
          setTimeout(() => {
            purgeScopedLocalStorage();
            if (typeof sessionStorage !== "undefined") sessionStorage.clear();
            TerminalSessionStore.clear();
            if (
              typeof window !== "undefined" &&
              window.location &&
              typeof window.location.reload === "function"
            ) {
              window.location.reload();
            }
          }, 700);
        }
        this.ctx.appendOutput(`
<div class="p-4 bg-black border-2 border-[#ff2a85] text-neutral-200 font-mono space-y-2 my-2 shadow-[0_0_25px_rgba(255,42,133,0.4)] animate-pulse">
  <div class="text-[#ff2a85] font-black text-sm flex items-center space-x-2">
    <span>⚠️</span>
    <span>// FACTORY PURGE: COMPLETE WEBPAGE STATE ZEROED</span>
  </div>
  <p class="text-xs text-neutral-300">
    All browser storage (<code class="text-[#ffe600]">localStorage</code> & <code class="text-[#00f0ff]">sessionStorage</code>), sandbox presets, and terminal sessions have been eradicated.
  </p>
  <div class="text-[11px] text-[#00f0ff] font-bold">
    Re-hydrating initial layout and reloading environment in 700ms...
  </div>
</div>`);
        return;
      }

      this.ctx.appendOutput(`
<div class="p-3 bg-black border border-[#10b981] text-neutral-200 font-mono space-y-1.5 my-1">
  <div class="text-[#10b981] font-bold text-xs flex items-center space-x-2">
    <span>⚡</span>
    <span>[SYSTEM]: Terminal state reset to ground zero.</span>
  </div>
  <div class="text-neutral-400 text-[11px]">
    Virtual filesystem restored, environment variables refreshed, and session cache cleared. (Use <code class="text-[#ffe600]">full-reset --full</code> to purge entire site storage).
  </div>
</div>`);
      return;
    }

    // 1. Genesis Gate Interception
    if (this.isGenesisGateActive) {
      this.handleGenesisGate(trimmed);
      return;
    }

    // 2. Rabbithole Interception
    if (this.ctx.rabbithole.state !== "idle") {
      this.handleRabbithole(trimmed);
      return;
    }

    const { signal } = this.processManager.createForegroundContext();
    const chains = ShellLexer.parseChains(trimmed);

    for (let i = 0; i < chains.length; i++) {
      if (signal.aborted) break;
      const chain = chains[i];

      if (chain.type === "and" && this.lastExitCode !== 0) {
        continue;
      }
      if (chain.type === "or" && this.lastExitCode === 0) {
        continue;
      }

      const execCtx = this.getExecutionContext(null, signal);
      // Run pipeline synchronously via AST evaluator
      this.lastExitCode = this.evaluator.evalPipeline(chain.pipeline, execCtx);
    }
  }

  evalCommand(tokens: string[], stdinText: string | null): CommandResult {
    const execCtx = this.getExecutionContext(stdinText);
    const res = this.evaluator.evalSingleCommand(tokens, stdinText, execCtx);
    this.lastExitCode = res.exitCode ?? 0;
    return res;
  }

  private async handleGenesisGate(trimmed: string): Promise<void> {
    const lower = trimmed.toLowerCase();
    if (
      lower === "exit" ||
      lower === "quit" ||
      lower === "back" ||
      lower === "q" ||
      lower === "abort"
    ) {
      this.isGenesisGateActive = false;
      if (this.ctx.setPromptText) this.ctx.setPromptText(null);
      this.ctx.appendOutput(
        '<div class="text-neutral-400 font-mono py-1">// Genesis Token Gate closed. Returned to Unix shell.</div>',
      );
      return;
    }

    const res = verifyVictoryToken(trimmed);
    if (res.valid) {
      this.isGenesisGateActive = false;
      if (this.ctx.setPromptText) this.ctx.setPromptText(null);

      let decryptedPayload = "";
      try {
        const { decryptGenesisChronicle } = await import(
          "../../data/genesisPayload.ts"
        );
        decryptedPayload = decryptGenesisChronicle(trimmed);
      } catch {
        decryptedPayload = "# Error decrypting genesis session payload.";
      }

      if (typeof window !== "undefined") {
        // SAFETY: `__GENESIS_PAYLOAD__` is a project-owned global set here and read only by the
        // transcript download button's inline handler rendered just below. TS's DOM lib cannot
        // know about custom globals, so the shape is asserted at this one write site.
        (
          window as unknown as { __GENESIS_PAYLOAD__: string }
        ).__GENESIS_PAYLOAD__ = decryptedPayload;
      }

      this.ctx.appendOutput(`
<div class="p-6 bg-gradient-to-b from-neutral-950 via-black to-neutral-950 border-3 border-[#10b981] text-neutral-200 font-mono space-y-4 my-2 shadow-[0_0_35px_rgba(16,185,129,0.3)]">
  <div class="flex items-center justify-between border-b border-green-800 pb-2.5">
    <span class="text-base font-black text-green-400 uppercase tracking-wide flex items-center space-x-2"><span>🔓</span><span>// GENESIS SESSION ARCHIVE DECRYPTED & AUTHENTICATED</span></span>
    <span class="text-xs bg-green-400 text-black px-2 py-0.5 font-bold">LEVEL ROOT</span>
  </div>
  <div class="p-3 bg-neutral-900 border border-neutral-700 text-xs font-mono space-y-1">
    <div><strong class="text-[#ffe600]">Solved At:</strong> <span class="text-white">${res.solveDateLocal || "Verified"}</span></div>
    <div><strong class="text-[#ff2a85]">Cryptographic Status:</strong> <span class="text-green-400">HMAC-SHA256 Signature Verified</span></div>
  </div>

  <div class="space-y-2">
    <div class="flex items-center justify-between text-xs text-neutral-400">
      <span>Unredacted 2500-step Genesis Conversation Stream:</span>
      <button
        onclick="(function(){ const blob = new Blob([window.__GENESIS_PAYLOAD__ || ''], {type: 'text/markdown'}); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'genesis-session-transcript.md'; a.click(); })()"
        class="px-3 py-1 bg-green-400 hover:bg-green-300 text-black font-black text-[11px] uppercase cursor-pointer transition-all">
        📥 Download Markdown Transcript (.md)
      </button>
    </div>

    <div class="h-80 overflow-y-auto bg-black p-4 border border-neutral-800 text-[11px] text-neutral-300 whitespace-pre-wrap font-mono select-text leading-relaxed">
${escapeHtml(decryptedPayload)}
    </div>
  </div>
</div>`);
    } else {
      this.ctx.appendOutput(`
<div class="p-3 bg-red-950/40 border border-red-500 text-red-400 font-mono text-xs space-y-1 my-1">
  <div class="font-bold">❌ [HANDSHAKE ERROR]: Token Signature Mismatch</div>
  <div class="text-neutral-300 text-[11px]">Reason: ${res.error || "Invalid token."}</div>
</div>`);
    }
  }

  private handleRabbithole(trimmed: string): void {
    const lang = this.ctx.vfs.lang || "tr";
    const res = this.ctx.rabbithole.handleInput(trimmed, lang);
    this.ctx.appendOutput(res.output);
    if (res.completed) {
      this.ctx.setPromptBadge("👑");
      this.ctx.vfs.unlockSecretFiles();
      if (this.ctx.setPromptText) this.ctx.setPromptText(null);
    } else if (res.exit) {
      if (this.ctx.setPromptText) this.ctx.setPromptText(null);
    } else if (this.ctx.setPromptText)
      this.ctx.setPromptText(this.ctx.rabbithole.getPromptText(lang));
  }
}
