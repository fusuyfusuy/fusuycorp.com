import type { VirtualFileSystem } from './vfs.ts';
import type { RabbitholeGame } from './rabbithole.ts';
import { verifyVictoryToken, runRabbithole2 } from './rabbithole.ts';
import type { SnakeGame } from './snake.ts';
import { decryptGenesisChronicle } from '../../data/genesisPayload.ts';

export interface CommandContext {
  vfs: VirtualFileSystem;
  rabbithole: RabbitholeGame;
  snake: SnakeGame;
  history: string[];
  outputEl: HTMLElement;
  appendOutput: (html: string) => void;
  clearOutput: () => void;
  setPromptBadge: (badge: string) => void;
  setPromptText?: (prompt: string | null) => void;
}

export const FORTUNES = [
  "\"The best code is the code you delete before shipping.\" — Vibe Coding Proverb",
  "\"Simplicity is prerequisite for reliability.\" — Edsger W. Dijkstra",
  "\"Programs must be written for people to read, and only incidentally for machines to execute.\" — Abelson & Sussman",
  "\"Zero jank is not a feature; it is an invariant.\" — Yusuf Akçakaya",
  "\"Talk is cheap. Show me the code.\" — Linus Torvalds",
  "\"Before software can be reusable it first has to be usable.\" — Ralph Johnson",
  "\"Make it work, make it right, make it fast — in that order.\" — Kent Beck",
  "\"The function of good software is to make the complex appear simple.\" — Grady Booch"
];

export class CommandDispatcher {
  ctx: CommandContext;
  isGenesisGateActive = false;

  constructor(ctx: CommandContext) {
    this.ctx = ctx;
  }

  getCommandList(): string[] {
    return [
      'help', 'ls', 'cd', 'cat', 'pwd', 'tree', 'mkdir', 'touch', 'echo',
      'whoami', 'date', 'uname', 'history', 'clear', 'goto', 'neofetch',
      'grep', 'find', 'head', 'tail', 'wc', 'top', 'htop', 'ps', 'uptime',
      'env', 'printenv', 'rot13', 'base64', 'cal', 'who', 'chmod', 'rm',
      'lang', 'cowsay', 'fortune', 'sl', 'matrix', 'snake',
      'sh', 'bash', 'nano', 'theme', 'ping', 'curl', 'coffee', 'sudo', 'starwars', 'exit'
    ];
  }

