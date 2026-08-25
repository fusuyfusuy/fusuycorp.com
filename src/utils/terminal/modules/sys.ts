import type { CommandDef } from '../types.ts';
import { escapeHtml } from '../ansi.ts';
import { TerminalSessionStore } from '../session.ts';

export const sysCommands: CommandDef[] = [
  {
    name: 'export',
    description: 'Set environment variables',
    man: {
      name: "export - set environment variables",
      synopsis: "export [KEY=VAL...]",
      desc: "Set shell environment variables accessible via $KEY expansion.",
      examples: ["export NAME=Yusuf", "export THEME=matrix", "export"]
    },
    execute: (args, ctx) => {
      if (args.length === 0) {
        const list = Object.entries(ctx.env).map(([k, v]) => `export ${k}="${v}"`).join('\n');
        return { html: `<div class="text-neutral-300 font-mono text-xs whitespace-pre">${escapeHtml(list)}</div>`, rawText: list, exitCode: 0 };
      }
      const expr = args.join(' ');
      const [k, ...rest] = expr.split('=');
      if (k && rest.length > 0) {
        let val = rest.join('=');
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1);
        }
        ctx.env[k.trim()] = val;
        return { rawText: `export ${k.trim()}="${val}"`, exitCode: 0 };
      }
      return { error: "export: invalid format, use KEY=VALUE", exitCode: 1 };
    }
  },
  {
    name: 'env',
    aliases: ['printenv'],
    description: 'Print environment variables',
    man: {
      name: "env / printenv - print environment variables",
      synopsis: "env",
      desc: "Display all defined shell environment variables.",
      examples: ["env", "printenv", "printenv USER"]
    },
    execute: (args, ctx) => {
      const targetVar = args[0];
      if (targetVar) {
        const val = ctx.env[targetVar];
        if (val !== undefined) return { rawText: val, exitCode: 0 };
        return { exitCode: 1 };
      }
      const list = Object.entries(ctx.env).map(([k, v]) => `${k}=${v}`).join('\n');
      return { html: `<div class="text-neutral-300 font-mono text-xs whitespace-pre">${escapeHtml(list)}</div>`, rawText: list, exitCode: 0 };
    }
  },
  {
    name: 'set',
    description: 'Display shell environment variables',
    execute: (_, ctx) => {
      const list = Object.entries(ctx.env).map(([k, v]) => `${k}=${v}`).join('\n');
      return { html: `<div class="text-neutral-300 font-mono text-xs whitespace-pre">${escapeHtml(list)}</div>`, rawText: list, exitCode: 0 };
    }
  },
  {
    name: 'unset',
    description: 'Unset shell environment variables',
    execute: (args, ctx) => {
      if (!args[0]) return { error: "unset: missing variable name", exitCode: 1 };
      delete ctx.env[args[0]];
      return { rawText: `unset ${args[0]}`, exitCode: 0 };
    }
  },
  {
    name: 'alias',
    description: 'Create or display aliases',
    man: {
      name: "alias - define or display aliases",
      synopsis: "alias [name='command']",
      desc: "Create custom command abbreviations.",
      examples: ["alias ll='ls -la'", "alias cls='clear'", "alias"]
    },
    execute: (args, ctx) => {
      if (args.length === 0) {
        const list = Object.entries(ctx.aliases).map(([k, v]) => `alias ${k}='${v}'`).join('\n');
        return { html: `<div class="text-neutral-300 font-mono text-xs whitespace-pre">${escapeHtml(list)}</div>`, rawText: list, exitCode: 0 };
      }
      const expr = args.join(' ');
      const [name, ...cmdParts] = expr.split('=');
      if (name && cmdParts.length > 0) {
        let aliasCmd = cmdParts.join('=');
        if ((aliasCmd.startsWith('"') && aliasCmd.endsWith('"')) || (aliasCmd.startsWith("'") && aliasCmd.endsWith("'"))) {
          aliasCmd = aliasCmd.slice(1, -1);
        }
        ctx.aliases[name.trim()] = aliasCmd;
        return { rawText: `alias ${name.trim()}='${aliasCmd}'`, exitCode: 0 };
      }
      return { error: "alias: invalid format, use alias name='command'", exitCode: 1 };
    }
  },
  {
    name: 'unalias',
    description: 'Remove command alias definitions',
    man: {
      name: "unalias - remove alias definitions",
      synopsis: "unalias <name...>",
      desc: "Remove each NAME from the list of defined aliases.",
      examples: ["unalias ll"]
    },
    execute: (args, ctx) => {
      if (!args[0]) return { error: "unalias: missing alias name", exitCode: 1 };
      delete ctx.aliases[args[0]];
      return { rawText: `unaliased ${args[0]}`, exitCode: 0 };
    }
  },
  {
    name: 'which',
    aliases: ['whereis', 'type'],
    description: 'Locate a command and describe its resolution',
    man: {
      name: "which - locate a command",
      synopsis: "which <command...>",
      desc: "Locate a command and print its resolution type (shell builtin, alias, or executable binary).",
      examples: ["which ls", "which vim", "which ll"]
    },
    execute: (args, ctx) => {
      const query = args[0];
      if (!query) return { error: "which: missing operand", exitCode: 1 };

      if (ctx.aliases[query]) {
        const out = `${query} is an alias for ${ctx.aliases[query]}`;
        return { html: `<div class="text-neutral-300 font-mono text-xs">${escapeHtml(out)}</div>`, rawText: out, exitCode: 0 };
      }

      // Check if command is registered or in /bin
      const binNode = ctx.vfs.getNode(`/bin/${query}`);
      if (binNode) {
        const out = `${query} is a shell built-in command (/bin/${query})`;
        return { html: `<div class="text-[#00f0ff] font-mono text-xs">${escapeHtml(out)}</div>`, rawText: `/bin/${query}`, exitCode: 0 };
      }

      return { error: `which: no ${query} in (${ctx.env.PATH || '/bin'})`, exitCode: 1 };
    }
  },
  {
    name: 'id',
    description: 'Print real and effective user and group IDs',
    man: {
      name: "id - print real and effective user and group IDs",
      synopsis: "id [-u] [-g] [-un] [-gn]",
      desc: "Print user and group information for the current user.",
      examples: ["id", "id -u", "id -un"]
    },
    execute: (args) => {
      const flagStr = args.filter(a => a.startsWith('-')).join('');
      const isUser = flagStr.includes('u');
      const isGroup = flagStr.includes('g');
      const isName = flagStr.includes('n');

      if (isUser && isName) return { rawText: "fusuy", exitCode: 0 };
      if (isUser) return { rawText: "1000", exitCode: 0 };
      if (isGroup && isName) return { rawText: "fusuy", exitCode: 0 };
      if (isGroup) return { rawText: "1000", exitCode: 0 };

      const idStr = "uid=1000(fusuy) gid=1000(fusuy) groups=1000(fusuy),27(sudo),1337(matrix)";
      return { html: `<div class="text-neutral-200 font-mono text-xs">${escapeHtml(idStr)}</div>`, rawText: idStr, exitCode: 0 };
    }
  },
  {
    name: 'uname',
    description: 'Print system and kernel architecture information',
    man: {
      name: "uname - print system information",
      synopsis: "uname [-a] [-s] [-r] [-m] [-n]",
      desc: "Print system information such as kernel name, release, machine architecture, and hostname.",
      examples: ["uname -a", "uname -s", "uname -r"]
    },
    execute: (args) => {
      const isAll = args.includes('-a');
      const isRelease = args.includes('-r');
      const isArch = args.includes('-m');

      let out = "Linux";
      if (isAll) out = "Linux workbench 6.12.0-fusuy-quantum #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux";
      else if (isRelease) out = "6.12.0-fusuy-quantum";
      else if (isArch) out = "x86_64";

      return { html: `<div class="text-neutral-200 font-mono text-xs">${escapeHtml(out)}</div>`, rawText: out, exitCode: 0 };
    }
  },
  {
    name: 'date',
    description: 'Print current date and time with format options',
    man: {
      name: "date - print or set the system date and time",
      synopsis: "date [format]",
      desc: "Display the current time in the given format (+%Y-%m-%d, +%H:%M:%S, etc.).",
      examples: ["date", "date +%Y-%m-%d", "date +%s"]
    },
    execute: (args) => {
      const now = new Date();
      const fmt = args[0] || '';
      let out = now.toString();

      if (fmt.startsWith('+')) {
        const spec = fmt.slice(1);
        out = spec
          .replace(/%Y/g, String(now.getFullYear()))
          .replace(/%m/g, String(now.getMonth() + 1).padStart(2, '0'))
          .replace(/%d/g, String(now.getDate()).padStart(2, '0'))
          .replace(/%H/g, String(now.getHours()).padStart(2, '0'))
          .replace(/%M/g, String(now.getMinutes()).padStart(2, '0'))
          .replace(/%S/g, String(now.getSeconds()).padStart(2, '0'))
          .replace(/%s/g, String(Math.floor(now.getTime() / 1000)));
      }

      return { html: `<div class="text-neutral-200 font-mono text-xs">${escapeHtml(out)}</div>`, rawText: out, exitCode: 0 };
    }
  },
  {
    name: 'uptime',
    description: 'Tell how long the system has been running',
    man: {
      name: "uptime - tell how long the system has been running",
      synopsis: "uptime",
      desc: "Tell how long the system has been running, current active users, and load average.",
      examples: ["uptime"]
    },
    execute: () => {
      const out = " 08:55:00 up 7 hours, 2 users, load average: 0.08, 0.03, 0.01";
      return { html: `<div class="text-neutral-200 font-mono text-xs">${escapeHtml(out)}</div>`, rawText: out, exitCode: 0 };
    }
  },
  {
    name: 'who',
    description: 'Show who is logged on',
    execute: () => ({
      html: `<div class="text-neutral-200 font-mono text-xs">fusuy    pts/0        Aug 24 00:36 (:0)\nagent    pts/1        Aug 24 01:00 (subterranean-chamber)</div>`,
      rawText: "fusuy pts/0 Aug 24 00:36 (:0)",
      exitCode: 0
    })
  },
  {
    name: 'cal',
    description: 'Display a calendar',
    man: {
      name: "cal - display a calendar",
      synopsis: "cal",
      desc: "Display a calendar of the current month with current date highlighted.",
      examples: ["cal"]
    },
    execute: () => {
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
        rawText: calText,
        exitCode: 0
      };
    }
  },
  {
    name: 'top',
    aliases: ['htop'],
    description: 'Display Linux processes and system load',
    man: {
      name: "top / htop - display Linux processes",
      synopsis: "top",
      desc: "Display dynamic real-time view of running tasks and CPU core utilization.",
      examples: ["top", "htop"]
    },
    execute: () => {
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
        rawText: topOutput,
        exitCode: 0
      };
    }
  },
  {
    name: 'ps',
    description: 'Report process status snapshot',
    man: {
      name: "ps - report process status snapshot",
      synopsis: "ps [aux]",
      desc: "Display information about a selection of the active processes.",
      examples: ["ps", "ps aux"]
    },
    execute: () => {
      const psOutput = `  PID TTY          TIME CMD
 1337 pts/0    00:00:04 zsh
 4096 pts/0    00:00:14 astro
 9001 pts/0    00:00:00 ps`;
      return {
        html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre">${escapeHtml(psOutput)}</div>`,
        rawText: psOutput,
        exitCode: 0
      };
    }
  },
  {
    name: 'sleep',
    description: 'Delay execution for specified number of seconds',
    execute: async (args, ctx) => {
      const sec = parseFloat(args[0] || '1') || 1;
      const ms = sec * 1000;
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(resolve, ms);
        if (ctx.signal) {
          ctx.signal.addEventListener('abort', () => {
            clearTimeout(timer);
            reject(new Error('Interrupted (SIGINT)'));
          });
        }
      });
      return { rawText: "", exitCode: 0 };
    }
  },
  {
    name: 'jobs',
    description: 'List active background jobs',
    execute: () => ({
      rawText: "No active background jobs.",
      exitCode: 0
    })
  },
  {
    name: 'full-reset',
    aliases: ['factory-reset', 'reset-all'],
    description: 'Reset terminal state or complete webpage state to ground zero',
    man: {
      name: "full-reset - reset terminal or webpage state to ground zero",
      synopsis: "full-reset [--full]",
      desc: "Reset the terminal operating system to factory ground zero. With the --full flag, completely purges all browser storage (localStorage, sessionStorage, stickers, sandboxes, themes) and re-hydrates the webpage.",
      examples: ["full-reset", "full-reset --full"]
    },
    execute: (args, ctx) => {
      const isFull = args.includes('--full') || args.includes('-f');
      
      // 1. Reset Dispatcher & Terminal OS state
      if (ctx.dispatcher && typeof ctx.dispatcher.reset === 'function') {
        ctx.dispatcher.reset();
      } else {
        ctx.vfs.reset();
        ctx.env = {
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
        ctx.aliases = {
          ll: 'ls -la',
          la: 'ls -a',
          cls: 'clear',
          gs: 'git status',
          gl: 'git log',
          gd: 'git diff'
        };
      }

      // 2. Clear terminal session store
      TerminalSessionStore.clear();

      // 3. Clear terminal output buffer
      ctx.ctx.clearOutput();

      if (isFull) {
        // 4. Purge ALL localStorage and sessionStorage across the entire domain
        if (typeof localStorage !== 'undefined') {
          localStorage.clear();
        }
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.clear();
        }

        // Trigger sticker reset / storage event if in browser
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('stickers-restored'));
          window.dispatchEvent(new CustomEvent('terminal-set-theme', { detail: { theme: 'cyberpunk' } }));
          setTimeout(() => {
            if (typeof window !== 'undefined' && window.location && typeof window.location.reload === 'function') {
              window.location.reload();
            }
          }, 600);
        }

        ctx.ctx.appendOutput(`
<div class="p-4 bg-black border-2 border-[#ff2a85] text-neutral-200 font-mono space-y-2 my-2 shadow-[0_0_25px_rgba(255,42,133,0.4)] animate-pulse">
  <div class="text-[#ff2a85] font-black text-sm flex items-center space-x-2">
    <span>⚠️</span>
    <span>// FACTORY PURGE: COMPLETE WEBPAGE STATE ZEROED</span>
  </div>
  <p class="text-xs text-neutral-300">
    All browser storage (<code class="text-[#ffe600]">localStorage</code> & <code class="text-[#00f0ff]">sessionStorage</code>), sticker offsets, sandbox presets, and terminal sessions have been eradicated.
  </p>
  <div class="text-[11px] text-[#00f0ff] font-bold">
    Re-hydrating initial layout and reloading environment in 600ms...
  </div>
</div>`);
        return { exitCode: 0 };
      }

      // Standard terminal reset
      ctx.ctx.appendOutput(`
<div class="p-3 bg-black border border-[#10b981] text-neutral-200 font-mono space-y-1.5 my-1">
  <div class="text-[#10b981] font-bold text-xs flex items-center space-x-2">
    <span>⚡</span>
    <span>[SYSTEM]: Terminal state reset to ground zero.</span>
  </div>
  <div class="text-neutral-400 text-[11px]">
    Virtual filesystem restored, environment variables refreshed, and session cache cleared. (Use <code class="text-[#ffe600]">full-reset --full</code> to purge entire site storage).
  </div>
</div>`);
      return { exitCode: 0 };
    }
  }
];
