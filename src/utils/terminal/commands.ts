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
  "\"In mathematics you don't understand things. You just get used to them.\" — John von Neumann",
  "\"The best code is the code you delete before shipping.\" — Vibe Coding Proverb",
  "\"Simplicity is prerequisite for reliability.\" — Edsger W. Dijkstra",
  "\"Programs must be written for people to read, and only incidentally for machines to execute.\" — Abelson & Sussman",
  "\"Zero jank is not a feature; it is an invariant.\" — Yusuf Akçakaya",
  "\"Talk is cheap. Show me the code.\" — Linus Torvalds",
  "\"Before software can be reusable it first has to be usable.\" — Ralph Johnson",
  "\"Make it work, make it right, make it fast — in that order.\" — Kent Beck",
  "\"The function of good software is to make the complex appear simple.\" — Grady Booch"
];

export interface ManPage {
  name: string;
  synopsis: string;
  desc: string;
  examples: string[];
}

export const MAN_PAGES: Record<string, ManPage> = {
  man: {
    name: "man - an interface to the system reference manuals",
    synopsis: "man [command]",
    desc: "man is the system's manual pager. Format and display on-line manual pages for all YusufOS built-in utilities and tools.",
    examples: ["man ls", "man cat", "man cp", "man mv", "man diff", "man nano", "man rabbithole", "man rtfm"]
  },
  rtfm: {
    name: "rtfm - read the fucking manual directive",
    synopsis: "rtfm",
    desc: "Fundamental hacker axiom: inspect the source code, run the binaries, verify the AST, and never trust unverified assertions.",
    examples: ["rtfm", "man rtfm"]
  },
  ls: {
    name: "ls - list directory contents",
    synopsis: "ls [-l] [-a] [path]",
    desc: "List information about the FILEs (the current directory by default). Directories are highlighted in cyan, executable scripts in yellow.",
    examples: ["ls", "ls -la", "ls sandboxes", "ls /home/fusuy/projects"]
  },
  cd: {
    name: "cd - change working directory",
    synopsis: "cd [directory]",
    desc: "Change the current working directory to specified directory. Defaults to /home/fusuy (~) if no path is given.",
    examples: ["cd projects", "cd ~/sandboxes", "cd ..", "cd /etc"]
  },
  cat: {
    name: "cat - concatenate and display file contents",
    synopsis: "cat <file>",
    desc: "Read files sequentially and write them to standard output. In YusufOS, files dynamically adapt to the active language (tr/en).",
    examples: ["cat whoami.txt", "cat README.md", "cat /etc/motd", "cat secret/secret1.txt"]
  },
  cp: {
    name: "cp - copy files and directories",
    synopsis: "cp <source> <destination>",
    desc: "Copy SOURCE to DEST, or multiple SOURCE(s) to DIRECTORY. Supports recursive directory cloning in virtual memory.",
    examples: ["cp whoami.txt whoami_backup.txt", "cp projects ~/projects_copy"]
  },
  mv: {
    name: "mv - move and rename files",
    synopsis: "mv <source> <destination>",
    desc: "Rename SOURCE to DEST, or move SOURCE(s) to DIRECTORY.",
    examples: ["mv memo.txt draft.txt", "mv old.run ~/sandboxes/"]
  },
  rm: {
    name: "rm - remove files or directories",
    synopsis: "rm [-rf] <path>",
    desc: "Remove (unlink) the specified FILE or DIRECTORY from the virtual file system. System root is protected.",
    examples: ["rm temp.txt", "rm -rf junk_dir"]
  },
  chmod: {
    name: "chmod - change file mode bits",
    synopsis: "chmod <mode> <path>",
    desc: "Change file mode bits (e.g. +r, 644, 755, 000). Essential for unlocking restricted clearance files.",
    examples: ["chmod +r secret/secret1.txt", "chmod 644 whoami.txt"]
  },
  diff: {
    name: "diff - compare files line by line",
    synopsis: "diff <file1> <file2>",
    desc: "Compare FILE1 and FILE2 line by line, highlighting deletions in red and insertions in green.",
    examples: ["diff .zshrc .bashrc", "diff whoami.txt manifesto.md"]
  },
  nano: {
    name: "nano - in-terminal text editor",
    synopsis: "nano <file>",
    desc: "GNU nano-inspired in-terminal interactive text editor allowing file inspection, editing, and saving directly to virtual storage.",
    examples: ["nano whoami.txt", "nano ~/.zshrc"]
  },
  grep: {
    name: "grep - search pattern in files",
    synopsis: "grep <pattern> <file>",
    desc: "Print lines in FILE matching PATTERN.",
    examples: ["grep -i vibe whoami.txt", "grep Bento README.md"]
  },
  find: {
    name: "find - search files in directory hierarchy",
    synopsis: "find [path] [-name pattern]",
    desc: "Search for files in a directory hierarchy matching optional name pattern.",
    examples: ["find", "find sandboxes", "find -name *.run"]
  },
  tree: {
    name: "tree - display directory hierarchy in ASCII tree",
    synopsis: "tree [path]",
    desc: "Display a recursive graphical tree representation of directories and files.",
    examples: ["tree", "tree sandboxes", "tree /etc"]
  },
  pwd: {
    name: "pwd - print working directory",
    synopsis: "pwd",
    desc: "Print the full pathname of the current working directory.",
    examples: ["pwd"]
  },
  mkdir: {
    name: "mkdir - make directories",
    synopsis: "mkdir <directory>",
    desc: "Create the DIRECTORY(ies), if they do not already exist.",
    examples: ["mkdir experiments", "mkdir ~/scratch"]
  },
  touch: {
    name: "touch - change file timestamps / create empty file",
    synopsis: "touch <file>",
    desc: "Update the access and modification times of each FILE, creating empty files if non-existent.",
    examples: ["touch notes.txt", "touch new_idea.run"]
  },
  head: {
    name: "head - output the first part of files",
    synopsis: "head [-n count] <file>",
    desc: "Print the first 10 (or -n count) lines of each FILE to standard output.",
    examples: ["head whoami.txt", "head -n 5 manifesto.md"]
  },
  tail: {
    name: "tail - output the last part of files",
    synopsis: "tail [-n count] <file>",
    desc: "Print the last 10 (or -n count) lines of each FILE to standard output.",
    examples: ["tail whoami.txt", "tail -n 3 /var/log/vibe_coding.log"]
  },
  wc: {
    name: "wc - print newline, word, and byte counts",
    synopsis: "wc <file>",
    desc: "Print line, word, and character byte counts for each FILE.",
    examples: ["wc whoami.txt", "wc manifesto.md"]
  },
  top: {
    name: "top / htop - display Linux processes",
    synopsis: "top",
    desc: "Display dynamic real-time view of running tasks and CPU core utilization.",
    examples: ["top", "htop"]
  },
  ps: {
    name: "ps - report process status snapshot",
    synopsis: "ps [aux]",
    desc: "Display information about a selection of the active processes.",
    examples: ["ps", "ps aux"]
  },
  uptime: {
    name: "uptime - tell how long the system has been running",
    synopsis: "uptime",
    desc: "Tell how long the system has been running, current active users, and load average.",
    examples: ["uptime"]
  },
  whoami: {
    name: "whoami - print effective user identity and portfolio overview",
    synopsis: "whoami",
    desc: "Display engineer profile, technical stack summary, and portfolio overview.",
    examples: ["whoami"]
  },
  neofetch: {
    name: "neofetch - CLI system information tool",
    synopsis: "neofetch",
    desc: "Display system specifications alongside ASCII brutalist logo.",
    examples: ["neofetch", "fastfetch"]
  },
  rabbithole: {
    name: "rabbithole - ARG cryptographic puzzle gateway",
    synopsis: "rabbithole",
    desc: "Initiate the subterranean multi-level ARG mystery game. Solve cryptographic challenges to acquire victory tokens.",
    examples: ["rabbithole"]
  },
  goto: {
    name: "goto - navigate browser to specific URL route",
    synopsis: "goto <route>",
    desc: "Instruct browser to navigate immediately to any route on yusufakcakaya.com.",
    examples: ["goto /whoami", "goto /sandboxes/boids", "goto /viblog"]
  },
  lang: {
    name: "lang - switch terminal and VFS locale",
    synopsis: "lang <tr|en>",
    desc: "Switch active terminal UI, virtual file system, and browser page between Turkish and English.",
    examples: ["lang tr", "lang en"]
  },
  snake: {
    name: "snake - retro ASCII arcade game",
    synopsis: "snake",
    desc: "Play retro 8-bit snake in the terminal overlay using arrow keys.",
    examples: ["snake"]
  },
  matrix: {
    name: "matrix - digital rain simulation",
    synopsis: "matrix",
    desc: "Simulate green falling glyphs from the Matrix.",
    examples: ["matrix"]
  },
  fortune: {
    name: "fortune - print random proverb or hacker quote",
    synopsis: "fortune",
    desc: "Print a random proverb from the database of computing wisdom.",
    examples: ["fortune"]
  },
  cowsay: {
    name: "cowsay - configurable speaking ASCII cow",
    synopsis: "cowsay [message]",
    desc: "Generates an ASCII picture of a cow saying the provided message.",
    examples: ["cowsay Hello World", "cowsay Vibe coding rules"]
  },
  sl: {
    name: "sl - cure your bad typing habits with a steam locomotive",
    synopsis: "sl",
    desc: "Runs a steam locomotive across your terminal screen.",
    examples: ["sl"]
  }
};

