import type { CommandContext, ExecutionContext, CommandResult, ManPage } from './types.ts';
import { CommandRegistry } from './registry.ts';
import { ProcessManager } from './process.ts';
import { ShellLexer, ShellEvaluator } from './ast.ts';
import { coreCommands } from './modules/core.ts';
import { fsCommands } from './modules/fs.ts';
import { textCommands } from './modules/text.ts';
import { sysCommands } from './modules/sys.ts';
import { uiCommands } from './modules/ui.ts';
import { appCommands, FORTUNES } from './modules/apps.ts';
import { verifyVictoryToken } from './rabbithole.ts';
import { decryptGenesisChronicle } from '../../data/genesisPayload.ts';
import { escapeHtml } from './ansi.ts';

export type { CommandContext, ExecutionContext, CommandResult, ManPage };
export { FORTUNES };

// Global registry instance initialized with all modular domain commands
export function createDefaultRegistry(): CommandRegistry {
  const registry = new CommandRegistry();
  const allModules = [
    ...coreCommands,
    ...fsCommands,
    ...textCommands,
    ...sysCommands,
    ...uiCommands,
    ...appCommands
  ];

  for (const cmd of allModules) {
    registry.register(cmd);
  }

  return registry;
}

export const defaultRegistry = createDefaultRegistry();
export const MAN_PAGES: Record<string, ManPage> = defaultRegistry.getManPages();

export class CommandDispatcher {
  ctx: CommandContext;
  isGenesisGateActive = false;
  lastExitCode = 0;

  private registry: CommandRegistry;
  private evaluator: ShellEvaluator;
  private processManager: ProcessManager;

  private env: Record<string, string> = {
    USER: 'fusuy',
    HOME: '/home/fusuy',
    SHELL: '/bin/zsh',
    TERM: 'xterm-256color',
    LANG: 'en_US.UTF-8',
    PATH: '/bin:/usr/bin:/usr/local/bin',
    EDITOR: 'vim',
    PAGER: 'less',
    HOSTNAME: 'workbench'
  };

  private aliases: Record<string, string> = {
    ll: 'ls -la',
    la: 'ls -a',
    cls: 'clear',
    gs: 'git status',
    gl: 'git log',
    gd: 'git diff'
  };

  constructor(ctx: CommandContext, registry?: CommandRegistry) {
    this.ctx = ctx;
    this.registry = registry || defaultRegistry;
    this.evaluator = new ShellEvaluator(this.registry);
    this.processManager = new ProcessManager();
  }

  getCommandList(): string[] {
    return this.registry.getNames();
  }

  getProcessManager(): ProcessManager {
    return this.processManager;
  }

  getEnv(): Record<string, string> {
    return { ...this.env };
  }

  getAliases(): Record<string, string> {
    return { ...this.aliases };
  }

  exportState(): { env: Record<string, string>; aliases: Record<string, string>; lastExitCode: number; isGenesisGateActive: boolean } {
    return {
      env: { ...this.env },
      aliases: { ...this.aliases },
      lastExitCode: this.lastExitCode,
      isGenesisGateActive: this.isGenesisGateActive
    };
  }

  hydrateState(state: { env?: Record<string, string>; aliases?: Record<string, string>; lastExitCode?: number; isGenesisGateActive?: boolean }): void {
    if (state.env) this.env = { ...this.env, ...state.env };
    if (state.aliases) this.aliases = { ...this.aliases, ...state.aliases };
    if (state.lastExitCode !== undefined) this.lastExitCode = state.lastExitCode;
    if (state.isGenesisGateActive !== undefined) this.isGenesisGateActive = state.isGenesisGateActive;
  }

  private getExecutionContext(stdinText: string | null = null, signal?: AbortSignal): ExecutionContext {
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
      executeCommand: (raw) => this.execute(raw)
    };
  }

  execute(rawInput: string): void {
    const trimmed = rawInput.trim();
    if (!trimmed) return;

    // 1. Genesis Gate Interception
    if (this.isGenesisGateActive) {
      this.handleGenesisGate(trimmed);
      return;
    }

    // 2. Rabbithole Interception
    if (this.ctx.rabbithole.state !== 'idle') {
      this.handleRabbithole(trimmed);
      return;
    }

    const { signal } = this.processManager.createForegroundContext();
    const chains = ShellLexer.parseChains(trimmed);

    for (let i = 0; i < chains.length; i++) {
      if (signal.aborted) break;
      const chain = chains[i];

      if (chain.type === 'and' && this.lastExitCode !== 0) {
        continue;
      }
      if (chain.type === 'or' && this.lastExitCode === 0) {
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

  private handleGenesisGate(trimmed: string): void {
    const lower = trimmed.toLowerCase();
    if (lower === 'exit' || lower === 'quit' || lower === 'back' || lower === 'q' || lower === 'abort') {
      this.isGenesisGateActive = false;
      if (this.ctx.setPromptText) this.ctx.setPromptText(null);
      this.ctx.appendOutput('<div class="text-neutral-400 font-mono py-1">// Genesis Token Gate closed. Returned to Unix shell.</div>');
      return;
    }

    const res = verifyVictoryToken(trimmed);
    if (res.valid) {
      this.isGenesisGateActive = false;
      if (this.ctx.setPromptText) this.ctx.setPromptText(null);

      let decryptedPayload = '';
      try {
        decryptedPayload = decryptGenesisChronicle(trimmed);
      } catch {
        decryptedPayload = '# Error decrypting genesis session payload.';
      }

      if (typeof window !== 'undefined') {
        (window as unknown as { __GENESIS_PAYLOAD__: string }).__GENESIS_PAYLOAD__ = decryptedPayload;
      }

      this.ctx.appendOutput(`
<div class="p-6 bg-gradient-to-b from-neutral-950 via-black to-neutral-950 border-3 border-[#10b981] text-neutral-200 font-mono space-y-4 my-2 shadow-[0_0_35px_rgba(16,185,129,0.3)]">
  <div class="flex items-center justify-between border-b border-green-800 pb-2.5">
    <span class="text-base font-black text-green-400 uppercase tracking-wide flex items-center space-x-2"><span>🔓</span><span>// GENESIS SESSION ARCHIVE DECRYPTED & AUTHENTICATED</span></span>
    <span class="text-xs bg-green-400 text-black px-2 py-0.5 font-bold">LEVEL ROOT</span>
  </div>
  <div class="p-3 bg-neutral-900 border border-neutral-700 text-xs font-mono space-y-1">
    <div><strong class="text-[#ffe600]">Solved At:</strong> <span class="text-white">${res.solveDateLocal || 'Verified'}</span></div>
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
  <div class="text-neutral-300 text-[11px]">Reason: ${res.error || 'Invalid token.'}</div>
</div>`);
    }
  }

  private handleRabbithole(trimmed: string): void {
    const res = this.ctx.rabbithole.handleInput(trimmed);
    this.ctx.appendOutput(res.output);
    if (res.completed) {
      this.ctx.setPromptBadge('👑');
      this.ctx.vfs.unlockSecretFiles();
      if (this.ctx.setPromptText) this.ctx.setPromptText(null);
    } else if (res.exit) {
      if (this.ctx.setPromptText) this.ctx.setPromptText(null);
    } else {
      if (this.ctx.setPromptText) this.ctx.setPromptText(this.ctx.rabbithole.getPromptText());
    }
  }
}
