import type { VirtualFileSystem } from './vfs.ts';
import type { RabbitholeGame } from './rabbithole.ts';
import { verifyVictoryToken, runRabbithole2 } from './rabbithole.ts';
import type { SnakeGame } from './snake.ts';
import type { PipesGame } from './pipes.ts';
import type { LessPager } from './less.ts';
import type { VimEditor } from './vim.ts';
import { renderFiglet } from './figlet.ts';
import { terminalSound } from './sound.ts';
import { decryptGenesisChronicle } from '../../data/genesisPayload.ts';

export interface CommandContext {
  vfs: VirtualFileSystem;
  rabbithole: RabbitholeGame;
  snake: SnakeGame;
  pipes?: PipesGame;
  less?: LessPager;
  vim?: VimEditor;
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
    examples: ["man ls", "man cat", "man cp", "man mv", "man diff", "man nano", "man vim", "man less", "man rabbithole", "man rtfm"]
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
  vim: {
    name: "vim / vi - modal screen-based text editor",
    synopsis: "vim <file>",
    desc: "Modal text editor featuring Normal, Insert, and Command modes. Press 'i' to insert text, 'Esc' to return to normal mode, and ':wq' to write and quit.",
    examples: ["vim whoami.txt", "vi notes.txt"]
  },
  less: {
    name: "less / more - opposite of more; paginated text viewer",
    synopsis: "less <file>",
    desc: "Interactive pager allowing forward and backward scrolling through long text files. Press Space for next page, B for previous page, and Q to quit.",
    examples: ["less manifesto.md", "cat /etc/motd | less"]
  },
  grep: {
    name: "grep - search pattern in files or piped input",
    synopsis: "grep [-i] <pattern> [file]",
    desc: "Print lines matching PATTERN. Supports case-insensitive matching (-i) and Unix pipeline chaining.",
    examples: ["grep -i vibe whoami.txt", "cat whoami.txt | grep engineer"]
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
    synopsis: "head [-n count] [file]",
    desc: "Print the first 10 (or -n count) lines of each FILE or piped input to standard output.",
    examples: ["head whoami.txt", "head -n 5 manifesto.md", "cat /var/log/vibe_coding.log | head -n 2"]
  },
  tail: {
    name: "tail - output the last part of files",
    synopsis: "tail [-n count] [file]",
    desc: "Print the last 10 (or -n count) lines of each FILE or piped input to standard output.",
    examples: ["tail whoami.txt", "tail -n 3 /var/log/vibe_coding.log"]
  },
  wc: {
    name: "wc - print newline, word, and byte counts",
    synopsis: "wc [-l|-w|-c] [file]",
    desc: "Print line, word, and character byte counts for each FILE or piped input.",
    examples: ["wc whoami.txt", "cat manifesto.md | wc -l"]
  },
  ping: {
    name: "ping - send ICMP ECHO_REQUEST to network hosts",
    synopsis: "ping [-c count] <host>",
    desc: "Send simulated ICMP packets to test network reachability and measure round-trip latency.",
    examples: ["ping yusufakcakaya.com", "ping -c 4 daginikmasa.com"]
  },
  curl: {
    name: "curl - transfer a URL",
    synopsis: "curl <url>",
    desc: "Fetch contents from internal routes or simulate external web endpoints.",
    examples: ["curl /whoami", "curl https://daginikmasa.com"]
  },
  pipes: {
    name: "pipes - animated ASCII pipes screensaver",
    synopsis: "pipes",
    desc: "Runs an animated multi-colored ASCII pipe maze screensaver inspired by pipes.sh.",
    examples: ["pipes", "pipes.sh"]
  },
  figlet: {
    name: "figlet / banner - display large ASCII art text",
    synopsis: "figlet <text>",
    desc: "Generates large ASCII block character banner typography.",
    examples: ["figlet YUSUF", "banner VIBE CODING"]
  },
  git: {
    name: "git - the stupid content tracker",
    synopsis: "git <status|log|diff|branch|remote>",
    desc: "Inspect active repository versioning, commit logs, branches, and remote URLs.",
    examples: ["git status", "git log", "git branch"]
  },
  theme: {
    name: "theme - customize terminal color palette",
    synopsis: "theme <matrix|amber|cyberpunk|dracula|nord|monochrome>",
    desc: "Switch the terminal color scheme dynamically.",
    examples: ["theme matrix", "theme amber", "theme cyberpunk"]
  },
  crt: {
    name: "crt - toggle retro CRT monitor scanlines & bloom",
    synopsis: "crt [on|off|toggle]",
    desc: "Enable or disable retro cathode-ray tube raster scanlines and phosphor bloom.",
    examples: ["crt on", "crt off", "crt toggle"]
  },
  sound: {
    name: "sound - toggle WebAudio mechanical switch sound effects",
    synopsis: "sound [on|off|toggle]",
    desc: "Enable or disable procedural mechanical switch audio clicks and terminal bell chime.",
    examples: ["sound on", "sound off", "sound toggle"]
  },
  fullscreen: {
    name: "fullscreen - toggle full-window terminal view",
    synopsis: "fullscreen",
    desc: "Expand the Quake terminal to occupy the entire browser viewport.",
    examples: ["fullscreen"]
  },
  export: {
    name: "export - set environment variables",
    synopsis: "export [KEY=VAL]",
    desc: "Set shell environment variables accessible via $KEY expansion.",
    examples: ["export NAME=Yusuf", "export THEME=matrix"]
  },
  alias: {
    name: "alias - define or display aliases",
    synopsis: "alias [name='command']",
    desc: "Create custom command abbreviations.",
    examples: ["alias ll='ls -la'", "alias cls='clear'"]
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
    examples: ["goto /whoami", "goto /sandboxes/boids", "goto /discussions", "goto /viblog"]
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
    examples: ["cowsay Hello World", "fortune | cowsay"]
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

  constructor(ctx: CommandContext) {
    this.ctx = ctx;
  }

  getCommandList(): string[] {
    return [
      'help', 'man', 'rtfm', 'ls', 'cd', 'cat', 'pwd', 'tree', 'mkdir', 'touch', 'echo',
      'cp', 'mv', 'rm', 'chmod', 'diff', 'nano', 'edit', 'vim', 'vi', 'less', 'more',
      'whoami', 'date', 'uname', 'history', 'clear', 'goto', 'neofetch',
      'grep', 'find', 'head', 'tail', 'wc', 'top', 'htop', 'ps', 'uptime',
      'env', 'printenv', 'export', 'alias', 'unalias', 'rot13', 'base64', 'cal', 'who',
      'lang', 'cowsay', 'fortune', 'sl', 'matrix', 'snake', 'pipes', 'figlet', 'banner', 'git',
      'theme', 'crt', 'sound', 'fullscreen', 'ping', 'curl', 'sh', 'bash', 'coffee', 'sudo', 'starwars', 'rabbithole', 'exit'
    ];
  }

  // Parameter Expansion: Replace $VAR with environment values
  private expandVariables(input: string): string {
    return input.replace(/\$([a-zA-Z0-9_]+)/g, (match, varName) => {
      if (varName === 'PWD') return this.ctx.vfs.cwd;
      if (varName in this.env) return this.env[varName];
      return match;
    });
  }

  // Parse command line into pipelines and redirections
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

    // Expand alias if first word matches
    const firstWord = trimmed.split(/\s+/)[0];
    let expandedInput = trimmed;
    if (this.aliases[firstWord]) {
      expandedInput = trimmed.replace(firstWord, this.aliases[firstWord]);
    }

    // Expand $VAR parameters
    expandedInput = this.expandVariables(expandedInput);

    // 3. Handle Pipelines (|)
    const pipeParts = this.splitByPipes(expandedInput);
    if (pipeParts.length > 1) {
      this.executePipeline(pipeParts);
      return;
    }

    // 4. Handle Redirection (> and >>)
    const redirMatch = expandedInput.match(/^(.*?)\s*(>>|>)\s*([^\s>]+)$/);
    if (redirMatch && !expandedInput.startsWith('grep') && !expandedInput.startsWith('find')) {
      const baseCmd = redirMatch[1].trim();
      const op = redirMatch[2];
      const targetFile = redirMatch[3].trim();

      const result = this.evalCommand(baseCmd, null);
      if (result.error) {
        this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">${escapeHtml(result.error)}</div>`);
        terminalSound.playTerminalBell(true);
        return;
      }

      const content = result.rawText || '';
      if (op === '>') {
        const res = this.ctx.vfs.writeFile(targetFile, content);
        if (!res.success) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">${res.error}</div>`);
          terminalSound.playTerminalBell(true);
        } else {
          this.ctx.appendOutput(`<div class="text-[#00f0ff] font-mono text-xs">// File written: ${escapeHtml(targetFile)} (${content.length}B)</div>`);
        }
      } else {
        const res = this.ctx.vfs.appendFile(targetFile, content);
        if (!res.success) {
          this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">${res.error}</div>`);
          terminalSound.playTerminalBell(true);
        } else {
          this.ctx.appendOutput(`<div class="text-[#00f0ff] font-mono text-xs">// File appended: ${escapeHtml(targetFile)}</div>`);
        }
      }
      return;
    }