  execute(rawInput: string): void {
    const trimmed = rawInput.trim();
    if (!trimmed) return;

    // Check if Genesis Token Gate is actively intercepting input
    if (this.isGenesisGateActive) {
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
    <span class="text-base font-black text-green-400 uppercase tracking-wide flex items-center space-x-2">
      <span>🔓</span>
      <span>// GENESIS SESSION ARCHIVE DECRYPTED & AUTHENTICATED</span>
    </span>
    <span class="text-xs bg-green-400 text-black px-2 py-0.5 font-bold">LEVEL ROOT</span>
  </div>

  <div class="p-3 bg-neutral-900 border border-neutral-700 text-xs font-mono space-y-1">
    <div><strong class="text-[#ffe600]">Solved At (Local):</strong> <span class="text-white">${res.solveDateLocal || 'Verified'}</span></div>
    <div><strong class="text-[#00f0ff]">Timestamp (UTC):</strong> <span class="text-white">${res.solveDateIso || 'Verified'}</span></div>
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

  <div class="text-[11px] text-neutral-500 pt-1 border-t border-neutral-900 flex items-center justify-between">
    <span>✔ Returned to standard Unix shell.</span>
    <span>[Type <strong class="text-white">help</strong> for commands]</span>
  </div>
</div>`);
      } else {
        this.ctx.appendOutput(`
<div class="p-3 bg-red-950/40 border border-red-500 text-red-400 font-mono text-xs space-y-1 my-1">
  <div class="font-bold">❌ [HANDSHAKE ERROR]: Cryptographic Token Signature Mismatch</div>
  <div class="text-neutral-300 text-[11px]">Reason: ${res.error || 'Invalid token structure or signature.'}</div>
  <div class="text-neutral-400 text-[10px]">Enter a valid token from Level 3 victory or type <strong class="text-white">exit</strong> to cancel.</div>
</div>`);
      }
      return;
    }

    // Check if Rabbithole game is actively intercepting input
    if (this.ctx.rabbithole.state !== 'idle') {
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
      return;
    }

    // Handle output redirection: > (overwrite) and >> (append)
    const redirMatch = trimmed.match(/^(.*?)\s*(>>|>)\s*([^\s>]+)$/);
    if (redirMatch && !trimmed.startsWith('grep') && !trimmed.startsWith('find')) {
      const baseCmd = redirMatch[1].trim();
      const op = redirMatch[2];
      const targetFile = redirMatch[3].trim();

      if (baseCmd.startsWith('echo ') || baseCmd === 'echo') {
        let content = baseCmd.startsWith('echo ') ? baseCmd.slice(5).trim() : '';
        if ((content.startsWith('"') && content.endsWith('"')) || (content.startsWith("'") && content.endsWith("'"))) {
          content = content.slice(1, -1);
        }
        if (op === '>') {
          const res = this.ctx.vfs.writeFile(targetFile, content);
          if (!res.success) {
            this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">${res.error}</div>`);
          } else {
            this.ctx.appendOutput(`<div class="text-[#00f0ff] font-mono text-xs">// File written: ${escapeHtml(targetFile)}</div>`);
          }
        } else {
          const res = this.ctx.vfs.appendFile(targetFile, content);
          if (!res.success) {
            this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">${res.error}</div>`);
          } else {
            this.ctx.appendOutput(`<div class="text-[#00f0ff] font-mono text-xs">// File appended: ${escapeHtml(targetFile)}</div>`);
          }
        }
        return;
      }
    }

    // Handle direct script execution: e.g. ./rabbithole.sh, ./rabbithole2.sh, or ./genesis_gate.sh
    if (trimmed.startsWith('./') || trimmed.endsWith('.sh') || trimmed.endsWith('.run')) {
      const scriptPath = trimmed.startsWith('./') ? trimmed.slice(2) : trimmed;

      // Easter Egg 2 (True Easter Egg): rabbithole2.sh
      if (scriptPath === 'rabbithole2.sh' || scriptPath.endsWith('/rabbithole2.sh')) {
        const resolvedPath = this.ctx.vfs.normalizePath(trimmed.startsWith('./') ? scriptPath : trimmed);
        const node = this.ctx.vfs.getNode(resolvedPath) || this.ctx.vfs.getNode('/home/fusuy/rabbithole2.sh');
        if (!node) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">sh: ${escapeHtml(trimmed)}: No such file or directory.</div>`);
          return;
        }
        this.ctx.vfs.unlockProcSubsystem();
        const res = runRabbithole2();
        this.ctx.appendOutput(res.output);
        return;
      }

      // Easter Egg 1 (Plain Rabbithole): rabbithole.sh
      if (scriptPath === 'rabbithole.sh' || scriptPath.endsWith('/rabbithole.sh')) {
        const node = this.ctx.vfs.getNode(trimmed.startsWith('./') ? scriptPath : trimmed);
        if (!node) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">sh: ${escapeHtml(trimmed)}: No such file or directory.</div>`);
          return;
        }
        this.ctx.appendOutput(`
<div class="p-3 bg-black border border-[#10b981] font-mono text-xs space-y-1.5 my-1">
  <div class="text-[#10b981] font-bold">⚡ [EXEC]: Running ${escapeHtml(trimmed)} (PID 4096)...</div>
  <div class="text-neutral-300">Connecting to subterranean quantum matrix...</div>
  <div class="text-[#ffe600]">Direct gateway open. Launching Rabbithole Level 1 / 3...</div>
</div>`);
        this.ctx.appendOutput(this.ctx.rabbithole.start());
        if (this.ctx.setPromptText) {
          this.ctx.setPromptText(this.ctx.rabbithole.getPromptText());
        }
        return;
      }

      if (scriptPath === 'genesis_gate.sh' || scriptPath.endsWith('/genesis_gate.sh') || scriptPath.includes('genesis_gate')) {
        const resolvedPath = this.ctx.vfs.normalizePath(trimmed.startsWith('./') ? scriptPath : trimmed);
        const node = this.ctx.vfs.getNode(resolvedPath) || this.ctx.vfs.getNode('/proc/sys/kernel/genesis_gate.sh');
        if (!node) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">sh: ${escapeHtml(trimmed)}: No such file or directory.</div>`);
          return;
        }
        this.isGenesisGateActive = true;
        if (this.ctx.setPromptText) {
          this.ctx.setPromptText('🔑 [GENESIS TOKEN GATE] ❯ ');
        }
        this.ctx.appendOutput(`
<div class="p-4 bg-black border-2 border-[#ffe600] text-neutral-200 font-mono space-y-3 my-2 shadow-[0_0_20px_rgba(255,230,0,0.3)]">
  <div class="flex items-center justify-between border-b border-neutral-800 pb-2">
    <span class="text-sm font-black text-[#ffe600] tracking-wider flex items-center space-x-2">
      <span>🏛️</span>
      <span>// THE GENESIS CRYPTOGRAPHIC VAULT</span>
    </span>
    <span class="text-xs bg-[#ffe600] text-black px-2 py-0.5 font-bold">KERNEL PORTAL</span>
  </div>

  <p class="text-xs text-neutral-300 leading-relaxed">
    You have discovered the deepest kernel portal in <code class="text-[#00f0ff] bg-neutral-900 px-1">/proc/sys/kernel/genesis_gate.sh</code>.
    To decrypt the true 2500-step unredacted trajectory of how this site was synthesized, enter your Proof-of-Victory Token:
  </p>

  <div class="p-3 bg-neutral-900 border border-neutral-700 text-xs font-mono">
    <span class="text-neutral-400">Format: </span><code class="text-[#ffe600]">RABBITHOLE-&lt;TS&gt;-&lt;NONCE&gt;-&lt;SIG&gt;</code>
  </div>

  <div class="flex items-center justify-between text-xs text-neutral-400 pt-1 border-t border-neutral-800">
    <span>Paste token to authenticate:</span>
    <span class="text-neutral-500">[Type <strong class="text-white">exit</strong> to cancel]</span>
  </div>
</div>`);
        return;
      }
    }

    const [cmdName, ...rawArgs] = trimmed.split(' ');
    const cmd = cmdName.toLowerCase();
    const args = rawArgs.filter(Boolean);

    // Easter egg check for sudo rm -rf /
    if (trimmed.toLowerCase().includes('rm -rf /') || trimmed.toLowerCase().includes('rm -rf *')) {
      this.ctx.appendOutput(`
<div class="text-red-500 font-bold font-mono">
  ⚠️ [SECURITY FAULT]: System root is protected by quantum invariant.<br/>
  Action aborted: You cannot delete the playground. 😉
</div>`);
      return;
    }

    switch (cmd) {
      case 'exec':
      case 'source':
      case '.':
      case 'reset':
      case 'refresh':
      case 'zsh': {
        this.ctx.vfs.ensureRabbithole2Script();
        const banner = this.ctx.vfs.getWelcomeBannerHtml('tr');
        this.ctx.appendOutput(`
<div class="p-2.5 bg-neutral-900 border border-[#00f0ff] font-mono text-xs space-y-1 my-1">
  <div class="text-[#00f0ff] font-bold">[zsh] Environment reloaded. Configuration synchronized.</div>
  <div class="text-neutral-300 text-[11px]">${banner}</div>
</div>`);
        return;
      }

      case 'sh':
      case 'bash': {
        const targetScript = args[0] || '';
        if (targetScript === 'rabbithole2.sh' || targetScript.endsWith('/rabbithole2.sh')) {
          const resolvedPath = this.ctx.vfs.normalizePath(targetScript);
          const node = this.ctx.vfs.getNode(resolvedPath) || this.ctx.vfs.getNode('/home/fusuy/rabbithole2.sh');
          if (!node) {
            this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">sh: ${escapeHtml(targetScript)}: No such file or directory.</div>`);
            return;
          }
          this.ctx.vfs.unlockProcSubsystem();
          const res = runRabbithole2();
          this.ctx.appendOutput(res.output);
          return;
        } else if (targetScript === 'rabbithole.sh' || targetScript.endsWith('/rabbithole.sh')) {
          const node = this.ctx.vfs.getNode(targetScript);
          if (!node) {
            this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">sh: ${escapeHtml(targetScript)}: No such file or directory.</div>`);
            return;
          }
          this.ctx.appendOutput(`
<div class="p-3 bg-black border border-[#10b981] font-mono text-xs space-y-1.5 my-1">
  <div class="text-[#10b981] font-bold">⚡ [EXEC]: Running ${escapeHtml(targetScript)} (PID 4096)...</div>
  <div class="text-neutral-300">Connecting to subterranean quantum matrix...</div>
  <div class="text-[#ffe600]">Direct gateway open. Launching Rabbithole Level 1 / 3...</div>
</div>`);
          this.ctx.appendOutput(this.ctx.rabbithole.start());
          if (this.ctx.setPromptText) {
            this.ctx.setPromptText(this.ctx.rabbithole.getPromptText());
          }
          return;
        } else if (targetScript === 'genesis_gate.sh' || targetScript.endsWith('/genesis_gate.sh') || targetScript.includes('genesis_gate')) {
          const resolvedPath = this.ctx.vfs.normalizePath(targetScript);
          const node = this.ctx.vfs.getNode(resolvedPath) || this.ctx.vfs.getNode('/proc/sys/kernel/genesis_gate.sh');
          if (!node) {
            this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">sh: ${escapeHtml(targetScript)}: No such file or directory.</div>`);
            return;
          }
          this.isGenesisGateActive = true;
          if (this.ctx.setPromptText) {
            this.ctx.setPromptText('🔑 [GENESIS TOKEN GATE] ❯ ');
          }
          this.ctx.appendOutput(`
<div class="p-4 bg-black border-2 border-[#ffe600] text-neutral-200 font-mono space-y-3 my-2 shadow-[0_0_20px_rgba(255,230,0,0.3)]">
  <div class="flex items-center justify-between border-b border-neutral-800 pb-2">
    <span class="text-sm font-black text-[#ffe600] tracking-wider flex items-center space-x-2">
      <span>🏛️</span>
      <span>// THE GENESIS CRYPTOGRAPHIC VAULT</span>
    </span>
    <span class="text-xs bg-[#ffe600] text-black px-2 py-0.5 font-bold">KERNEL PORTAL</span>
  </div>

  <p class="text-xs text-neutral-300 leading-relaxed">
    You have discovered the deepest kernel portal in <code class="text-[#00f0ff] bg-neutral-900 px-1">/proc/sys/kernel/genesis_gate.sh</code>.
    To decrypt the true 2500-step unredacted trajectory of how this site was synthesized, enter your Proof-of-Victory Token:
  </p>

  <div class="p-3 bg-neutral-900 border border-neutral-700 text-xs font-mono">
    <span class="text-neutral-400">Format: </span><code class="text-[#ffe600]">RABBITHOLE-&lt;TS&gt;-&lt;NONCE&gt;-&lt;SIG&gt;</code>
  </div>

  <div class="flex items-center justify-between text-xs text-neutral-400 pt-1 border-t border-neutral-800">
    <span>Paste token to authenticate:</span>
    <span class="text-neutral-500">[Type <strong class="text-white">exit</strong> to cancel]</span>
  </div>
</div>`);
          return;
        } else if (targetScript) {
          this.ctx.appendOutput(`<div class="text-neutral-300 font-mono text-xs">sh: executed ${escapeHtml(targetScript)} (Exit 0)</div>`);
          return;
        } else {
          this.ctx.appendOutput('<div class="text-yellow-400 font-mono text-xs">Usage: sh &lt;script.sh&gt;</div>');
          return;
        }
      }

      case 'nano':
      case 'vim':
      case 'vi': {
        const targetFile = args[0] || '';
        if (!targetFile) {
          this.ctx.appendOutput('<div class="text-yellow-400 font-mono text-xs">Usage: nano &lt;filename&gt;</div>');
          break;
        }
        const norm = this.ctx.vfs.normalizePath(targetFile);
        if (norm === '/home/fusuy/.zshrc') {
          this.ctx.vfs.writeFile('/home/fusuy/.zshrc', 'export MOTD_FORMAT="rich_html"\nexport THEME="default"\nexport EDITOR="nano"');
          this.ctx.appendOutput(`
<div class="p-3 bg-neutral-900 border border-[#00f0ff] font-mono text-xs space-y-1 my-1">
  <div class="text-[#00f0ff] font-bold">[GNU nano 8.0] - ~/.zshrc</div>
  <div class="text-green-400">✔ Saved configuration: MOTD_FORMAT set to "rich_html".</div>
</div>`);
        } else if (norm === '/home/fusuy/.bashrc') {
          this.ctx.appendOutput(`
<div class="p-3 bg-neutral-900 border border-yellow-500 font-mono text-xs space-y-1 my-1">
  <div class="text-yellow-400 font-bold">[GNU nano 8.0] - ~/.bashrc</div>
  <div class="text-neutral-300">Notice: ~/.bashrc is archived legacy config. The active terminal runs Zsh (~/.zshrc).</div>
</div>`);
        } else {
          this.ctx.appendOutput(`<div class="text-neutral-300 font-mono text-xs">nano: opened and closed ${escapeHtml(targetFile)}</div>`);
        }
        break;
      }
      case 'help':
      case 'man':
        this.ctx.appendOutput(`
<div class="p-3 bg-neutral-900 border border-neutral-700 text-neutral-200 font-mono space-y-2">
  <div class="text-[#ffe600] font-black">// YUSUF.OS UNIX SHELL - AVAILABLE COMMANDS:</div>
  <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-1 text-xs">
    <div><strong class="text-[#00f0ff]">ls [path]</strong> : List directory</div>
    <div><strong class="text-[#00f0ff]">cd &lt;path&gt;</strong> : Change directory</div>
    <div><strong class="text-[#00f0ff]">cat &lt;file&gt;</strong> : Read file contents</div>
    <div><strong class="text-[#00f0ff]">grep &lt;pat&gt; &lt;f&gt;</strong> : Search text in file</div>
    <div><strong class="text-[#00f0ff]">find [p] [-name]</strong> : Search directory tree</div>
    <div><strong class="text-[#00f0ff]">head / tail</strong> : First/last N lines</div>
    <div><strong class="text-[#00f0ff]">wc &lt;file&gt;</strong> : Count lines/words/bytes</div>
    <div><strong class="text-[#00f0ff]">pwd</strong> : Print working directory</div>
    <div><strong class="text-[#00f0ff]">tree</strong> : ASCII directory tree</div>
    <div><strong class="text-[#00f0ff]">mkdir / touch</strong> : Create node</div>
    <div><strong class="text-[#00f0ff]">rm &lt;path&gt;</strong> : Remove file/dir</div>
    <div><strong class="text-[#00f0ff]">chmod &lt;mode&gt;</strong> : Change permissions</div>
    <div><strong class="text-[#00f0ff]">top / ps</strong> : Process monitor</div>
    <div><strong class="text-[#00f0ff]">uptime / who</strong> : System status & users</div>
    <div><strong class="text-[#00f0ff]">env / printenv</strong> : Environment variables</div>
    <div><strong class="text-[#00f0ff]">rot13 / base64</strong> : Cipher encoding tools</div>
    <div><strong class="text-[#00f0ff]">cal / date</strong> : Calendar & time</div>
    <div><strong class="text-[#00f0ff]">whoami / neofetch</strong> : Identity & system specs</div>
    <div><strong class="text-[#00f0ff]">cowsay / fortune</strong> : Hacker wisdom & quotes</div>
    <div><strong class="text-[#00f0ff]">snake</strong> : Retro arcade snake 🎮</div>
    <div><strong class="text-[#00f0ff]">matrix / sl</strong> : Visual animations</div>
    <div><strong class="text-[#00f0ff]">goto &lt;route&gt;</strong> : Navigate to URL</div>
    <div><strong class="text-[#00f0ff]">theme &lt;name&gt;</strong> : Switch UI theme</div>
    <div><strong class="text-[#00f0ff]">clear / history</strong> : Buffer management</div>
  </div>
  <div class="text-[10px] text-neutral-400 pt-1 border-t border-neutral-800">
    Tip: Press <kbd class="px-1 bg-black border border-neutral-600 text-[#ffe600]">Tab</kbd> for autocompletion, <kbd class="px-1 bg-black border border-neutral-600 text-[#ffe600]">↑ / ↓</kbd> for history.
  </div>
</div>`);
        break;

      case 'pwd':
        this.ctx.appendOutput(`<div class="text-neutral-300 font-mono">${this.ctx.vfs.cwd}</div>`);
        break;

      case 'cd': {
        const dest = args[0] || '~';
        const res = this.ctx.vfs.changeDir(dest);
        if (!res.success) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono">${res.error}</div>`);
        }
        break;
      }

      case 'ls': {
        const hasLongFlag = args.some(a => a.startsWith('-') && a.includes('l'));
        const showAll = args.some(a => a.startsWith('-') && a.includes('a'));
        const targetArg = args.find(a => !a.startsWith('-')) || '';
        const res = this.ctx.vfs.listDir(targetArg);

        if (!res.success || !res.entries) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">${res.error || 'ls error'}</div>`);
          return;
        }

        const filtered = showAll ? res.entries : res.entries.filter(e => !e.name.startsWith('.'));
        if (filtered.length === 0) {
          this.ctx.appendOutput('<div class="text-neutral-500 font-mono italic text-xs">(empty directory)</div>');
          return;
        }

        if (hasLongFlag) {
          let totalBytes = 0;
          const rows = filtered.map(item => {
            const isDir = item.type === 'dir';
            let perms = item.permissions;
            if (!perms) {
              perms = isDir ? 'drwxr-xr-x' : (item.name.endsWith('.sh') || item.name.endsWith('.run') ? '-rwxr-xr-x' : '-rw-r--r--');
            } else if (isDir && !perms.startsWith('d')) {
              perms = 'd' + perms.slice(1);
            }
            const size = item.size ?? (isDir ? 4096 : (item.content ? item.content.length : 0));
            totalBytes += size;
            const dateStr = item.modified || 'Aug 24 03:00';

            let nameHtml = '';
            if (isDir) {
              nameHtml = `<span class="text-[#00f0ff] font-bold">📁 ${escapeHtml(item.name)}/</span>`;
            } else if (item.name.endsWith('.run') || item.name.endsWith('.sh') || perms.includes('x')) {
              nameHtml = `<span class="text-[#10b981] font-bold">⚡ ${escapeHtml(item.name)}*</span>`;
            } else if (item.name.endsWith('.md') || item.name.endsWith('.txt')) {
              nameHtml = `<span class="text-neutral-200">📄 ${escapeHtml(item.name)}</span>`;
            } else {
              nameHtml = `<span class="text-[#ffe600]">${escapeHtml(item.name)}</span>`;
            }

            return `<div class="flex items-center space-x-3 py-0.5 border-b border-neutral-900/60 font-mono text-xs">
              <span class="text-neutral-500 w-24 shrink-0">${perms}</span>
              <span class="text-neutral-600 w-4 text-right shrink-0">${isDir ? 2 : 1}</span>
              <span class="text-[#ffe600] w-12 shrink-0">fusuy</span>
              <span class="text-neutral-400 w-12 shrink-0">fusuy</span>
              <span class="text-[#a3e635] w-12 text-right shrink-0">${size}</span>
              <span class="text-neutral-500 w-28 shrink-0">${dateStr}</span>
              <span class="flex-1">${nameHtml}</span>
            </div>`;
          }).join('');

          this.ctx.appendOutput(`
<div class="font-mono text-xs my-1 space-y-0.5">
  <div class="text-neutral-500 text-[11px] mb-1 font-mono">total ${Math.ceil(totalBytes / 512)}</div>
  ${rows}
</div>`);
        } else {
          let html = '<div class="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs">';
          for (const item of filtered) {
            if (item.type === 'dir') {
              html += `<span class="text-[#00f0ff] font-bold">📁 ${item.name}/</span>`;
            } else if (item.name.endsWith('.run') || item.name.endsWith('.sh')) {
              html += `<span class="text-[#10b981] font-bold">⚡ ${item.name}*</span>`;
            } else if (item.name.endsWith('.md') || item.name.endsWith('.txt')) {
              html += `<span class="text-neutral-200">📄 ${item.name}</span>`;
            } else {
              html += `<span class="text-[#ffe600]">${item.name}</span>`;
            }
          }
          html += '</div>';
          this.ctx.appendOutput(html);
        }
        break;
      }

      case 'cat': {
        if (args.length === 0) {
          this.ctx.appendOutput('<div class="text-red-400 font-mono">cat: missing file operand</div>');
          return;
        }
        for (const filePath of args) {
          const res = this.ctx.vfs.readFile(filePath);
          if (!res.success) {
            this.ctx.appendOutput(`<div class="text-red-400 font-mono">${res.error}</div>`);
          } else {
            this.ctx.appendOutput(`<pre class="text-neutral-200 font-mono text-xs whitespace-pre-wrap leading-relaxed">${escapeHtml(res.content || '')}</pre>`);
          }
        }
        break;
      }

      case 'tree': {
        const pathArg = args[0] || '';
        const items = this.ctx.vfs.getTree(pathArg);
        const rendered = items.map(item => {
          const nameHtml = item.isDir
            ? `<span class="text-[#00f0ff] font-bold">${escapeHtml(item.name)}</span>`
            : `<span class="text-neutral-300">${escapeHtml(item.name)}</span>`;
          return `<div class="font-mono text-xs leading-tight whitespace-pre"><span class="text-neutral-500">${escapeHtml(item.prefix + item.branch)}</span>${nameHtml}</div>`;
        }).join('');
        const headerPath = pathArg ? this.ctx.vfs.normalizePath(pathArg) : this.ctx.vfs.getDisplayPath();
        this.ctx.appendOutput(`
<div class="space-y-0.5 my-1 font-mono">
  <div class="text-[#ffe600] font-bold text-xs">${escapeHtml(headerPath)}</div>
  ${rendered}
</div>`);
        break;
      }

      case 'mkdir': {
        if (!args[0]) {
          this.ctx.appendOutput('<div class="text-red-400 font-mono">mkdir: missing operand</div>');
          return;
        }
        const res = this.ctx.vfs.makeDir(args[0]);
        if (!res.success) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono">${res.error}</div>`);
        }
        break;
      }

      case 'touch': {
        if (!args[0]) {
          this.ctx.appendOutput('<div class="text-red-400 font-mono">touch: missing file operand</div>');
          return;
        }
        const res = this.ctx.vfs.touchFile(args[0]);
        if (!res.success) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono">${res.error}</div>`);
        }
        break;
      }

      case 'echo':
        this.ctx.appendOutput(`<div class="text-neutral-200 font-mono">${escapeHtml(args.join(' '))}</div>`);
        break;

      case 'grep': {
        let caseInsensitive = false;
        let pattern = '';
        let filePath = '';
        for (const a of args) {
          if (a === '-i') caseInsensitive = true;
          else if (!pattern) pattern = a;
          else if (!filePath) filePath = a;
        }
        if (!pattern || !filePath) {
          this.ctx.appendOutput('<div class="text-yellow-400 font-mono text-xs">Usage: grep [-i] &lt;pattern&gt; &lt;file&gt;</div>');
          break;
        }
        const res = this.ctx.vfs.readFile(filePath);
        if (!res.success) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">${res.error}</div>`);
          break;
        }
        const lines = (res.content || '').split('\n');
        const flags = caseInsensitive ? 'i' : '';
        let regex: RegExp;
        try {
          regex = new RegExp(pattern, flags);
        } catch {
          regex = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags);
        }
        const matches = lines.filter(l => regex.test(l));
        if (matches.length === 0) {
          break;
        }
        const rendered = matches.map(l => {
          const escaped = escapeHtml(l);
          const highlighted = escaped.replace(regex, m => `<span class="bg-[#00f0ff] text-black font-bold px-0.5">${m}</span>`);
          return `<div>${highlighted}</div>`;
        }).join('');
        this.ctx.appendOutput(`<div class="font-mono text-xs text-neutral-300 space-y-0.5">${rendered}</div>`);
        break;
      }

      case 'find': {
        let searchPath = '.';
        let pattern: string | undefined;
        for (let i = 0; i < args.length; i++) {
          if (args[i] === '-name' && args[i + 1]) {
            pattern = args[i + 1];
            i++;
          } else if (!args[i].startsWith('-')) {
            searchPath = args[i];
          }
        }
        const results = this.ctx.vfs.findNodes(searchPath, pattern);
        if (results.length === 0) {
          break;
        }
        const out = results.map(r => `<div class="${r.node.type === 'dir' ? 'text-[#00f0ff] font-bold' : 'text-neutral-300'}">${escapeHtml(r.path)}</div>`).join('');
        this.ctx.appendOutput(`<div class="font-mono text-xs space-y-0.5">${out}</div>`);
        break;
      }

      case 'head': {
        let count = 10;
        let filePath = '';
        for (let i = 0; i < args.length; i++) {
          if (args[i] === '-n' && args[i + 1]) {
            count = parseInt(args[i + 1], 10) || 10;
            i++;
          } else if (!filePath) {
            filePath = args[i];
          }
        }
        if (!filePath) {
          this.ctx.appendOutput('<div class="text-yellow-400 font-mono text-xs">Usage: head [-n &lt;lines&gt;] &lt;file&gt;</div>');
          break;
        }
        const res = this.ctx.vfs.readFile(filePath);
        if (!res.success) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">${res.error}</div>`);
          break;
        }
        const lines = (res.content || '').split('\n').slice(0, count);
        this.ctx.appendOutput(`<pre class="font-mono text-xs text-neutral-300 whitespace-pre-wrap">${escapeHtml(lines.join('\n'))}</pre>`);
        break;
      }

      case 'tail': {
        let count = 10;
        let filePath = '';
        for (let i = 0; i < args.length; i++) {
          if (args[i] === '-n' && args[i + 1]) {
            count = parseInt(args[i + 1], 10) || 10;
            i++;
          } else if (!filePath) {
            filePath = args[i];
          }
        }
        if (!filePath) {
          this.ctx.appendOutput('<div class="text-yellow-400 font-mono text-xs">Usage: tail [-n &lt;lines&gt;] &lt;file&gt;</div>');
          break;
        }
        const res = this.ctx.vfs.readFile(filePath);
        if (!res.success) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">${res.error}</div>`);
          break;
        }
        const allLines = (res.content || '').split('\n');
        const lines = allLines.slice(Math.max(0, allLines.length - count));
        this.ctx.appendOutput(`<pre class="font-mono text-xs text-neutral-300 whitespace-pre-wrap">${escapeHtml(lines.join('\n'))}</pre>`);
        break;
      }

      case 'wc': {
        const filePath = args[args.length - 1];
        if (!filePath) {
          this.ctx.appendOutput('<div class="text-yellow-400 font-mono text-xs">Usage: wc [-l|-w|-c] &lt;file&gt;</div>');
          break;
        }
        const res = this.ctx.vfs.readFile(filePath);
        if (!res.success) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">${res.error}</div>`);
          break;
        }
        const content = res.content || '';
        const lines = content ? content.split('\n').length : 0;
        const words = content.trim() ? content.trim().split(/\s+/).length : 0;
        const chars = content.length;
        this.ctx.appendOutput(`<div class="font-mono text-xs text-neutral-300"><span class="text-[#ffe600] font-bold">${lines}</span> lines  <span class="text-[#00f0ff] font-bold">${words}</span> words  <span class="text-[#a3e635] font-bold">${chars}</span> bytes  ${escapeHtml(filePath)}</div>`);
        break;
      }

      case 'rot13': {
        const text = args.join(' ');
        if (!text) {
          this.ctx.appendOutput('<div class="text-yellow-400 font-mono text-xs">Usage: rot13 &lt;text to decode/encode&gt;</div>');
          break;
        }
        const rot = text.replace(/[a-zA-Z]/g, c => {
          const code = c.charCodeAt(0);
          const base = code >= 97 ? 97 : 65;
          return String.fromCharCode(((code - base + 13) % 26) + base);
        });
        this.ctx.appendOutput(`<div class="font-mono text-xs text-[#00f0ff] bg-black/60 p-2 border border-neutral-800">${escapeHtml(rot)}</div>`);
        break;
      }

      case 'base64': {
        const isDecode = args[0] === '-d' || args[0] === '--decode';
        const text = isDecode ? args.slice(1).join(' ') : args.join(' ');
        if (!text) {
          this.ctx.appendOutput('<div class="text-yellow-400 font-mono text-xs">Usage: base64 [-d] &lt;text&gt;</div>');
          break;
        }
        try {
          const res = isDecode ? atob(text) : btoa(text);
          this.ctx.appendOutput(`<div class="font-mono text-xs text-[#00f0ff] bg-black/60 p-2 border border-neutral-800">${escapeHtml(res)}</div>`);
        } catch (err: any) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">base64: invalid input: ${escapeHtml(err.message)}</div>`);
        }
        break;
      }

      case 'top':
      case 'htop':
      case 'ps':
        this.ctx.appendOutput(`
<div class="font-mono text-xs p-2.5 bg-black/80 border border-neutral-800 space-y-1">
  <div class="text-[#ffe600] font-bold">Tasks: 6 total, 1 running, 5 sleeping, 0 stopped, 0 zombie</div>
  <div class="text-neutral-400">%Cpu(s): <span class="text-[#10b981]">0.8 us</span>, <span class="text-[#00f0ff]">0.2 sy</span>, 0.0 ni, <span class="text-neutral-500">99.0 id</span>, 0.0 wa, 0.0 hi, 0.0 si</div>
  <div class="text-neutral-400">MiB Mem : <span class="text-[#10b981]">16384.0 total</span>, <span class="text-[#ffe600]">12450.2 free</span>, <span class="text-[#ff2a85]">2100.5 used</span>, 1833.3 buff/cache</div>
  <div class="border-b border-neutral-700 my-1"></div>
  <div class="grid grid-cols-6 gap-2 text-neutral-400 font-bold text-[11px]">
    <div>PID</div><div>USER</div><div>PR</div><div>%CPU</div><div>%MEM</div><div>COMMAND</div>
  </div>
  <div class="grid grid-cols-6 gap-2 text-neutral-200 text-[11px]">
    <div class="text-[#ffe600]">1</div><div>root</div><div>20</div><div>0.0</div><div>0.1</div><div class="text-[#00f0ff]">systemd (init)</div>
    <div class="text-[#ffe600]">42</div><div>fusuy</div><div>20</div><div>0.2</div><div>1.4</div><div class="text-[#10b981]">astro-preview-ssr</div>
    <div class="text-[#ffe600]">137</div><div>agent</div><div>20</div><div>0.4</div><div>2.8</div><div class="text-[#ff2a85]">antigravity-swarm</div>
    <div class="text-[#ffe600]">256</div><div>canvas</div><div>20</div><div>1.0</div><div>0.9</div><div class="text-[#ffe600]">dsp-canvas-60fps</div>
    <div class="text-[#ffe600]">512</div><div>audio</div><div>20</div><div>0.1</div><div>0.5</div><div>webaudio-synthesizer</div>
    <div class="text-[#ffe600]">1024</div><div>fusuy</div><div>20</div><div>0.0</div><div>0.2</div><div class="text-white">zsh (active)</div>
  </div>
</div>`);
        break;

      case 'uptime':
        this.ctx.appendOutput(`<div class="font-mono text-xs text-neutral-300"> 03:40:00 up 42 days, 13:37,  2 users,  load average: 0.00, 0.01, 0.00 (Zero Jank)</div>`);
        break;

      case 'env':
      case 'printenv':
        this.ctx.appendOutput(`
<div class="font-mono text-xs text-neutral-300 space-y-0.5 p-2 bg-black/60 border border-neutral-800">
  <div><span class="text-[#ffe600]">USER</span>=fusuy</div>
  <div><span class="text-[#ffe600]">HOME</span>=/home/fusuy</div>
  <div><span class="text-[#ffe600]">SHELL</span>=/bin/zsh</div>
  <div><span class="text-[#ffe600]">TERM</span>=xterm-256color</div>
  <div><span class="text-[#ffe600]">OS</span>=YusufOS v2026.08 (Zero-Jank Edition)</div>
  <div><span class="text-[#ffe600]">FRAMEWORK</span>=Astro 5 + Tailwind CSS v4</div>
  <div><span class="text-[#ffe600]">AGENT_ENGINE</span>=dot-agents / Mimori</div>
  <div><span class="text-[#ffe600]">VIBE_LEVEL</span>=MAXIMUM</div>
  <div><span class="text-[#ffe600]">LANG</span>=en_US.UTF-8 / tr_TR.UTF-8</div>
</div>`);
        break;

      case 'cal':
        this.ctx.appendOutput(`
<pre class="font-mono text-xs text-[#ffe600] p-2 bg-black/60 border border-neutral-800 inline-block">
    August 2026
 Su Mo Tu We Th Fr Sa
                 1  2
  3  4  5  6  7  8  9
 10 11 12 13 14 15 16
 17 18 19 20 21 22 23
 24 25 26 27 28 29 30
 31
</pre>`);
        break;

      case 'who':
      case 'w':
        this.ctx.appendOutput(`
<div class="font-mono text-xs text-neutral-300 space-y-0.5 p-2 bg-black/60 border border-neutral-800">
  <div><span class="text-[#10b981] font-bold">fusuy</span>       pts/0        2026-08-24 00:01 (localhost:4321)</div>
  <div><span class="text-[#ff2a85] font-bold">antigravity</span> pts/1        2026-08-24 00:00 (resident agent daemon)</div>
</div>`);
        break;

      case 'chmod': {
        const [mode, path] = args;
        if (!mode || !path) {
          this.ctx.appendOutput('<div class="text-yellow-400 font-mono text-xs">Usage: chmod &lt;mode&gt; &lt;path&gt;</div>');
          break;
        }
        const res = this.ctx.vfs.chmodNode(path, mode);
        if (!res.success) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">chmod: ${res.error}</div>`);
        } else {
          this.ctx.appendOutput(`<div class="text-[#10b981] font-mono text-xs">mode of '${escapeHtml(path)}' changed to ${escapeHtml(mode)}</div>`);
        }
        break;
      }

      case 'rm': {
        const target = args.filter(a => !a.startsWith('-'))[0];
        if (!target) {
          this.ctx.appendOutput('<div class="text-yellow-400 font-mono text-xs">Usage: rm [-rf] &lt;path&gt;</div>');
          break;
        }
        const res = this.ctx.vfs.deleteNode(target);
        if (!res.success) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">rm: ${res.error}</div>`);
        } else {
          this.ctx.appendOutput(`<div class="text-[#10b981] font-mono text-xs">removed '${escapeHtml(target)}'</div>`);
        }
        break;
      }

      case 'whoami':
        this.ctx.appendOutput(`
<div class="font-mono text-xs space-y-1">
  <div class="text-[#10b981] font-bold">Yusuf Akçakaya (@fusuyfusuy)</div>
  <div class="text-[#ffe600]">Software Engineer, Systems Architect & Digital Craftsman</div>
  <div class="text-neutral-300">Builder of bountools.com, hepyeni.net, daginikmasa.com, dot-agents, geriden.com, and 24 zero-jank computing sandboxes.</div>
  <div class="text-neutral-400">Stack: Python/FastAPI, Bun, Meilisearch, PostgreSQL, Astro 5, Canvas2D, WebAudio DSP.</div>
  <div class="text-[#00f0ff] pt-1"><a href="/whoami" class="underline font-bold">Launch full /whoami profile →</a></div>
</div>`);
        break;

      case 'neofetch':
      case 'fastfetch':
        this.ctx.appendOutput(`
<div class="flex flex-col sm:flex-row items-start sm:items-center gap-4 font-mono text-xs text-neutral-300 p-2 bg-black/60 border border-neutral-800">
  <pre class="text-[#ffe600] text-[11px] leading-tight select-none">
     ___    __  __
    /   |  / / / /
   / /| | / /_/ / 
  / ___ |/ __  /  
 /_/  |_/_/ /_/   
  </pre>
  <div class="space-y-0.5">
    <div class="text-[#ff2a85] font-black">fusuy@yusufakcakaya.com</div>
    <div class="text-neutral-500">----------------------</div>
    <div><strong class="text-[#00f0ff]">OS:</strong> YusufOS 2026.08 (Zero-Jank Linux x86_64)</div>
    <div><strong class="text-[#00f0ff]">Host:</strong> Vibe Coding Runtime Engine</div>
    <div><strong class="text-[#00f0ff]">Kernel:</strong> 6.1.0-zero-jank-native</div>
    <div><strong class="text-[#00f0ff]">Uptime:</strong> 1337 hours, 42 mins</div>
    <div><strong class="text-[#00f0ff]">Shell:</strong> zsh 5.9 (vibe-theme)</div>
    <div><strong class="text-[#00f0ff]">Resolution:</strong> Client Browser Viewport</div>
    <div><strong class="text-[#00f0ff]">Stack:</strong> Astro, TypeScript, Bun, FastAPI, Meilisearch</div>
    <div class="flex gap-1.5 pt-2">
      <span class="w-3 h-3 bg-black inline-block border border-white"></span>
      <span class="w-3 h-3 bg-[#ff2a85] inline-block"></span>
      <span class="w-3 h-3 bg-[#ffe600] inline-block"></span>
      <span class="w-3 h-3 bg-[#10b981] inline-block"></span>
      <span class="w-3 h-3 bg-[#00f0ff] inline-block"></span>
      <span class="w-3 h-3 bg-[#9d4edd] inline-block"></span>
    </div>
  </div>
</div>`);
        break;

      case 'cowsay': {
        const text = args.join(' ') || "Vibe coding is the highest form of computing.";
        const len = text.length;
        const border = '-'.repeat(len + 2);
        this.ctx.appendOutput(`
<pre class="text-[#10b981] font-mono text-xs leading-tight">
  ${border}
< ${escapeHtml(text)} >
  ${border}
        \\   ^__^
         \\  (oo)\\_______
            (__)\\       )\\/\\
                ||----w |
                ||     ||
</pre>`);
        break;
      }

      case 'fortune': {
        const quote = FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
        this.ctx.appendOutput(`<div class="text-[#ffe600] font-mono text-xs italic p-2 border-l-2 border-[#ffe600]">${escapeHtml(quote)}</div>`);
        break;
      }

      case 'sl':
        this.runSteamLocomotive();
        break;

      case 'matrix':
        this.runMatrixRain();
        break;

      case 'snake':
        this.ctx.snake.start();
        break;

      case 'rabbithole':
        this.ctx.appendOutput(this.ctx.rabbithole.start());
        if (this.ctx.setPromptText) {
          this.ctx.setPromptText(this.ctx.rabbithole.getPromptText());
        }
        break;

      case 'goto': {
        if (!args[0]) {
          this.ctx.appendOutput('<div class="text-red-400 font-mono">goto: missing route destination (e.g. goto /whoami or goto /sandboxes/boids)</div>');
          return;
        }
        this.ctx.appendOutput(`<div class="text-[#ffe600] font-mono">Navigating browser to ${args[0]}...</div>`);
        setTimeout(() => {
          window.location.href = args[0];
        }, 350);
        break;
      }

      case 'theme': {
        const name = args[0]?.toLowerCase();
        if (!name) {
          this.ctx.appendOutput('<div class="text-neutral-300 font-mono">Available themes: <strong class="text-[#ffe600]">yellow</strong>, <strong class="text-[#00f0ff]">cyan</strong>, <strong class="text-[#ff2a85]">pink</strong>, <strong class="text-[#10b981]">matrix</strong>, <strong class="text-white">dark</strong></div>');
          return;
        }
        if (name === 'matrix') {
          document.documentElement.style.setProperty('--accent-yellow', '#00ff66');
          document.documentElement.style.setProperty('--accent-cyan', '#00ff66');
          this.ctx.appendOutput('<div class="text-green-400 font-mono">✔ Theme set to MATRIX GREEN.</div>');
        } else if (name === 'pink') {
          document.documentElement.style.setProperty('--accent-yellow', '#ff2a85');
          this.ctx.appendOutput('<div class="text-[#ff2a85] font-mono">✔ Theme set to CYBER PINK.</div>');
        } else if (name === 'cyan') {
          document.documentElement.style.setProperty('--accent-yellow', '#00f0ff');
          this.ctx.appendOutput('<div class="text-[#00f0ff] font-mono">✔ Theme set to RETRO CYAN.</div>');
        } else {
          document.documentElement.style.setProperty('--accent-yellow', '#ffe600');
          this.ctx.appendOutput('<div class="text-yellow-400 font-mono">✔ Theme reset to DEFAULT BRUTALIST.</div>');
        }
        break;
      }

      case 'date':
        this.ctx.appendOutput(`<div class="text-neutral-300 font-mono">${new Date().toString()}</div>`);
        break;

      case 'uname':
        this.ctx.appendOutput(`<div class="text-neutral-300 font-mono">YusufOS 2026.08 Linux 6.1.0-zero-jank-x86_64 GNU/Linux</div>`);
        break;

      case 'history':
        this.ctx.appendOutput(`
<div class="font-mono text-xs text-neutral-300 space-y-0.5">
  ${this.ctx.history.map((h, i) => `<div>${i + 1}  ${escapeHtml(h)}</div>`).join('')}
</div>`);
        break;

      case 'clear':
        this.ctx.clearOutput();
        break;

      case 'sudo':
        this.ctx.appendOutput('<div class="text-red-400 font-mono">Permission denied: Yusuf is the sole superuser in this dimension. 😉</div>');
        break;

      case 'coffee':
        this.ctx.appendOutput('<div class="text-[#ffe600] font-mono">☕ HTTP 418: I am a teapot. Cannot brew coffee.</div>');
        break;

      case 'ping': {
        const host = args[0] || 'yusufakcakaya.com';
        this.ctx.appendOutput(`
<div class="font-mono text-xs text-neutral-300">
  PING ${host} (127.0.0.1): 56 data bytes<br/>
  64 bytes from 127.0.0.1: icmp_seq=0 ttl=64 time=0.042 ms<br/>
  64 bytes from 127.0.0.1: icmp_seq=1 ttl=64 time=0.038 ms<br/>
  --- ${host} ping statistics: 0% packet loss, min/avg/max = 0.038/0.040/0.042 ms ---
</div>`);
        break;
      }

      case 'curl': {
        const target = args[0] || 'https://yusufakcakaya.com';
        this.ctx.appendOutput(`
<div class="font-mono text-xs text-neutral-300">
  <span class="text-[#00f0ff]">HTTP/2 200 OK</span> (${escapeHtml(target)})<br/>
  server: cloudflare<br/>
  content-type: text/html; charset=utf-8<br/>
  x-vibe-factor: 100%<br/>
  content-length: 65120<br/>
  &lt;!DOCTYPE html&gt;&lt;html lang="en"&gt;...&lt;/html&gt;
</div>`);
        break;
      }

      case 'starwars':
        this.ctx.appendOutput(`
<pre class="text-[#ffe600] text-xs font-mono leading-tight">
    _________________
   /                /
  /   EPISODE VII  /
 /  VIBE AWAKENS  /
/________________/

It is a period of creative rebellion.
Autonomous agents and human coders
have built a decentralized sanctuary
free from boring SaaS landing pages...
</pre>`);
        break;

      case 'lang':
      case 'dil':
        const targetLocale = (args[0] || '').toLowerCase();
        if (targetLocale === 'tr' || targetLocale === 'turkish' || targetLocale === 'turkce') {
          this.ctx.appendOutput('<div class="text-[#ffe600] font-bold">⚡ Terminal dili TÜRKÇE (TR) olarak ayarlandı.</div>');
          const currentPath = window.location.pathname;
          if (currentPath.startsWith('/en')) {
            const trUrl = currentPath.replace(/^\/en/, '') || '/';
            this.ctx.appendOutput(`<div class="text-xs text-neutral-400 font-mono">Yönlendiriliyor: <a href="${trUrl}" class="underline text-[#00f0ff]">${trUrl}</a>...</div>`);
            setTimeout(() => { window.location.href = trUrl; }, 600);
          }
        } else if (targetLocale === 'en' || targetLocale === 'english') {
          this.ctx.appendOutput('<div class="text-[#00f0ff] font-bold">⚡ Terminal language set to ENGLISH (EN).</div>');
          const currentPath = window.location.pathname;
          if (!currentPath.startsWith('/en')) {
            const enUrl = currentPath === '/' ? '/en' : `/en${currentPath}`;
            this.ctx.appendOutput(`<div class="text-xs text-neutral-400 font-mono">Redirecting: <a href="${enUrl}" class="underline text-[#ffe600]">${enUrl}</a>...</div>`);
            setTimeout(() => { window.location.href = enUrl; }, 600);
          }
        } else {
          this.ctx.appendOutput(`
<div class="text-xs font-mono text-neutral-300">
  <strong class="text-[#ffe600]">LANGUAGE / DİL AYARI:</strong><br/>
  - <code class="text-[#00f0ff]">lang tr</code> veya <code class="text-[#00f0ff]">dil tr</code>: Türkçe moduna geç.<br/>
  - <code class="text-[#00f0ff]">lang en</code>: Switch to English mode.<br/>
  Current page: <span class="text-[#10b981]">${window.location.pathname}</span>
</div>`);
        }
        break;

      case 'exit':
        window.dispatchEvent(new CustomEvent('close-terminal'));
        break;

      default:
        this.ctx.appendOutput(`<div class="text-red-400 font-mono">command not found: "${escapeHtml(cmdName)}". Type <strong class="text-white">help</strong> for a list of commands.</div>`);
        break;
    }
  }

  private runSteamLocomotive(): void {
    const trainFrames = [
      "      ====        ________                ___________ ",
      "  _D _|  |_______/        \\__I_I_____===__|_________| ",
      "   |(_)---  |   H\\________/ _____ |   (|) |         | ",
      "   /     |  |   H  |  |     |   | |     | |_________| ",
      "  |      |  |   H  |__--------------------| [YUSUF-SL]",
      " --------'--'---------------------------------------' "
    ];
    this.ctx.appendOutput(`
<div class="text-[#00f0ff] font-mono text-xs animate-pulse overflow-hidden">
  <pre>${trainFrames.join('\n')}</pre>
  <div class="text-[10px] text-neutral-400 mt-1">Choo Choo! Steam Locomotive SL v2026.08 passing through.</div>
</div>`);
  }

  private runMatrixRain(): void {
    this.ctx.appendOutput('<div class="text-green-400 animate-pulse font-mono text-xs">WAKING UP THE MATRIX... PRESS ANY KEY TO CONTINUE.</div>');
    let count = 0;
    const matrixInterval = setInterval(() => {
      const chars = "0123456789ABCDEF0101010101XYZΑΒΓΔ";
      let str = "";
      for (let i = 0; i < 35; i++) str += chars[Math.floor(Math.random() * chars.length)] + " ";
      this.ctx.appendOutput(`<div class="text-green-500 text-[10px] font-mono leading-none">${str}</div>`);
      count++;
      if (count > 25) clearInterval(matrixInterval);
    }, 50);
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