export class CommandDispatcher {
  ctx: CommandContext;
  isGenesisGateActive = false;

  constructor(ctx: CommandContext) {
    this.ctx = ctx;
  }

  getCommandList(): string[] {
    return [
      'help', 'man', 'rtfm', 'ls', 'cd', 'cat', 'pwd', 'tree', 'mkdir', 'touch', 'echo',
      'cp', 'mv', 'rm', 'chmod', 'diff', 'nano', 'edit',
      'whoami', 'date', 'uname', 'history', 'clear', 'goto', 'neofetch',
      'grep', 'find', 'head', 'tail', 'wc', 'top', 'htop', 'ps', 'uptime',
      'env', 'printenv', 'rot13', 'base64', 'cal', 'who',
      'lang', 'cowsay', 'fortune', 'sl', 'matrix', 'snake',
      'sh', 'bash', 'theme', 'ping', 'curl', 'coffee', 'sudo', 'starwars', 'exit'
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

    // Handle direct script execution
    if (trimmed.startsWith('./') || trimmed.endsWith('.sh') || trimmed.endsWith('.run')) {
      const scriptPath = trimmed.startsWith('./') ? trimmed.slice(2) : trimmed;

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
        const banner = this.ctx.vfs.getWelcomeBannerHtml(this.ctx.vfs.lang);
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
          const res = this.ctx.vfs.readFile(targetScript);
          if (!res.success) {
            this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">sh: ${res.error}</div>`);
          } else {
            const lines = (res.content || '').split('\n').filter(l => l.trim() && !l.startsWith('#'));
            for (const l of lines) {
              this.execute(l);
            }
          }
          return;
        } else {
          this.ctx.appendOutput('<div class="text-yellow-400 font-mono text-xs">Usage: sh &lt;script.sh&gt;</div>');
          return;
        }
      }

      case 'nano':
      case 'edit':
      case 'vim':
      case 'vi': {
        const targetFile = args[0] || '';
        if (!targetFile) {
          this.ctx.appendOutput('<div class="text-yellow-400 font-mono text-xs">Usage: nano &lt;filename&gt;</div>');
          break;
        }
        const readRes = this.ctx.vfs.readFile(targetFile);
        const currentContent = readRes.success ? (readRes.content || '') : '';

        this.ctx.appendOutput(`
<div class="p-3 bg-neutral-950 border-2 border-[#00f0ff] font-mono text-xs space-y-2 my-1 shadow-[4px_4px_0px_0px_#000]">
  <div class="bg-[#00f0ff] text-black px-2 py-0.5 font-bold flex justify-between">
    <span>GNU nano 8.0 (YusufOS Edition)</span>
    <span>File: ${escapeHtml(targetFile)}</span>
  </div>
  <textarea id="nano-editor-input" class="w-full h-32 bg-black border border-neutral-700 text-neutral-200 p-2 font-mono text-xs focus:outline-none focus:border-[#ffe600]" spellcheck="false">${escapeHtml(currentContent)}</textarea>
  <div class="flex items-center justify-between text-[11px] text-neutral-400">
    <span>[ ^O WriteOut ] [ ^X Exit ]</span>
    <button 
      onclick="(function(){ const el = document.getElementById('nano-editor-input'); if (el) { window.__vfsInstance?.writeFile('${escapeHtml(targetFile)}', el.value); alert('File saved: ${escapeHtml(targetFile)}'); } })()"
      class="px-2.5 py-0.5 bg-[#10b981] hover:bg-green-400 text-black font-bold cursor-pointer">
      💾 SAVE FILE
    </button>
  </div>
</div>`);
        break;
      }

      case 'rtfm': {
        this.ctx.appendOutput(`
<div class="p-3 bg-black border-2 border-[#ffe600] font-mono text-xs text-neutral-200 space-y-2 my-1">
  <div class="text-[#ffe600] font-black text-sm">📖 RTFM // READ THE FUCKING MANUAL</div>
  <div class="text-neutral-300 leading-relaxed">
    "Pikselleri asla mutlak gerçek olarak kabul etmeyin. AST'yi inceleyin. Kodu çalıştırın. Matematiği doğrulayın. Ve en önemlisi: Read the fucking manual."
  </div>
  <div class="text-neutral-400 text-[11px] pt-1 border-t border-neutral-800">
    Try running <code class="text-[#00f0ff]">man ls</code>, <code class="text-[#00f0ff]">man cat</code>, <code class="text-[#00f0ff]">man cp</code>, <code class="text-[#00f0ff]">man diff</code>, <code class="text-[#00f0ff]">man rabbithole</code>, or <code class="text-[#00f0ff]">man man</code>.
  </div>
</div>`);
        break;
      }

      case 'man': {
        const query = (args[0] || '').toLowerCase();
        if (!query) {
          this.ctx.appendOutput(`
<div class="p-3 bg-neutral-900 border border-neutral-700 text-neutral-200 font-mono space-y-2">
  <div class="text-[#ffe600] font-bold">What manual page do you want?</div>
  <div class="text-xs text-neutral-400">Available manuals:</div>
  <div class="grid grid-cols-2 sm:grid-cols-4 gap-1 text-xs text-[#00f0ff]">
    ${Object.keys(MAN_PAGES).map(m => `<span>• ${m}</span>`).join('')}
  </div>
  <div class="text-[11px] text-neutral-500 pt-1 border-t border-neutral-800">
    Usage: <code class="text-white">man &lt;command&gt;</code> (e.g. <code class="text-[#ffe600]">man ls</code>, <code class="text-[#ffe600]">man rtfm</code>, <code class="text-[#ffe600]">man rabbithole</code>)
  </div>
</div>`);
          break;
        }

        const page = MAN_PAGES[query];
        if (!page) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">No manual entry for ${escapeHtml(query)}. Type <strong class="text-white">help</strong> for command list.</div>`);
          break;
        }

        this.ctx.appendOutput(`
<div class="p-4 bg-black border-2 border-neutral-700 text-neutral-200 font-mono space-y-3 my-1">
  <div class="flex items-center justify-between border-b border-neutral-800 pb-1.5 text-xs text-neutral-400">
    <span class="font-bold text-[#ffe600] uppercase">${escapeHtml(query)}(1)</span>
    <span>YusufOS Reference Manual</span>
    <span class="font-bold text-[#ffe600] uppercase">${escapeHtml(query)}(1)</span>
  </div>

  <div class="space-y-1 text-xs">
    <div class="text-[#10b981] font-bold">NAME</div>
    <div class="pl-4 text-neutral-300">${escapeHtml(page.name)}</div>
  </div>

  <div class="space-y-1 text-xs">
    <div class="text-[#10b981] font-bold">SYNOPSIS</div>
    <div class="pl-4 text-[#00f0ff] font-bold">${escapeHtml(page.synopsis)}</div>
  </div>

  <div class="space-y-1 text-xs">
    <div class="text-[#10b981] font-bold">DESCRIPTION</div>
    <div class="pl-4 text-neutral-300 leading-relaxed">${escapeHtml(page.desc)}</div>
  </div>

  <div class="space-y-1 text-xs">
    <div class="text-[#10b981] font-bold">EXAMPLES</div>
    <div class="pl-4 space-y-0.5">
      ${page.examples.map(ex => `<div class="text-[#ffe600]">$ ${escapeHtml(ex)}</div>`).join('')}
    </div>
  </div>
</div>`);
        break;
      }