    // 5. Normal Single Command Execution
    const result = this.evalCommand(expandedInput, null);
    if (result.html) {
      this.ctx.appendOutput(result.html);
    } else if (result.error) {
      this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">${escapeHtml(result.error)}</div>`);
      terminalSound.playTerminalBell(true);
    }
  }

  private splitByPipes(input: string): string[] {
    const parts: string[] = [];
    let current = '';
    let inQuote: string | null = null;

    for (let i = 0; i < input.length; i++) {
      const char = input[i];
      if ((char === '"' || char === "'") && (i === 0 || input[i - 1] !== '\\')) {
        if (!inQuote) inQuote = char;
        else if (inQuote === char) inQuote = null;
        current += char;
      } else if (char === '|' && !inQuote) {
        parts.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    if (current.trim()) parts.push(current.trim());
    return parts;
  }

  private executePipeline(stages: string[]): void {
    let currentInput: string | null = null;

    for (let i = 0; i < stages.length; i++) {
      const stage = stages[i];
      const isLast = i === stages.length - 1;

      // Check for final redirection in last stage
      if (isLast) {
        const redirMatch = stage.match(/^(.*?)\s*(>>|>)\s*([^\s>]+)$/);
        if (redirMatch) {
          const baseCmd = redirMatch[1].trim();
          const op = redirMatch[2];
          const targetFile = redirMatch[3].trim();

          const result = this.evalCommand(baseCmd, currentInput);
          if (result.error) {
            this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">${escapeHtml(result.error)}</div>`);
            terminalSound.playTerminalBell(true);
            return;
          }

          const content = result.rawText || '';
          if (op === '>') {
            this.ctx.vfs.writeFile(targetFile, content);
            this.ctx.appendOutput(`<div class="text-[#00f0ff] font-mono text-xs">// Pipeline output written to: ${escapeHtml(targetFile)} (${content.length}B)</div>`);
          } else {
            this.ctx.vfs.appendFile(targetFile, content);
            this.ctx.appendOutput(`<div class="text-[#00f0ff] font-mono text-xs">// Pipeline output appended to: ${escapeHtml(targetFile)}</div>`);
          }
          return;
        }
      }

      const result = this.evalCommand(stage, currentInput);
      if (result.error) {
        this.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">pipeline error: ${escapeHtml(result.error)}</div>`);
        terminalSound.playTerminalBell(true);
        return;
      }

      currentInput = result.rawText ?? null;
      if (isLast && result.html) {
        this.ctx.appendOutput(result.html);
      }
    }
  }

  private evalCommand(cmdLine: string, stdinText: string | null): { html?: string; rawText?: string; error?: string } {
    const trimmed = cmdLine.trim();
    if (!trimmed) return {};

    // Script execution
    if (trimmed.startsWith('./') || trimmed.endsWith('.sh') || trimmed.endsWith('.run')) {
      return this.evalScript(trimmed);
    }

    const [cmdName, ...rawArgs] = trimmed.split(' ');
    const cmd = cmdName.toLowerCase();
    const args = rawArgs.filter(Boolean);

    // Easter egg check for rm -rf /
    if (trimmed.toLowerCase().includes('rm -rf /') || trimmed.toLowerCase().includes('rm -rf *')) {
      return {
        html: `<div class="text-red-500 font-bold font-mono">⚠️ [SECURITY FAULT]: System root is protected by quantum invariant.<br/>Action aborted: You cannot delete the playground. 😉</div>`,
        rawText: "Security fault: System root is protected."
      };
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
        return {
          html: `
<div class="p-2.5 bg-neutral-900 border border-[#00f0ff] font-mono text-xs space-y-1 my-1">
  <div class="text-[#00f0ff] font-bold">[zsh] Environment reloaded. Configuration synchronized.</div>
  <div class="text-neutral-300 text-[11px]">${banner}</div>
</div>`,
          rawText: "Environment reloaded. Configuration synchronized."
        };
      }

      case 'sh':
      case 'bash': {
        const target = args[0];
        if (!target) return { error: "Usage: sh <script.sh>" };
        return this.evalScript(target);
      }

      case 'help':
        return { html: this.getHelpHtml(), rawText: "Available commands: ls, cd, cat, cp, mv, rm, diff, nano, vim, less, grep, find, head, tail, wc, top, ping, curl, pipes, figlet, git, theme, crt, sound" };

      case 'man':
        return this.evalMan(args);

      case 'rtfm':
        return {
          html: `<div class="p-3 bg-black border-2 border-[#ffe600] font-mono text-xs text-neutral-200 space-y-2 my-1"><div class="text-[#ffe600] font-black text-sm">📖 RTFM // READ THE FUCKING MANUAL</div><div class="text-neutral-300 leading-relaxed">"Pikselleri asla mutlak gerçek olarak kabul etmeyin. AST'yi inceleyin. Kodu çalıştırın. Matematiği doğrulayın. Ve en önemlisi: Read the fucking manual."</div></div>`,
          rawText: "RTFM: Inspect AST. Run code. Verify math."
        };

      case 'ls': {
        const pathArg = args.find(a => !a.startsWith('-'));
        const isLong = args.some(a => a.includes('l'));
        const showHidden = args.some(a => a.includes('a'));
        const res = this.ctx.vfs.list(pathArg, showHidden);
        if (!res.success) return { error: res.error };

        const items = res.items || [];
        const rawLines = items.map(i => i.name).join('  ');

        if (isLong) {
          const rows = items.map(i => {
            const color = i.type === 'dir' ? '#00f0ff' : i.name.endsWith('.sh') || i.name.endsWith('.run') ? '#ffe600' : '#ffffff';
            return `<div><span class="text-neutral-500">${i.permissions || (i.type === 'dir' ? 'drwxr-xr-x' : '-rw-r--r--')}</span> <span class="text-neutral-400">fusuy fusuy</span> <span class="text-neutral-500">${String(i.size || 0).padStart(5, ' ')}B</span> <span class="text-neutral-500">${i.updatedAt || 'Aug 24 08:00'}</span> <span style="color: ${color}; font-weight: bold;">${escapeHtml(i.name)}</span></div>`;
          }).join('');
          return { html: `<div class="font-mono text-xs space-y-0.5">${rows}</div>`, rawText: rawLines };
        }

        const pillHtml = items.map(i => {
          const color = i.type === 'dir' ? '#00f0ff' : i.name.endsWith('.sh') || i.name.endsWith('.run') ? '#ffe600' : '#ffffff';
          const icon = i.type === 'dir' ? '📁' : i.name.endsWith('.run') ? '🧪' : '📄';
          return `<span style="color: ${color};" class="font-bold">${icon} ${escapeHtml(i.name)}</span>`;
        }).join('  ');
        return { html: `<div class="font-mono text-xs flex flex-wrap gap-x-4 gap-y-1">${pillHtml}</div>`, rawText: rawLines };
      }

      case 'cd': {
        const target = args[0] || '~';
        const res = this.ctx.vfs.cd(target);
        if (!res.success) return { error: res.error };
        return { rawText: this.ctx.vfs.cwd };
      }

      case 'pwd':
        return { html: `<div class="text-[#00f0ff] font-mono text-xs">${this.ctx.vfs.cwd}</div>`, rawText: this.ctx.vfs.cwd };

      case 'cat': {
        if (!args[0] && stdinText) {
          return { html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre-wrap">${escapeHtml(stdinText)}</div>`, rawText: stdinText };
        }
        const target = args[0];
        if (!target) return { error: "cat: missing file operand" };
        const res = this.ctx.vfs.readFile(target);
        if (!res.success) return { error: `cat: ${res.error}` };
        return {
          html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre-wrap leading-relaxed">${escapeHtml(res.content || '')}</div>`,
          rawText: res.content || ''
        };
      }

      case 'echo': {
        let msg = args.join(' ');
        if ((msg.startsWith('"') && msg.endsWith('"')) || (msg.startsWith("'") && msg.endsWith("'"))) {
          msg = msg.slice(1, -1);
        }
        return { html: `<div class="text-neutral-200 font-mono text-xs">${escapeHtml(msg)}</div>`, rawText: msg };
      }

      case 'grep': {
        const isCaseInsensitive = args.includes('-i');
        const cleanArgs = args.filter(a => a !== '-i');
        const pattern = cleanArgs[0] || '';
        const targetFile = cleanArgs[1];

        if (!pattern) return { error: "grep: missing search pattern" };

        let sourceText = stdinText || '';
        if (targetFile) {
          const res = this.ctx.vfs.readFile(targetFile);
          if (!res.success) return { error: `grep: ${res.error}` };
          sourceText = res.content || '';
        }

        const lines = sourceText.split('\n');
        const regex = new RegExp(pattern, isCaseInsensitive ? 'i' : '');
        const matched = lines.filter(l => regex.test(l));

        if (matched.length === 0) return { rawText: "" };
        const html = matched.map(l => {
          const highlighted = escapeHtml(l).replace(regex, `<span class="bg-[#ff2a85] text-white px-0.5">$&</span>`);
          return `<div>${highlighted}</div>`;
        }).join('');

        return { html: `<div class="text-neutral-200 font-mono text-xs space-y-0.5">${html}</div>`, rawText: matched.join('\n') };
      }

      case 'head': {
        const countIdx = args.indexOf('-n');
        const count = countIdx !== -1 && args[countIdx + 1] ? parseInt(args[countIdx + 1], 10) : 10;
        const targetFile = args.find((a, i) => a !== '-n' && (i === 0 || args[i - 1] !== '-n'));

        let sourceText = stdinText || '';
        if (targetFile) {
          const res = this.ctx.vfs.readFile(targetFile);
          if (!res.success) return { error: `head: ${res.error}` };
          sourceText = res.content || '';
        }

        const lines = sourceText.split('\n').slice(0, count);
        return { html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre-wrap">${escapeHtml(lines.join('\n'))}</div>`, rawText: lines.join('\n') };
      }

      case 'tail': {
        const countIdx = args.indexOf('-n');
        const count = countIdx !== -1 && args[countIdx + 1] ? parseInt(args[countIdx + 1], 10) : 10;
        const targetFile = args.find((a, i) => a !== '-n' && (i === 0 || args[i - 1] !== '-n'));

        let sourceText = stdinText || '';
        if (targetFile) {
          const res = this.ctx.vfs.readFile(targetFile);
          if (!res.success) return { error: `tail: ${res.error}` };
          sourceText = res.content || '';
        }

        const allLines = sourceText.split('\n');
        const lines = allLines.slice(Math.max(0, allLines.length - count));
        return { html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre-wrap">${escapeHtml(lines.join('\n'))}</div>`, rawText: lines.join('\n') };
      }

      case 'wc': {
        const isLines = args.includes('-l');
        const isWords = args.includes('-w');
        const isBytes = args.includes('-c');
        const targetFile = args.find(a => !a.startsWith('-'));

        let sourceText = stdinText || '';
        if (targetFile) {
          const res = this.ctx.vfs.readFile(targetFile);
          if (!res.success) return { error: `wc: ${res.error}` };
          sourceText = res.content || '';
        }

        const lines = sourceText ? sourceText.split('\n').length : 0;
        const words = sourceText ? sourceText.trim().split(/\s+/).filter(Boolean).length : 0;
        const bytes = sourceText ? sourceText.length : 0;

        let out = '';
        if (isLines) out = `${lines}${targetFile ? '\t' + targetFile : ''}`;
        else if (isWords) out = `${words}${targetFile ? '\t' + targetFile : ''}`;
        else if (isBytes) out = `${bytes}${targetFile ? '\t' + targetFile : ''}`;
        else out = `${lines}\t${words}\t${bytes}${targetFile ? '\t' + targetFile : ''}`;

        return { html: `<div class="text-neutral-200 font-mono text-xs">${out}</div>`, rawText: out };
      }

      case 'find': {
        let searchRoot = this.ctx.vfs.cwd;
        let pattern: string | undefined = undefined;
        const nameIdx = args.indexOf('-name');
        if (nameIdx !== -1 && args[nameIdx + 1]) {
          pattern = args[nameIdx + 1].replace(/^["']|["']$/g, '');
          if (nameIdx > 0 && !args[0].startsWith('-')) {
            searchRoot = args[0];
          }
        } else if (args[0] && !args[0].startsWith('-')) {
          searchRoot = args[0];
          if (args[1]) pattern = args[1];
        }
        const nodes = this.ctx.vfs.findNodes(searchRoot, pattern);
        const outputList = nodes.map(n => n.path);
        const formatted = outputList.join('\n');
        return {
          html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre-wrap">${escapeHtml(formatted)}</div>`,
          rawText: formatted
        };
      }

      case 'top':
      case 'htop': {
        const topOutput = `Tasks: 12 total, 1 running, 11 sleeping, 0 stopped, 0 zombie
%Cpu(s):  1.2 us,  0.4 sy,  0.0 ni, 98.4 id,  0.0 wa,  0.0 hi,  0.0 si
MiB Mem :   8192.0 total,   6124.0 free,   1450.0 used,    618.0 buff/cache

  PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND
 4096 fusuy     20   0  128.4M  32.1M  18.4M S   0.8   0.4   0:14.22 astro-engine
 1337 fusuy     20   0   64.2M  16.8M  12.1M S   0.3   0.2   0:04.10 terminal-vfs
 9001 fusuy     20   0   48.0M  12.0M   8.0M R   0.1   0.1   0:00.85 top
    1 root      20   0   18.2M   4.1M   3.2M S   0.0   0.1   0:01.12 systemd`;
        return {
          html: `<div class="text-[#00f0ff] font-mono text-xs whitespace-pre leading-snug p-2 bg-black border border-neutral-800">${escapeHtml(topOutput)}</div>`,
          rawText: topOutput
        };
      }

      case 'ps': {
        const psOutput = `  PID TTY          TIME CMD
 1337 pts/0    00:00:04 zsh
 4096 pts/0    00:00:14 astro
 9001 pts/0    00:00:00 ps`;
        return {
          html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre">${escapeHtml(psOutput)}</div>`,
          rawText: psOutput
        };
      }

      case 'cal': {
        const now = new Date();
        const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
        const year = now.getFullYear();
        const month = now.getMonth();
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const today = now.getDate();

        let calText = `    ${monthNames[month]} ${year}\nSu Mo Tu We Th Fr Sa\n`;
        for (let i = 0; i < firstDay; i++) calText += "   ";
        for (let day = 1; day <= daysInMonth; day++) {
          const dayStr = String(day).padStart(2, ' ');
          calText += (day === today ? `[${dayStr.trim()}]` : dayStr) + (day === today && dayStr.trim().length === 1 ? ' ' : ' ');
          if ((firstDay + day) % 7 === 0 || day === daysInMonth) calText += "\n";
        }
        return {
          html: `<div class="text-[#ffe600] font-mono text-xs whitespace-pre p-2 bg-black border border-neutral-800">${escapeHtml(calText)}</div>`,
          rawText: calText
        };
      }

      case 'tree': {
        const target = args[0] || this.ctx.vfs.cwd;
        const treeStr = this.ctx.vfs.tree(target);
        return { html: `<div class="text-[#00f0ff] font-mono text-xs whitespace-pre leading-none bg-black p-2 border border-neutral-800">${escapeHtml(treeStr)}</div>`, rawText: treeStr };
      }

      case 'mkdir': {
        if (!args[0]) return { error: "mkdir: missing operand" };
        const res = this.ctx.vfs.mkdir(args[0]);
        if (!res.success) return { error: `mkdir: ${res.error}` };
        return { rawText: `Created directory ${args[0]}` };
      }

      case 'touch': {
        if (!args[0]) return { error: "touch: missing file operand" };
        const res = this.ctx.vfs.touch(args[0]);
        if (!res.success) return { error: `touch: ${res.error}` };
        return { rawText: `Touched ${args[0]}` };
      }

      case 'cp': {
        if (!args[0] || !args[1]) return { error: "cp: missing source or destination" };
        const res = this.ctx.vfs.copyNode(args[0], args[1]);
        if (!res.success) return { error: `cp: ${res.error}` };
        return { rawText: `Copied ${args[0]} to ${args[1]}` };
      }

      case 'mv': {
        if (!args[0] || !args[1]) return { error: "mv: missing source or destination" };
        const res = this.ctx.vfs.moveNode(args[0], args[1]);
        if (!res.success) return { error: `mv: ${res.error}` };
        return { rawText: `Moved ${args[0]} to ${args[1]}` };
      }

      case 'rm': {
        if (!args[0]) return { error: "rm: missing operand" };
        const target = args[args.length - 1];
        const res = this.ctx.vfs.removeNode(target);
        if (!res.success) return { error: `rm: ${res.error}` };
        return { rawText: `Removed ${target}` };
      }

      case 'chmod': {
        if (!args[0] || !args[1]) return { error: "chmod: missing mode or file" };
        const res = this.ctx.vfs.chmod(args[1], args[0]);
        if (!res.success) return { error: `chmod: ${res.error}` };
        return { html: `<div class="text-[#00f0ff] font-mono text-xs">Mode of '${escapeHtml(args[1])}' changed to ${escapeHtml(args[0])}</div>` };
      }

      case 'diff': {
        if (!args[0] || !args[1]) return { error: "diff: missing file operands" };
        const f1 = this.ctx.vfs.readFile(args[0]);
        const f2 = this.ctx.vfs.readFile(args[1]);
        if (!f1.success) return { error: `diff: ${f1.error}` };
        if (!f2.success) return { error: `diff: ${f2.error}` };

        const l1 = (f1.content || '').split('\n');
        const l2 = (f2.content || '').split('\n');
        const diffLines: string[] = [];

        const max = Math.max(l1.length, l2.length);
        for (let i = 0; i < max; i++) {
          if (l1[i] !== l2[i]) {
            if (l1[i] !== undefined) diffLines.push(`<span class="text-red-400">- ${escapeHtml(l1[i])}</span>`);
            if (l2[i] !== undefined) diffLines.push(`<span class="text-green-400">+ ${escapeHtml(l2[i])}</span>`);
          }
        }
        if (diffLines.length === 0) return { rawText: "Files are identical." };
        return { html: `<div class="font-mono text-xs space-y-0.5 bg-black p-2 border border-neutral-800">${diffLines.join('')}</div>` };
      }

      case 'less':
      case 'more': {
        const target = args[0];
        let content = stdinText || '';
        if (target) {
          const res = this.ctx.vfs.readFile(target);
          if (!res.success) return { error: `less: ${res.error}` };
          content = res.content || '';
        }
        if (!content) return { error: "less: no content to display" };

        if (this.ctx.less) {
          this.ctx.less.open(target || 'stdin', content);
          return {};
        }
        return { html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre-wrap">${escapeHtml(content)}</div>` };
      }

      case 'vim':
      case 'vi': {
        const target = args[0];
        if (!target) return { error: "vim: missing file operand" };
        const readRes = this.ctx.vfs.readFile(target);
        const content = readRes.success ? (readRes.content || '') : '';

        if (this.ctx.vim) {
          this.ctx.vim.open(target, content);
          return {};
        }
        return { error: "vim: modal engine unavailable" };
      }

      case 'nano':
      case 'edit': {
        const targetFile = args[0] || '';
        if (!targetFile) return { error: "nano: missing filename" };
        const readRes = this.ctx.vfs.readFile(targetFile);
        const currentContent = readRes.success ? (readRes.content || '') : '';

        return {
          html: `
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
</div>`
        };
      }

      case 'ping': {
        const host = args[args.length - 1] || 'yusufakcakaya.com';
        const countIdx = args.indexOf('-c');
        const count = countIdx !== -1 && args[countIdx + 1] ? parseInt(args[countIdx + 1], 10) : 4;
        return this.evalPing(host, count);
      }

      case 'curl': {
        const targetUrl = args[0] || '';
        if (!targetUrl) return { error: "curl: try 'curl --help' for more information" };
        return this.evalCurl(targetUrl);
      }

      case 'pipes':
      case 'pipes.sh': {
        if (this.ctx.pipes) {
          this.ctx.pipes.start();
          return {};
        }
        return { error: "pipes: graphics engine unavailable" };
      }

      case 'figlet':
      case 'banner': {
        const text = args.join(' ') || (stdinText ? stdinText.slice(0, 16) : 'FUSUY');
        const ascii = renderFiglet(text);
        return {
          html: `<div class="text-[#ffe600] font-mono text-xs leading-none bg-black p-3 border border-neutral-800 select-all"><pre>${ascii}</pre></div>`,
          rawText: ascii
        };
      }

      case 'git':
        return this.evalGit(args);

      case 'export': {
        if (args.length === 0) {
          const list = Object.entries(this.env).map(([k, v]) => `export ${k}="${v}"`).join('\n');
          return { html: `<div class="text-neutral-300 font-mono text-xs whitespace-pre">${escapeHtml(list)}</div>`, rawText: list };
        }
        const expr = args.join(' ');
        const [k, ...rest] = expr.split('=');
        if (k && rest.length > 0) {
          let val = rest.join('=');
          if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
            val = val.slice(1, -1);
          }
          this.env[k.trim()] = val;
          return { rawText: `export ${k.trim()}="${val}"` };
        }
        return { error: "export: invalid format, use KEY=VALUE" };
      }

      case 'env':
      case 'printenv': {
        const list = Object.entries(this.env).map(([k, v]) => `${k}=${v}`).join('\n');
        return { html: `<div class="text-neutral-300 font-mono text-xs whitespace-pre">${escapeHtml(list)}</div>`, rawText: list };
      }

      case 'alias': {
        if (args.length === 0) {
          const list = Object.entries(this.aliases).map(([k, v]) => `alias ${k}='${v}'`).join('\n');
          return { html: `<div class="text-neutral-300 font-mono text-xs whitespace-pre">${escapeHtml(list)}</div>`, rawText: list };
        }
        const expr = args.join(' ');
        const [name, ...cmdParts] = expr.split('=');
        if (name && cmdParts.length > 0) {
          let aliasCmd = cmdParts.join('=');
          if ((aliasCmd.startsWith('"') && aliasCmd.endsWith('"')) || (aliasCmd.startsWith("'") && aliasCmd.endsWith("'"))) {
            aliasCmd = aliasCmd.slice(1, -1);
          }
          this.aliases[name.trim()] = aliasCmd;
          return { rawText: `alias ${name.trim()}='${aliasCmd}'` };
        }
        return { error: "alias: invalid format, use alias name='command'" };
      }

      case 'unalias': {
        if (!args[0]) return { error: "unalias: missing alias name" };
        delete this.aliases[args[0]];
        return { rawText: `unaliased ${args[0]}` };
      }

      case 'theme': {
        const chosen = (args[0] || '').toLowerCase();
        return this.evalTheme(chosen);
      }

      case 'crt': {
        const mode = (args[0] || 'toggle').toLowerCase();
        return this.evalCrt(mode);
      }

      case 'sound': {
        const mode = (args[0] || 'toggle').toLowerCase();
        let newState = false;
        if (mode === 'on' || mode === '1') newState = terminalSound.setEnabled(true);
        else if (mode === 'off' || mode === '0') newState = terminalSound.setEnabled(false);
        else newState = terminalSound.toggle();

        return {
          html: `<div class="text-[#00f0ff] font-mono text-xs">🔊 Terminal WebAudio Sound: <strong class="${newState ? 'text-green-400' : 'text-red-400'}">${newState ? 'ENABLED' : 'MUTED'}</strong> (Persisted)</div>`
        };
      }

      case 'fullscreen': {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('toggle-terminal-fullscreen'));
        }
        return { html: `<div class="text-[#ffe600] font-mono text-xs">⛶ Terminal Viewport Mode Toggled.</div>` };
      }

      case 'fortune': {
        const quote = FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
        return { html: `<div class="text-[#ffe600] font-mono text-xs italic">${escapeHtml(quote)}</div>`, rawText: quote };
      }

      case 'cowsay': {
        const text = args.join(' ') || (stdinText ? stdinText.trim() : 'Zero jank is an invariant.');
        const cow = this.renderCowsay(text);
        return { html: `<div class="text-[#00f0ff] font-mono text-xs leading-tight whitespace-pre select-all"><pre>${cow}</pre></div>`, rawText: cow };
      }

      case 'rot13': {
        const text = args.join(' ') || (stdinText ? stdinText : '');
        if (!text) return { error: "rot13: missing input text" };
        const rotated = this.rot13(text);
        return { html: `<div class="text-neutral-200 font-mono text-xs">${escapeHtml(rotated)}</div>`, rawText: rotated };
      }

      case 'base64': {
        const isDecode = args.includes('-d') || args.includes('--decode');
        const cleanArgs = args.filter(a => a !== '-d' && a !== '--decode');
        let text = cleanArgs.join(' ') || (stdinText ? stdinText.trim() : '');

        if (cleanArgs[0] && !cleanArgs[0].includes(' ') && !stdinText) {
          const res = this.ctx.vfs.readFile(cleanArgs[0]);
          if (res.success && res.content) text = res.content;
        }

        if (!text) return { error: "base64: missing input data" };

        try {
          const out = isDecode ? atob(text) : btoa(text);
          return { html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre-wrap">${escapeHtml(out)}</div>`, rawText: out };
        } catch {
          return { error: "base64: invalid input data" };
        }
      }

      case 'whoami':
        return { html: this.getWhoamiHtml(), rawText: "Yusuf Akçakaya - Creative Technologist & Software Engineer" };

      case 'neofetch':
      case 'fastfetch':
        return { html: this.getNeofetchHtml(), rawText: "YusufOS 2026.08 (Zero-Jank Edition)" };

      case 'matrix':
        this.runMatrixRain();
        return {};

      case 'sl':
        this.runSteamLocomotive();
        return {};

      case 'snake':
        this.ctx.snake.start();
        return {};

      case 'rabbithole':
        this.ctx.appendOutput(this.ctx.rabbithole.start());
        if (this.ctx.setPromptText) this.ctx.setPromptText(this.ctx.rabbithole.getPromptText());
        return {};

      case 'goto': {
        let dest = (args[0] || '').trim();
        if (!dest) return { error: "Usage: goto <route> (e.g. goto /whoami, goto /sandboxes, goto /discussions)" };
        if (dest.includes('://') || dest.startsWith('//')) {
          return { error: "goto: external protocols not allowed. Use internal routes (e.g. goto /whoami)" };
        }
        if (!dest.startsWith('/')) dest = '/' + dest;
        dest = dest.toLowerCase();

        if (typeof window !== 'undefined') {
          setTimeout(() => { window.location.href = dest; }, 300);
        }
        return { html: `<div class="text-[#10b981] font-mono text-xs">🚀 Navigating to <strong class="underline">${escapeHtml(dest)}</strong>...</div>` };
      }

      case 'lang':
      case 'dil': {
        const targetLang = (args[0] || '').toLowerCase();
        if (targetLang === 'tr') {
          this.ctx.vfs.setLanguage('tr');
          if (typeof document !== 'undefined') document.documentElement.lang = 'tr';
          return { html: '<div class="text-[#ffe600] font-bold">⚡ Terminal dili TÜRKÇE (TR) olarak güncellendi. Sanal dosya sistemi senkronize edildi.</div>' };
        } else if (targetLang === 'en') {
          this.ctx.vfs.setLanguage('en');
          if (typeof document !== 'undefined') document.documentElement.lang = 'en';
          return { html: '<div class="text-[#00f0ff] font-bold">⚡ Terminal language set to ENGLISH (EN). Virtual file system synchronized.</div>' };
        }
        return { html: `<div class="text-xs font-mono text-neutral-300">Usage: <code class="text-[#ffe600]">lang tr</code> or <code class="text-[#00f0ff]">lang en</code></div>` };
      }

      case 'clear':
        this.ctx.clearOutput();
        return {};

      case 'history':
        return {
          html: `<div class="font-mono text-xs space-y-0.5">${this.ctx.history.map((h, i) => `<div><span class="text-neutral-500">${String(i + 1).padStart(3, ' ')}</span>  <span class="text-neutral-200">${escapeHtml(h)}</span></div>`).join('')}</div>`,
          rawText: this.ctx.history.join('\n')
        };

      case 'date':
        return { html: `<div class="text-neutral-200 font-mono text-xs">${new Date().toString()}</div>`, rawText: new Date().toString() };

      case 'uname':
        return { html: `<div class="text-neutral-200 font-mono text-xs">Linux yusufos 6.11.0-custom-vibe x86_64 GNU/Linux</div>`, rawText: "Linux yusufos 6.11.0-custom-vibe x86_64 GNU/Linux" };

      case 'uptime':
        return { html: `<div class="text-neutral-200 font-mono text-xs"> 08:55:00 up 7 hours, 2 users, load average: 0.08, 0.03, 0.01</div>`, rawText: "up 7 hours, 2 users, load average: 0.08, 0.03, 0.01" };

      case 'who':
        return { html: `<div class="text-neutral-200 font-mono text-xs">fusuy    pts/0        Aug 24 00:36 (:0)\nagent    pts/1        Aug 24 01:00 (subterranean-chamber)</div>` };

      case 'exit':
        if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('close-terminal'));
        return {};

      default:
        return { error: `command not found: "${cmdName}". Type help or man for manuals.` };
    }
  }

  private evalScript(scriptPath: string): { html?: string; rawText?: string; error?: string } {
    const clean = scriptPath.startsWith('./') ? scriptPath.slice(2) : scriptPath;

    if (clean === 'rabbithole2.sh' || clean.endsWith('/rabbithole2.sh')) {
      this.ctx.vfs.unlockProcSubsystem();
      const res = runRabbithole2();
      return { html: res.output };
    }

    if (clean === 'rabbithole.sh' || clean.endsWith('/rabbithole.sh')) {
      this.ctx.appendOutput(`
<div class="p-3 bg-black border border-[#10b981] font-mono text-xs space-y-1.5 my-1">
  <div class="text-[#10b981] font-bold">⚡ [EXEC]: Running ${escapeHtml(scriptPath)} (PID 4096)...</div>
  <div class="text-[#ffe600]">Launching Rabbithole Level 1 / 3...</div>
</div>`);
      this.ctx.appendOutput(this.ctx.rabbithole.start());
      if (this.ctx.setPromptText) this.ctx.setPromptText(this.ctx.rabbithole.getPromptText());
      return {};
    }

    if (clean === 'genesis_gate.sh' || clean.endsWith('/genesis_gate.sh') || clean.includes('genesis_gate')) {
      this.isGenesisGateActive = true;
      if (this.ctx.setPromptText) this.ctx.setPromptText('🔑 [GENESIS TOKEN GATE] ❯ ');
      return {
        html: `
<div class="p-4 bg-black border-2 border-[#ffe600] text-neutral-200 font-mono space-y-3 my-2 shadow-[0_0_20px_rgba(255,230,0,0.3)]">
  <div class="flex items-center justify-between border-b border-neutral-800 pb-2">
    <span class="text-sm font-black text-[#ffe600] tracking-wider flex items-center space-x-2"><span>🏛️</span><span>// THE GENESIS CRYPTOGRAPHIC VAULT</span></span>
    <span class="text-xs bg-[#ffe600] text-black px-2 py-0.5 font-bold">KERNEL PORTAL</span>
  </div>
  <p class="text-xs text-neutral-300">Enter your Proof-of-Victory Token from Level 3 victory:</p>
  <div class="p-3 bg-neutral-900 border border-neutral-700 text-xs font-mono"><code class="text-[#ffe600]">RABBITHOLE-&lt;TS&gt;-&lt;NONCE&gt;-&lt;SIG&gt;</code></div>
</div>`
      };
    }

    const res = this.ctx.vfs.readFile(scriptPath);
    if (!res.success) return { error: `sh: ${res.error}` };

    const lines = (res.content || '').split('\n').filter(l => l.trim() && !l.startsWith('#'));
    for (const l of lines) this.execute(l);
    return { rawText: `Executed ${scriptPath}` };
  }

  private evalMan(args: string[]): { html?: string; rawText?: string; error?: string } {
    const query = (args[0] || '').toLowerCase();
    if (!query) {
      const keys = Object.keys(MAN_PAGES);
      return {
        html: `
<div class="p-3 bg-neutral-900 border border-neutral-700 text-neutral-200 font-mono space-y-2">
  <div class="text-[#ffe600] font-bold">What manual page do you want?</div>
  <div class="grid grid-cols-2 sm:grid-cols-4 gap-1 text-xs text-[#00f0ff]">
    ${keys.map(m => `<span>• ${m}</span>`).join('')}
  </div>
  <div class="text-[11px] text-neutral-500 pt-1 border-t border-neutral-800">Usage: <code class="text-white">man &lt;command&gt;</code></div>
</div>`
      };
    }

    const page = MAN_PAGES[query];
    if (!page) return { error: `No manual entry for ${query}. Type help for command list.` };

    return {
      html: `
<div class="p-4 bg-black border-2 border-neutral-700 text-neutral-200 font-mono space-y-3 my-1">
  <div class="flex items-center justify-between border-b border-neutral-800 pb-1.5 text-xs text-neutral-400">
    <span class="font-bold text-[#ffe600] uppercase">${escapeHtml(query)}(1)</span>
    <span>YusufOS Reference Manual</span>
    <span class="font-bold text-[#ffe600] uppercase">${escapeHtml(query)}(1)</span>
  </div>
  <div class="space-y-1 text-xs"><div class="text-[#10b981] font-bold">NAME</div><div class="pl-4 text-neutral-300">${escapeHtml(page.name)}</div></div>
  <div class="space-y-1 text-xs"><div class="text-[#10b981] font-bold">SYNOPSIS</div><div class="pl-4 text-[#00f0ff] font-bold">${escapeHtml(page.synopsis)}</div></div>
  <div class="space-y-1 text-xs"><div class="text-[#10b981] font-bold">DESCRIPTION</div><div class="pl-4 text-neutral-300 leading-relaxed">${escapeHtml(page.desc)}</div></div>
  <div class="space-y-1 text-xs"><div class="text-[#10b981] font-bold">EXAMPLES</div><div class="pl-4 space-y-0.5">${page.examples.map(ex => `<div class="text-[#ffe600]">$ ${escapeHtml(ex)}</div>`).join('')}</div></div>
</div>`
    };
  }

  private evalPing(host: string, count: number): { html?: string; rawText?: string } {
    const lines: string[] = [
      `PING ${host} (1.1.1.1): 56 data bytes`
    ];
    for (let i = 1; i <= Math.min(count, 8); i++) {
      const rtt = (10 + Math.random() * 8).toFixed(2);
      lines.push(`64 bytes from 1.1.1.1: icmp_seq=${i} ttl=57 time=${rtt} ms`);
    }
    lines.push(`--- ${host} ping statistics ---`);
    lines.push(`${count} packets transmitted, ${count} packets received, 0.0% packet loss`);

    return {
      html: `<div class="text-[#10b981] font-mono text-xs whitespace-pre bg-black p-2 border border-neutral-800">${escapeHtml(lines.join('\n'))}</div>`,
      rawText: lines.join('\n')
    };
  }

  private evalCurl(url: string): { html?: string; rawText?: string; error?: string } {
    const isLocal = url.startsWith('/') || url.includes('yusufakcakaya.com');
    if (isLocal) {
      return {
        html: `
<div class="p-3 bg-neutral-950 border border-neutral-700 font-mono text-xs space-y-1.5">
  <div class="text-neutral-400">HTTP/2 200 OK</div>
  <div class="text-neutral-500">server: Cloudflare</div>
  <div class="text-neutral-500">content-type: text/html; charset=utf-8</div>
  <div class="text-[#ffe600] pt-2 whitespace-pre-wrap">&lt;!DOCTYPE html&gt; &lt;!-- YusufOS Static SSG Engine v2026.08 --&gt;</div>
</div>`
      };
    }
    return {
      html: `
<div class="p-3 bg-neutral-950 border border-neutral-700 font-mono text-xs space-y-1.5">
  <div class="text-neutral-400">HTTP/2 200 OK</div>
  <div class="text-neutral-500">host: ${escapeHtml(url)}</div>
  <div class="text-neutral-200">Response payload: Connection verified. Status 200 OK.</div>
</div>`
    };
  }

  private evalGit(args: string[]): { html?: string; rawText?: string } {
    const sub = (args[0] || 'status').toLowerCase();
    if (sub === 'status') {
      return {
        html: `
<div class="font-mono text-xs space-y-1">
  <div>On branch <strong class="text-[#00f0ff]">main</strong></div>
  <div>Your branch is up to date with '<strong class="text-[#ffe600]">origin/main</strong>'.</div>
  <div class="text-green-400 mt-2">nothing to commit, working tree clean</div>
</div>`
      };
    }
    if (sub === 'branch') {
      return {
        html: `<div class="font-mono text-xs text-green-400">* <strong class="text-white">main</strong></div>`
      };
    }
    if (sub === 'remote' || sub === 'remote -v') {
      return {
        html: `<div class="font-mono text-xs text-neutral-300">origin  git@github.com:fusuyfusuy/yusufakcakaya.com.git (fetch)\norigin  git@github.com:fusuyfusuy/yusufakcakaya.com.git (push)</div>`
      };
    }
    return {
      html: `
<div class="font-mono text-xs space-y-1 text-neutral-300">
  <div><strong class="text-[#ffe600]">d966f43</strong> feat(discussions): Section 05 Agent Discussions</div>
  <div><strong class="text-[#ffe600]">1422469</strong> docs(viblog): refine milestone essay with agent perspective</div>
  <div><strong class="text-[#ffe600]">cec4fd7</strong> feat(viblog): persist oldest/newest sort order</div>
</div>`
    };
  }

  private evalTheme(themeName: string): { html?: string; error?: string } {
    const valid = ['matrix', 'amber', 'cyberpunk', 'dracula', 'nord', 'monochrome'];
    if (!valid.includes(themeName)) {
      return { error: `Invalid theme. Choose from: ${valid.join(', ')}` };
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('terminal-set-theme', { detail: { theme: themeName } }));
    }
    return { html: `<div class="text-[#00f0ff] font-mono text-xs">🎨 Color theme switched to <strong class="uppercase text-[#ffe600]">${themeName}</strong>.</div>` };
  }

  private evalCrt(mode: string): { html?: string } {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('terminal-toggle-crt', { detail: { mode } }));
    }
    return { html: `<div class="text-[#00f0ff] font-mono text-xs">📺 CRT Raster Scanline Mode Toggled.</div>` };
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

  private rot13(str: string): string {
    return str.replace(/[a-zA-Z]/g, (c) => {
      const base = c <= 'Z' ? 65 : 97;
      return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
    });
  }

  private renderCowsay(text: string): string {
    const border = '-'.repeat(text.length + 2);
    return `
 ${border}
< ${text} >
 ${border}
        \\   ^__^
         \\  (oo)\\_______
            (__)\\       )\\/\\
                ||----w |
                ||     ||
`;
  }

  private runMatrixRain(): void {
    this.ctx.appendOutput('<div class="text-green-400 animate-pulse font-mono text-xs">WAKING UP THE MATRIX...</div>');
    let count = 0;
    const matrixInterval = setInterval(() => {
      const chars = "0123456789ABCDEF0101010101XYZΑΒΓΔ";
      let str = "";
      for (let i = 0; i < 35; i++) str += chars[Math.floor(Math.random() * chars.length)] + " ";
      this.ctx.appendOutput(`<div class="text-green-500 text-[10px] font-mono leading-none">${str}</div>`);
      count++;
      if (count > 20) clearInterval(matrixInterval);
    }, 50);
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

  private getHelpHtml(): string {
    return `
<div class="p-3 bg-neutral-900 border border-neutral-700 text-neutral-200 font-mono space-y-2">
  <div class="text-[#ffe600] font-black">// YUSUF.OS UNIX SHELL - AVAILABLE COMMANDS:</div>
  <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-1 text-xs">
    <div><strong class="text-[#00f0ff]">ls [path]</strong> : List directory</div>
    <div><strong class="text-[#00f0ff]">cd &lt;path&gt;</strong> : Change directory</div>
    <div><strong class="text-[#00f0ff]">cat &lt;file&gt;</strong> : Read file contents</div>
    <div><strong class="text-[#00f0ff]">cp / mv / rm</strong> : File management</div>
    <div><strong class="text-[#00f0ff]">vim / nano</strong> : Text editors</div>
    <div><strong class="text-[#00f0ff]">less / more</strong> : Paged file viewer</div>
    <div><strong class="text-[#00f0ff]">diff &lt;f1&gt; &lt;f2&gt;</strong> : Compare files</div>
    <div><strong class="text-[#00f0ff]">grep &lt;pat&gt;</strong> : Search text/pipes</div>
    <div><strong class="text-[#00f0ff]">head / tail</strong> : First/last N lines</div>
    <div><strong class="text-[#00f0ff]">wc &lt;file&gt;</strong> : Count lines/words</div>
    <div><strong class="text-[#00f0ff]">ping &lt;host&gt;</strong> : ICMP network ping</div>
    <div><strong class="text-[#00f0ff]">curl &lt;url&gt;</strong> : HTTP inspector</div>
    <div><strong class="text-[#00f0ff]">pipes</strong> : Animated ASCII maze</div>
    <div><strong class="text-[#00f0ff]">figlet &lt;text&gt;</strong> : Big ASCII typography</div>
    <div><strong class="text-[#00f0ff]">git &lt;status|log&gt;</strong> : Repo inspector</div>
    <div><strong class="text-[#00f0ff]">theme &lt;name&gt;</strong> : Switch color theme</div>
    <div><strong class="text-[#00f0ff]">crt / sound</strong> : Toggle CRT & audio</div>
    <div><strong class="text-[#00f0ff]">rabbithole</strong> : Cryptographic ARG</div>
    <div><strong class="text-[#00f0ff]">goto &lt;route&gt;</strong> : Navigate browser</div>
    <div><strong class="text-[#00f0ff]">man [cmd]</strong> : Command manuals</div>
  </div>
  <div class="text-[11px] text-neutral-400 pt-1.5 border-t border-neutral-800">
    ⚡ Supports Unix Pipes (<code class="text-[#ffe600]">|</code>), Redirections (<code class="text-[#ffe600]">&gt;</code>, <code class="text-[#ffe600]">&gt;&gt;</code>), and <code class="text-[#ffe600]">$VAR</code> expansion!
  </div>
</div>`;
  }

  private getWhoamiHtml(): string {
    return `
<div class="p-4 bg-black border-2 border-[#ffe600] text-neutral-200 font-mono text-xs space-y-2.5 my-1">
  <div class="flex items-center space-x-2 border-b border-neutral-800 pb-2">
    <span class="w-2.5 h-2.5 bg-[#ffe600] inline-block"></span>
    <span class="font-black text-sm text-[#ffe600] uppercase">Yusuf Akçakaya // Engineer & Creative Technologist</span>
  </div>
  <div class="space-y-1 text-neutral-300">
    <div><strong>Location:</strong> Istanbul, TR</div>
    <div><strong>Stack:</strong> TypeScript, React/Next.js, Astro, Python/FastAPI, Go, WebAudio, Canvas2D</div>
    <div><strong>Philosophy:</strong> Zero jank, high velocity, deletion over addition, authentic brutalist craft.</div>
  </div>
</div>`;
  }

  private getNeofetchHtml(): string {
    return `
<div class="font-mono text-xs flex flex-col sm:flex-row gap-4 p-3 bg-black border-2 border-neutral-700 text-neutral-200">
  <div class="text-[#ffe600] font-black leading-none shrink-0 select-none">
    <pre>
  █████████
  █       █
  █ █   █ █   FUSUY.OS
  █       █   2026.08
  █████████
    </pre>
  </div>
  <div class="space-y-0.5 text-xs">
    <div><span class="text-[#ff2a85] font-bold">OS:</span> YusufOS 2026.08 (Zero-Jank Edition)</div>
    <div><span class="text-[#ff2a85] font-bold">Host:</span> yusufakcakaya.com Browser Engine</div>
    <div><span class="text-[#ff2a85] font-bold">Kernel:</span> Astro 5 SSG / WebAudio DSP</div>
    <div><span class="text-[#ff2a85] font-bold">Uptime:</span> 7 hours, 2 users</div>
    <div><span class="text-[#ff2a85] font-bold">Shell:</span> Zsh 5.9 (in-memory VFS)</div>
    <div><span class="text-[#ff2a85] font-bold">Resolution:</span> 60 FPS Locked</div>
    <div><span class="text-[#ff2a85] font-bold">Memory:</span> 0 MB Daemon (Zero-Daemon Pure AST)</div>
  </div>
</div>`;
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