      case 'help':
        this.ctx.appendOutput(`
<div class="p-3 bg-neutral-900 border border-neutral-700 text-neutral-200 font-mono space-y-2">
  <div class="text-[#ffe600] font-black">// YUSUF.OS UNIX SHELL - AVAILABLE COMMANDS:</div>
  <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-1 text-xs">
    <div><strong class="text-[#00f0ff]">ls [path]</strong> : List directory</div>
    <div><strong class="text-[#00f0ff]">cd &lt;path&gt;</strong> : Change directory</div>
    <div><strong class="text-[#00f0ff]">cat &lt;file&gt;</strong> : Read file contents</div>
    <div><strong class="text-[#00f0ff]">cp &lt;src&gt; &lt;dst&gt;</strong> : Copy file/dir</div>
    <div><strong class="text-[#00f0ff]">mv &lt;src&gt; &lt;dst&gt;</strong> : Move/rename file</div>
    <div><strong class="text-[#00f0ff]">rm &lt;path&gt;</strong> : Remove file/dir</div>
    <div><strong class="text-[#00f0ff]">diff &lt;f1&gt; &lt;f2&gt;</strong> : Compare files</div>
    <div><strong class="text-[#00f0ff]">nano &lt;file&gt;</strong> : Edit file</div>
    <div><strong class="text-[#00f0ff]">man [cmd]</strong> : Manual pager</div>
    <div><strong class="text-[#00f0ff]">rtfm</strong> : Hacker axiom</div>
    <div><strong class="text-[#00f0ff]">grep &lt;pat&gt; &lt;f&gt;</strong> : Search text in file</div>
    <div><strong class="text-[#00f0ff]">find [p] [-name]</strong> : Search directory tree</div>
    <div><strong class="text-[#00f0ff]">head / tail</strong> : First/last N lines</div>
    <div><strong class="text-[#00f0ff]">wc &lt;file&gt;</strong> : Count lines/words</div>
    <div><strong class="text-[#00f0ff]">pwd</strong> : Print working directory</div>
    <div><strong class="text-[#00f0ff]">tree</strong> : ASCII directory tree</div>
    <div><strong class="text-[#00f0ff]">mkdir / touch</strong> : Create node</div>
    <div><strong class="text-[#00f0ff]">chmod &lt;mode&gt;</strong> : Change permissions</div>
    <div><strong class="text-[#00f0ff]">top / ps</strong> : Process monitor</div>
    <div><strong class="text-[#00f0ff]">uptime / who</strong> : System status & users</div>
    <div><strong class="text-[#00f0ff]">env / printenv</strong> : Environment variables</div>
    <div><strong class="text-[#00f0ff]">rot13 / base64</strong> : Cipher encoding tools</div>
    <div><strong class="text-[#00f0ff]">cal / date</strong> : Calendar & time</div>
    <div><strong class="text-[#00f0ff]">whoami / neofetch</strong> : Specs & bio</div>
    <div><strong class="text-[#00f0ff]">cowsay / fortune</strong> : Hacker wisdom</div>
    <div><strong class="text-[#00f0ff]">snake</strong> : Retro arcade snake 🎮</div>
    <div><strong class="text-[#00f0ff]">matrix / sl</strong> : Visual animations</div>
    <div><strong class="text-[#00f0ff]">goto &lt;route&gt;</strong> : Navigate to URL</div>
    <div><strong class="text-[#00f0ff]">lang &lt;tr|en&gt;</strong> : Switch language</div>
    <div><strong class="text-[#00f0ff]">clear / history</strong> : Buffer management</div>
  </div>
  <div class="text-[10px] text-neutral-400 pt-1 border-t border-neutral-800">
    Tip: Press <kbd class="px-1 bg-black border border-neutral-600 text-[#ffe600]">Tab</kbd> for autocompletion, <kbd class="px-1 bg-black border border-neutral-600 text-[#ffe600]">↑ / ↓</kbd> for history, or type <code class="text-[#00f0ff]">man &lt;command&gt;</code> for details.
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
          const lines = filtered.map(node => {
            const perm = node.permissions || (node.type === 'dir' ? 'drwxr-xr-x' : '-rw-r--r--');
            const size = node.size !== undefined ? node.size : (node.content ? node.content.length : (node.type === 'dir' ? 4096 : 0));
            const date = node.modified || 'Aug 24 04:00';
            const colorClass = node.type === 'dir' ? 'text-[#00f0ff] font-bold' : (node.name.endsWith('.run') || node.name.endsWith('.sh') ? 'text-[#ffe600]' : 'text-neutral-200');
            return `<div class="flex space-x-4">
              <span class="text-neutral-500 w-24">${perm}</span>
              <span class="text-neutral-400 w-16 text-right">${size} B</span>
              <span class="text-neutral-500 w-28">${date}</span>
              <span class="${colorClass}">${escapeHtml(node.name)}${node.type === 'dir' ? '/' : ''}</span>
            </div>`;
          });
          this.ctx.appendOutput(`<div class="font-mono text-xs space-y-0.5">${lines.join('')}</div>`);
        } else {
          const items = filtered.map(node => {
            const colorClass = node.type === 'dir' ? 'text-[#00f0ff] font-bold' : (node.name.endsWith('.run') || node.name.endsWith('.sh') ? 'text-[#ffe600]' : 'text-neutral-200');
            return `<span class="${colorClass}">${escapeHtml(node.name)}${node.type === 'dir' ? '/' : ''}</span>`;
          });
          this.ctx.appendOutput(`<div class="font-mono text-xs flex flex-wrap gap-x-6 gap-y-1">${items.join('')}</div>`);
        }
        break;
      }

      case 'cat': {
        const target = args[0];
        if (!target) {
          this.ctx.appendOutput('<div class="text-yellow-400 font-mono text-xs">Usage: cat &lt;filename&gt;</div>');
          break;
        }
        const res = this.ctx.vfs.readFile(target);
        if (!res.success) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">${res.error}</div>`);
        } else {
          this.ctx.appendOutput(`<pre class="text-neutral-300 font-mono text-xs whitespace-pre-wrap leading-relaxed select-text">${escapeHtml(res.content || '')}</pre>`);
        }
        break;
      }

      case 'tree': {
        const target = args[0] || '';
        const lines = this.ctx.vfs.getTree(target);
        const html = lines.map(item => {
          const colorClass = item.isDir ? 'text-[#00f0ff] font-bold' : 'text-neutral-300';
          return `<div><span class="text-neutral-600">${escapeHtml(item.prefix + item.branch)}</span><span class="${colorClass}">${escapeHtml(item.name)}</span></div>`;
        }).join('');
        this.ctx.appendOutput(`<div class="font-mono text-xs space-y-0.5">${html}</div>`);
        break;
      }

      case 'mkdir': {
        const dirName = args[0];
        if (!dirName) {
          this.ctx.appendOutput('<div class="text-yellow-400 font-mono text-xs">Usage: mkdir &lt;directory&gt;</div>');
          break;
        }
        const res = this.ctx.vfs.makeDir(dirName);
        if (!res.success) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">${res.error}</div>`);
        }
        break;
      }

      case 'touch': {
        const fileName = args[0];
        if (!fileName) {
          this.ctx.appendOutput('<div class="text-yellow-400 font-mono text-xs">Usage: touch &lt;filename&gt;</div>');
          break;
        }
        const res = this.ctx.vfs.touchFile(fileName);
        if (!res.success) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">${res.error}</div>`);
        }
        break;
      }

      case 'cp': {
        if (args.length < 2) {
          this.ctx.appendOutput('<div class="text-yellow-400 font-mono text-xs">Usage: cp &lt;source&gt; &lt;destination&gt;</div>');
          break;
        }
        const [src, dest] = args;
        const res = this.ctx.vfs.copyNode(src, dest);
        if (!res.success) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">${res.error}</div>`);
        } else {
          this.ctx.appendOutput(`<div class="text-[#10b981] font-mono text-xs">copied '${escapeHtml(src)}' -> '${escapeHtml(dest)}'</div>`);
        }
        break;
      }

      case 'mv': {
        if (args.length < 2) {
          this.ctx.appendOutput('<div class="text-yellow-400 font-mono text-xs">Usage: mv &lt;source&gt; &lt;destination&gt;</div>');
          break;
        }
        const [src, dest] = args;
        const res = this.ctx.vfs.moveNode(src, dest);
        if (!res.success) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">${res.error}</div>`);
        } else {
          this.ctx.appendOutput(`<div class="text-[#10b981] font-mono text-xs">moved '${escapeHtml(src)}' -> '${escapeHtml(dest)}'</div>`);
        }
        break;
      }

      case 'diff': {
        if (args.length < 2) {
          this.ctx.appendOutput('<div class="text-yellow-400 font-mono text-xs">Usage: diff &lt;file1&gt; &lt;file2&gt;</div>');
          break;
        }
        const [f1, f2] = args;
        const r1 = this.ctx.vfs.readFile(f1);
        const r2 = this.ctx.vfs.readFile(f2);
        if (!r1.success) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">diff: ${r1.error}</div>`);
          break;
        }
        if (!r2.success) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">diff: ${r2.error}</div>`);
          break;
        }
        const lines1 = (r1.content || '').split('\n');
        const lines2 = (r2.content || '').split('\n');
        if (r1.content === r2.content) {
          this.ctx.appendOutput('<div class="text-neutral-400 font-mono text-xs">// Files are identical (zero diff).</div>');
          break;
        }
        let diffHtml = `<div class="font-mono text-xs p-2 bg-black/80 border border-neutral-800 space-y-0.5">`;
        diffHtml += `<div class="text-[#ffe600] font-bold">--- ${escapeHtml(f1)}</div>`;
        diffHtml += `<div class="text-[#00f0ff] font-bold">+++ ${escapeHtml(f2)}</div>`;
        const maxL = Math.max(lines1.length, lines2.length);
        for (let i = 0; i < maxL; i++) {
          const l1 = lines1[i];
          const l2 = lines2[i];
          if (l1 !== l2) {
            if (l1 !== undefined) diffHtml += `<div class="text-red-400">- ${escapeHtml(l1)}</div>`;
            if (l2 !== undefined) diffHtml += `<div class="text-green-400">+ ${escapeHtml(l2)}</div>`;
          } else {
            diffHtml += `<div class="text-neutral-500">  ${escapeHtml(l1)}</div>`;
          }
        }
        diffHtml += `</div>`;
        this.ctx.appendOutput(diffHtml);
        break;
      }

      case 'echo': {
        const text = args.join(' ');
        this.ctx.appendOutput(`<div class="text-neutral-300 font-mono text-xs">${escapeHtml(text)}</div>`);
        break;
      }

      case 'grep': {
        const pattern = args[0];
        const file = args[1];
        if (!pattern || !file) {
          this.ctx.appendOutput('<div class="text-yellow-400 font-mono text-xs">Usage: grep &lt;pattern&gt; &lt;file&gt;</div>');
          break;
        }
        const res = this.ctx.vfs.readFile(file);
        if (!res.success) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">${res.error}</div>`);
          break;
        }
        const lines = (res.content || '').split('\n');
        const matched = lines.filter(l => l.toLowerCase().includes(pattern.toLowerCase()));
        if (matched.length === 0) {
          this.ctx.appendOutput('<div class="text-neutral-500 font-mono text-xs">(no matches found)</div>');
        } else {
          this.ctx.appendOutput(`<pre class="text-[#00f0ff] font-mono text-xs whitespace-pre-wrap">${escapeHtml(matched.join('\n'))}</pre>`);
        }
        break;
      }

      case 'find': {
        const nameIdx = args.indexOf('-name');
        let pattern: string | undefined;
        let startDir = '/';

        if (nameIdx !== -1 && args[nameIdx + 1]) {
          pattern = args[nameIdx + 1];
          if (nameIdx > 0) startDir = args[0];
        } else if (args[0] && !args[0].startsWith('-')) {
          startDir = args[0];
        }

        const nodes = this.ctx.vfs.findNodes(startDir, pattern);
        if (nodes.length === 0) {
          this.ctx.appendOutput('<div class="text-neutral-500 font-mono text-xs">(no matching nodes)</div>');
        } else {
          const listHtml = nodes.map(n => `<div>${escapeHtml(n.path)}</div>`).join('');
          this.ctx.appendOutput(`<div class="font-mono text-xs text-neutral-300 space-y-0.5">${listHtml}</div>`);
        }
        break;
      }

      case 'head': {
        const file = args.find(a => !a.startsWith('-'));
        if (!file) {
          this.ctx.appendOutput('<div class="text-yellow-400 font-mono text-xs">Usage: head [-n lines] &lt;file&gt;</div>');
          break;
        }
        let lineCount = 10;
        const nFlagIdx = args.indexOf('-n');
        if (nFlagIdx !== -1 && args[nFlagIdx + 1]) lineCount = parseInt(args[nFlagIdx + 1], 10) || 10;

        const res = this.ctx.vfs.readFile(file);
        if (!res.success) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">${res.error}</div>`);
          break;
        }
        const lines = (res.content || '').split('\n').slice(0, lineCount);
        this.ctx.appendOutput(`<pre class="text-neutral-300 font-mono text-xs whitespace-pre-wrap">${escapeHtml(lines.join('\n'))}</pre>`);
        break;
      }

      case 'tail': {
        const file = args.find(a => !a.startsWith('-'));
        if (!file) {
          this.ctx.appendOutput('<div class="text-yellow-400 font-mono text-xs">Usage: tail [-n lines] &lt;file&gt;</div>');
          break;
        }
        let lineCount = 10;
        const nFlagIdx = args.indexOf('-n');
        if (nFlagIdx !== -1 && args[nFlagIdx + 1]) lineCount = parseInt(args[nFlagIdx + 1], 10) || 10;

        const res = this.ctx.vfs.readFile(file);
        if (!res.success) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">${res.error}</div>`);
          break;
        }
        const allLines = (res.content || '').split('\n');
        const lines = allLines.slice(Math.max(0, allLines.length - lineCount));
        this.ctx.appendOutput(`<pre class="text-neutral-300 font-mono text-xs whitespace-pre-wrap">${escapeHtml(lines.join('\n'))}</pre>`);
        break;
      }

      case 'wc': {
        const file = args[0];
        if (!file) {
          this.ctx.appendOutput('<div class="text-yellow-400 font-mono text-xs">Usage: wc &lt;file&gt;</div>');
          break;
        }
        const res = this.ctx.vfs.readFile(file);
        if (!res.success) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">${res.error}</div>`);
          break;
        }
        const text = res.content || '';
        const lines = text.split('\n').length;
        const words = text.trim().split(/\s+/).filter(Boolean).length;
        const bytes = text.length;
        this.ctx.appendOutput(`<div class="text-neutral-300 font-mono text-xs">${lines}  ${words}  ${bytes} ${escapeHtml(file)}</div>`);
        break;
      }

      case 'top':
      case 'htop':
        this.ctx.appendOutput(`
<div class="font-mono text-xs space-y-1 text-neutral-300 bg-black/40 p-2 border border-neutral-800">
  <div class="text-[#00f0ff] font-bold">top - 04:00:00 up 1337 days, 1 user, load average: 0.04, 0.08, 0.12</div>
  <div class="text-neutral-400">Tasks: 4 total, 1 running, 3 sleeping, 0 stopped, 0 zombie</div>
  <div class="text-neutral-400">%Cpu(s):  2.4 us,  0.8 sy,  0.0 ni, 96.8 id,  0.0 wa,  0.0 hi,  0.0 si</div>
  <div class="text-neutral-400">MiB Mem : 131072.0 total,  96120.4 free,  14983.0 used,  19968.6 buff/cache</div>
  <div class="pt-2 text-[#ffe600] font-bold">  PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND</div>
  <div> 1337 fusuy     20   0 1048576  65536  32768 R  99.9   0.1  42:00.00 agent-orchestrator</div>
  <div>    1 root      20   0   16384   4096   2048 S   0.0   0.0   0:01.42 systemd</div>
  <div>  420 fusuy     20   0  262144  32768  16384 S   0.5   0.0   2:15.80 astro-runtime</div>
  <div> 2048 fusuy     20   0  524288  65536  32768 S   0.1   0.1   0:45.10 canvas-synth-engine</div>
</div>`);
        break;

      case 'ps':
        this.ctx.appendOutput(`
<div class="font-mono text-xs space-y-0.5 text-neutral-300">
  <div class="text-[#ffe600] font-bold">  PID TTY          TIME CMD</div>
  <div>    1 ?        00:00:01 systemd</div>
  <div>  420 tty1     00:02:15 astro-dev-server</div>
  <div> 1337 pts/0    00:42:00 agent-daemon</div>
  <div> 2048 pts/0    00:00:00 zsh</div>
</div>`);
        break;

      case 'uptime':
        this.ctx.appendOutput(`<div class="text-neutral-300 font-mono text-xs"> 04:00:00 up 1337 days, 42 min,  1 user,  load average: 0.04, 0.08, 0.12</div>`);
        break;

      case 'env':
      case 'printenv':
        this.ctx.appendOutput(`
<div class="font-mono text-xs text-neutral-300 space-y-0.5">
  <div><span class="text-[#00f0ff]">USER</span>=fusuy</div>
  <div><span class="text-[#00f0ff]">HOME</span>=/home/fusuy</div>
  <div><span class="text-[#00f0ff]">SHELL</span>=/bin/zsh</div>
  <div><span class="text-[#00f0ff]">TERM</span>=xterm-256color</div>
  <div><span class="text-[#00f0ff]">PATH</span>=/bin:/usr/bin:/home/fusuy/bin</div>
  <div><span class="text-[#00f0ff]">VIBE_FACTOR</span>=100%</div>
  <div><span class="text-[#00f0ff]">ZERO_JANK</span>=TRUE</div>
  <div><span class="text-[#00f0ff]">LANG</span>=${this.ctx.vfs.lang === 'en' ? 'en_US.UTF-8' : 'tr_TR.UTF-8'}</div>
</div>`);
        break;

      case 'rot13': {
        const text = args.join(' ');
        if (!text) {
          this.ctx.appendOutput('<div class="text-yellow-400 font-mono text-xs">Usage: rot13 &lt;text&gt;</div>');
          break;
        }
        const rotated = text.replace(/[a-zA-Z]/g, c => {
          const base = c <= 'Z' ? 65 : 97;
          return String.fromCharCode(base + (c.charCodeAt(0) - base + 13) % 26);
        });
        this.ctx.appendOutput(`<div class="text-[#00f0ff] font-mono text-xs">${escapeHtml(rotated)}</div>`);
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
          this.ctx.appendOutput(`<div class="text-[#00f0ff] font-mono text-xs">${escapeHtml(res)}</div>`);
        } catch {
          this.ctx.appendOutput('<div class="text-red-400 font-mono text-xs">base64: invalid input string</div>');
        }
        break;
      }

      case 'cal':
        this.ctx.appendOutput(`
<pre class="text-[#ffe600] font-mono text-xs leading-tight">
    August 2026      
Su Mo Tu We Th Fr Sa 
                   1 
 2  3  4  5  6  7  8 
 9 10 11 12 13 14 15 
16 17 18 19 20 21 22 
23 24 25 26 27 28 29 
30 31                
</pre>`);
        break;

      case 'who':
        this.ctx.appendOutput(`<div class="text-neutral-300 font-mono text-xs">fusuy    pts/0        2026-08-24 01:00 (127.0.0.1)</div>`);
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

      case 'whoami': {
        const isEn = this.ctx.vfs.lang === 'en';
        if (isEn) {
          this.ctx.appendOutput(`
<div class="font-mono text-xs space-y-1">
  <div class="text-[#10b981] font-bold">Yusuf Akçakaya (@fusuyfusuy)</div>
  <div class="text-[#ffe600]">Software Engineer, Systems Architect & Digital Craftsman</div>
  <div class="text-neutral-300">Builder of bountools.com, hepyeni.net, daginikmasa.com, dot-agents, geriden.com, and 32 zero-jank computing sandboxes.</div>
  <div class="text-neutral-400">Stack: Python/FastAPI, Bun, Meilisearch, PostgreSQL, Astro 5, Canvas2D, WebAudio DSP.</div>
  <div class="text-[#00f0ff] pt-1"><a href="/en/whoami" class="underline font-bold">Launch full /whoami profile →</a></div>
</div>`);
        } else {
          this.ctx.appendOutput(`
<div class="font-mono text-xs space-y-1">
  <div class="text-[#10b981] font-bold">Yusuf Akçakaya (@fusuyfusuy)</div>
  <div class="text-[#ffe600]">Yazılım Mühendisi, Sistem Mimarı & Dijital Zanaatkar</div>
  <div class="text-neutral-300">bountools.com, hepyeni.net, daginikmasa.com, dot-agents, geriden.com ve 32 sıfır-jank hesaplamalı kum havuzunun yaratıcısı.</div>
  <div class="text-neutral-400">Yığın: Python/FastAPI, Bun, Meilisearch, PostgreSQL, Astro 5, Canvas2D, WebAudio DSP.</div>
  <div class="text-[#00f0ff] pt-1"><a href="/whoami" class="underline font-bold">Tam /whoami profilini aç →</a></div>
</div>`);
        }
        break;
      }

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
        const text = args.join(' ') || 'Vibe coding is the highest form of computing.';
        const len = text.length;
        const border = '-'.repeat(len + 2);
        this.ctx.appendOutput(`
<pre class="text-[#10b981] font-mono text-xs leading-tight">
  ${border}
< ${escapeHtml(text)} >
  ${border}
        \   ^__^
         \  (oo)\_______
            (__)\       )\/\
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
        if (args[0] === '-c' || args[0] === '--clear') {
          this.ctx.history.length = 0;
          this.ctx.appendOutput('<div class="text-[#10b981] font-mono text-xs">Command history cleared.</div>');
          break;
        }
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
      case 'dil': {
        const targetLocale = (args[0] || '').toLowerCase();
        if (targetLocale === 'tr' || targetLocale === 'turkish' || targetLocale === 'turkce') {
          this.ctx.vfs.setLanguage('tr');
          this.ctx.appendOutput('<div class="text-[#ffe600] font-bold">⚡ Terminal dili TÜRKÇE (TR) olarak ayarlandı. Sanal dosya sistemi güncellendi.</div>');
          const currentPath = window.location.pathname;
          if (currentPath.startsWith('/en')) {
            const trUrl = currentPath.replace(/^\/en/, '') || '/';
            this.ctx.appendOutput(`<div class="text-xs text-neutral-400 font-mono">Yönlendiriliyor: <a href="${trUrl}" class="underline text-[#00f0ff]">${trUrl}</a>...</div>`);
            setTimeout(() => { window.location.href = trUrl; }, 600);
          }
        } else if (targetLocale === 'en' || targetLocale === 'english') {
          this.ctx.vfs.setLanguage('en');
          this.ctx.appendOutput('<div class="text-[#00f0ff] font-bold">⚡ Terminal language set to ENGLISH (EN). Virtual file system synchronized.</div>');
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
  Current page: <span class="text-[#10b981]">${window.location.pathname}</span> (VFS: ${this.ctx.vfs.lang.toUpperCase()})
</div>`);
        }
        break;
      }

      case 'exit':
        window.dispatchEvent(new CustomEvent('close-terminal'));
        break;

      default:
        this.ctx.appendOutput(`<div class="text-red-400 font-mono">command not found: "${escapeHtml(cmdName)}". Type <strong class="text-white">help</strong> for a list of commands or <strong class="text-[#00f0ff]">man</strong> for manuals.</div>`);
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
