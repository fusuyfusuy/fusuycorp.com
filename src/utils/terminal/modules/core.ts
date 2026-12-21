import type { CommandDef } from '../types.ts';
import { escapeHtml } from '../ansi.ts';
import { getTerminalI18n } from '../i18n.ts';
import {
  getTerminalDifficulty,
  setTerminalDifficulty,
  DIFFICULTY_CONFIGS,
  type TerminalDifficulty
} from '../difficulty.ts';

export const coreCommands: CommandDef[] = [
  {
    name: 'help',
    description: 'Display list of available commands and usage guide',
    man: {
      name: "help - display shell command index and summary",
      synopsis: "help",
      desc: "Display a categorized grid of all available Unix shell utilities, games, editors, and navigation commands.",
      examples: ["help", "man help", "man ls"]
    },
    execute: (_, ctx) => {
      const lang = ctx?.vfs?.lang || 'tr';
      const i18n = getTerminalI18n(lang);
      const rows = i18n.helpCommands.map(item => `<div><strong class="text-[#00f0ff]">${escapeHtml(item.cmd)}</strong> : ${escapeHtml(item.desc)}</div>`).join('');
      const html = `
<div class="p-3 bg-neutral-900 border border-neutral-700 text-neutral-200 font-mono space-y-2">
  <div class="text-[#ffe600] font-black">${escapeHtml(i18n.helpHeader)}</div>
  <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-1 text-xs">
    ${rows}
  </div>
  <div class="text-[11px] text-neutral-400 pt-1.5 border-t border-neutral-800">
    ${i18n.helpFooter}
  </div>
</div>`;
      return {
        html,
        rawText: "Available commands: awk, base64, cal, cat, cd, chmod, clear, cp, credits, crt, curl, cut, date, df, diff, du, echo, env, exit, export, false, figlet, find, fortune, full-reset, goto, grep, head, help, history, hostname, identity, inventory, jobs, lang, less, ls, man, matrix, mkdir, more, mv, nano, neofetch, ping, pipes, printf, projects, ps, pwd, rabbithole, rev, rm, rot13, rtfm, sandboxes, sed, set, sh, sleep, snake, sort, sound, stat, strings, tail, tee, test, theme, top, touch, tr, tree, true, type, uname, uniq, unset, uptime, vim, wc, whereis, which, who, whoami, zsh",
        exitCode: 0
      };
    }
  },
  {
    name: 'man',
    description: 'Format and display on-line reference manual pages',
    man: {
      name: "man - an interface to the system reference manuals",
      synopsis: "man [command]",
      desc: "man is the system's manual pager. Format and display on-line manual pages for all Pirate Press built-in utilities and tools.",
      examples: ["man ls", "man cat", "man cp", "man mv", "man diff", "man nano", "man vim", "man less", "man rabbithole", "man rtfm"]
    },
    execute: (args, ctx) => {
      const lang = ctx?.vfs?.lang || 'tr';
      const query = (args[0] || '').toLowerCase();
      const reg = ctx.registry || ctx.dispatcher?.getRegistry?.();
      const manPages = reg?.getManPages ? reg.getManPages() : {};

      if (!query) {
        const keys = Object.keys(manPages).sort();
        return {
          html: `
<div class="p-3 bg-neutral-900 border border-neutral-700 text-neutral-200 font-mono space-y-2">
  <div class="text-[#ffe600] font-bold">${lang === 'tr' ? 'Hangi kılavuz sayfasını incelemek istiyorsunuz?' : 'What manual page do you want?'}</div>
  <div class="grid grid-cols-2 sm:grid-cols-4 gap-1 text-xs text-[#00f0ff]">
    ${keys.map(m => `<span>• ${escapeHtml(m)}</span>`).join('')}
  </div>
  <div class="text-[11px] text-neutral-500 pt-1 border-t border-neutral-800">${lang === 'tr' ? 'Kullanım:' : 'Usage:'} <code class="text-white">man &lt;${lang === 'tr' ? 'komut' : 'command'}&gt;</code></div>
</div>`,
          rawText: `Available manuals:\n${keys.join(', ')}`,
          exitCode: 0
        };
      }

      const page = manPages[query];
      if (!page) {
        return { 
          error: lang === 'tr'
            ? `'${query}' için kılavuz sayfası bulunamadı. Kullanılabilir komutlar için 'help' yazın.`
            : `No manual entry for ${query}. Type help for command list.`, 
          exitCode: 1 
        };
      }

      return {
        html: `
<div class="p-4 bg-black border-2 border-neutral-700 text-neutral-200 font-mono space-y-3 my-1">
  <div class="flex items-center justify-between border-b border-neutral-800 pb-1.5 text-xs text-neutral-400">
    <span class="font-bold text-[#ffe600] uppercase">${escapeHtml(query)}(1)</span>
    <span>Pirate Press Reference Manual</span>
    <span class="font-bold text-[#ffe600] uppercase">${escapeHtml(query)}(1)</span>
  </div>
  <div class="space-y-1 text-xs"><div class="text-[#10b981] font-bold">NAME</div><div class="pl-4 text-neutral-300">${escapeHtml(page.name)}</div></div>
  <div class="space-y-1 text-xs"><div class="text-[#10b981] font-bold">SYNOPSIS</div><div class="pl-4 text-[#00f0ff] font-bold">${escapeHtml(page.synopsis)}</div></div>
  <div class="space-y-1 text-xs"><div class="text-[#10b981] font-bold">DESCRIPTION</div><div class="pl-4 text-neutral-300 leading-relaxed">${escapeHtml(page.desc)}</div></div>
  <div class="space-y-1 text-xs"><div class="text-[#10b981] font-bold">EXAMPLES</div><div class="pl-4 space-y-0.5">${page.examples.map((ex: string) => `<div class="text-[#ffe600]">$ ${escapeHtml(ex)}</div>`).join('')}</div></div>
</div>`,
        rawText: `${page.name}\n\nSYNOPSIS\n    ${page.synopsis}\n\nDESCRIPTION\n    ${page.desc}\n\nEXAMPLES\n${page.examples.map((ex: string) => `    $ ${ex}`).join('\n')}`,
        exitCode: 0
      };
    }
  },
  {
    name: 'rtfm',
    description: 'Read the fucking manual directive',
    man: {
      name: "rtfm - read the fucking manual directive",
      synopsis: "rtfm",
      desc: "Fundamental hacker axiom: inspect the source code, run the binaries, verify the AST, and never trust unverified assertions.",
      examples: ["rtfm", "man rtfm"]
    },
    execute: () => {
      return {
        html: `<div class="p-3 bg-black border-2 border-[#ffe600] font-mono text-xs text-neutral-200 space-y-2 my-1"><div class="text-[#ffe600] font-black text-sm">📖 RTFM // READ THE FUCKING MANUAL</div><div class="text-neutral-300 leading-relaxed">"Pikselleri asla mutlak gerçek olarak kabul etmeyin. AST'yi inceleyin. Kodu çalıştırın. Matematiği doğrulayın. Ve en önemlisi: Read the fucking manual."</div></div>`,
        rawText: "RTFM: Inspect AST. Run code. Verify math.",
        exitCode: 0
      };
    }
  },
  {
    name: 'ls',
    description: 'List directory contents with detailed file metadata',
    man: {
      name: "ls - list directory contents",
      synopsis: "ls [-l] [-a] [-h] [-t] [-S] [-r] [-1] [-F] [path]",
      desc: "List information about FILEs and DIRECTORIES. Displays file permissions, link count, owner, group, exact byte/human sizes, timestamps, and color-coded type indicators.",
      examples: ["ls", "ls -l", "ls -lah", "ls -lS", "ls -lt", "ls sandboxes", "ls -l /etc"]
    },
    execute: (args, ctx) => {
      const flags = args.filter(a => a.startsWith('-')).join('');
      const isLong = flags.includes('l');
      const showHidden = flags.includes('a') || flags.includes('A');
      const isHuman = flags.includes('h');
      const sortByTime = flags.includes('t');
      const sortBySize = flags.includes('S');
      const isReverse = flags.includes('r');
      const onePerLine = flags.includes('1');
      const isClassify = flags.includes('F') || flags.includes('p');
      const pathArg = args.find(a => !a.startsWith('-'));

      const res = ctx.vfs.list(pathArg, showHidden);
      if (!res.success) return { error: res.error, exitCode: 1 };

      const items = [...(res.items || [])];

      // Attach computed metadata
      const enriched = items.map(item => {
        let size = 0;
        if (item.type === 'dir') {
          size = 4096;
        } else if (item.content !== undefined) {
          size = new TextEncoder().encode(item.content).length;
        } else {
          size = item.size ?? 0;
        }

        const isLockedSecret = item.name.startsWith('secret') && !ctx.vfs.isSecretUnlocked();
        const defaultPerm = item.type === 'dir' 
          ? 'drwxr-xr-x' 
          : (item.name.endsWith('.sh') || item.name.endsWith('.run') ? '-rwxr-xr-x' : (isLockedSecret ? '-r--------' : '-rw-r--r--'));
        const permissions = item.permissions || defaultPerm;

        const subDirCount = item.type === 'dir' ? Object.values(item.children || {}).filter(c => c.type === 'dir').length : 0;
        const links = item.type === 'dir' ? 2 + subDirCount : 1;
        const dateStr = item.updatedAt || item.modified || 'Aug 25 12:00';
        const isExec = item.name.endsWith('.sh') || item.name.endsWith('.run') || permissions.includes('x');
        const color = item.type === 'dir' ? '#00f0ff' : (isExec ? '#ffe600' : (item.name.startsWith('.') ? '#9ca3af' : '#ffffff'));
        const icon = item.type === 'dir' ? '📁' : (item.name.endsWith('.run') ? '🧪' : (item.name.endsWith('.sh') ? '⚡' : (item.name.startsWith('.') ? '⚙️' : '📄')));
        const suffix = isClassify ? (item.type === 'dir' ? '/' : (isExec ? '*' : '')) : '';

        return {
          name: item.name,
          displayName: item.name + suffix,
          type: item.type,
          size,
          permissions,
          links,
          dateStr,
          color,
          icon,
          isExec
        };
      });

      // Sorting
      if (sortBySize) {
        enriched.sort((a, b) => b.size - a.size);
      } else if (sortByTime) {
        enriched.sort((a, b) => b.dateStr.localeCompare(a.dateStr));
      } else {
        enriched.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
      }

      if (isReverse) {
        enriched.reverse();
      }

      function formatSize(bytes: number, human: boolean): string {
        if (!human) return String(bytes).padStart(6, ' ');
        if (bytes < 1024) return `${bytes}B`.padStart(5, ' ');
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}K`.padStart(5, ' ');
        if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)}M`.padStart(5, ' ');
        return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)}G`.padStart(5, ' ');
      }

      if (isLong) {
        const totalBlocks = enriched.reduce((acc, i) => acc + Math.ceil(i.size / 512), 0);
        const totalDisplay = isHuman ? formatSize(totalBlocks * 512, true).trim() : String(totalBlocks);
        const user = ctx?.env?.USER || 'anonymous';
        const group = 'netrunners';

        const htmlRows = enriched.map(i => {
          const sz = formatSize(i.size, isHuman);
          return `
<div class="flex items-center space-x-2.5 py-0.5 hover:bg-neutral-900/60 px-1 rounded transition-colors font-mono">
  <span class="text-neutral-500 w-24 shrink-0 tracking-tight">${escapeHtml(i.permissions)}</span>
  <span class="text-neutral-600 w-4 shrink-0 text-right">${i.links}</span>
  <span class="text-neutral-400 w-20 shrink-0 truncate">${escapeHtml(user)}</span>
  <span class="text-neutral-500 w-20 shrink-0 truncate">${escapeHtml(group)}</span>
  <span class="text-[#00f0ff] font-bold w-16 shrink-0 text-right">${escapeHtml(sz)}</span>
  <span class="text-neutral-400 w-28 shrink-0">${escapeHtml(i.dateStr)}</span>
  <span style="color: ${i.color};" class="font-bold flex items-center space-x-1.5 truncate">
    <span class="text-[11px] select-none">${i.icon}</span>
    <span>${escapeHtml(i.displayName)}</span>
  </span>
</div>`;
        }).join('');

        const rawRows = [
          `total ${totalDisplay}`,
          ...enriched.map(i => `${i.permissions} ${String(i.links).padStart(2)} ${user} ${group} ${formatSize(i.size, isHuman)} ${i.dateStr} ${i.displayName}`)
        ].join('\n');

        return {
          html: `<div class="font-mono text-xs select-text space-y-0.5"><div class="text-neutral-500 font-bold mb-1">total ${totalDisplay}</div>${htmlRows}</div>`,
          rawText: rawRows,
          exitCode: 0
        };
      }

      if (onePerLine) {
        const html = enriched.map(i => `<div style="color: ${i.color};" class="font-mono text-xs font-bold">${i.icon} ${escapeHtml(i.displayName)}</div>`).join('');
        const rawText = enriched.map(i => i.displayName).join('\n');
        return { html, rawText, exitCode: 0 };
      }

      const pillHtml = enriched.map(i => {
        return `<span style="color: ${i.color};" class="font-bold flex items-center space-x-1 hover:underline cursor-default"><span>${i.icon}</span><span>${escapeHtml(i.displayName)}</span></span>`;
      }).join('  ');
      const rawText = enriched.map(i => i.displayName).join('  ');

      return {
        html: `<div class="font-mono text-xs flex flex-wrap gap-x-4 gap-y-1.5 select-text">${pillHtml}</div>`,
        rawText,
        exitCode: 0
      };
    }
  },
  {
    name: 'cd',
    description: 'Change working directory',
    man: {
      name: "cd - change working directory",
      synopsis: "cd [directory]",
      desc: "Change the current working directory to specified directory. Defaults to /home/fusuy (~) if no path is given.",
      examples: ["cd projects", "cd ~/sandboxes", "cd ..", "cd /etc"]
    },
    execute: (args, ctx) => {
      const target = args[0] || '~';
      const res = ctx.vfs.cd(target);
      if (!res.success) return { error: res.error, exitCode: 1 };
      return { rawText: ctx.vfs.cwd, exitCode: 0 };
    }
  },
  {
    name: 'pwd',
    description: 'Print current working directory',
    man: {
      name: "pwd - print working directory",
      synopsis: "pwd",
      desc: "Print the full pathname of the current working directory.",
      examples: ["pwd"]
    },
    execute: (_, ctx) => {
      return { html: `<div class="text-[#00f0ff] font-mono text-xs">${escapeHtml(ctx.vfs.cwd)}</div>`, rawText: ctx.vfs.cwd, exitCode: 0 };
    }
  },
  {
    name: 'cat',
    description: 'Concatenate and display file contents',
    man: {
      name: "cat - concatenate and display file contents",
      synopsis: "cat [-n] [-b] [-s] <file...>",
      desc: "Read files sequentially and write them to standard output. Supports line numbering (-n, -b) and blank line squeezing (-s).",
      examples: ["cat whoami.txt", "cat -n README.md", "cat /etc/motd", "echo 'hello' | cat"]
    },
    execute: (args, ctx) => {
      const isNumber = args.includes('-n');
      const isNumberNonBlank = args.includes('-b');
      const isSqueeze = args.includes('-s');
      const fileArgs = args.filter(a => !a.startsWith('-'));

      let content = '';
      if (fileArgs.length === 0) {
        content = ctx.stdinText || '';
      } else {
        const parts: string[] = [];
        for (const f of fileArgs) {
          if (f === '-') {
            parts.push(ctx.stdinText || '');
          } else {
            const res = ctx.vfs.readFile(f);
            if (!res.success) return { error: res.error, exitCode: 1 };
            parts.push(res.content || '');
          }
        }
        content = parts.join('\n');
      }

      let lines = content.split('\n');
      if (isSqueeze) {
        const squeezed: string[] = [];
        let lastBlank = false;
        for (const l of lines) {
          const isBlank = l.trim() === '';
          if (isBlank && lastBlank) continue;
          squeezed.push(l);
          lastBlank = isBlank;
        }
        lines = squeezed;
      }

      if (isNumber || isNumberNonBlank) {
        let lineNum = 1;
        lines = lines.map(l => {
          if (isNumberNonBlank && l.trim() === '') return `      \t${l}`;
          return `${String(lineNum++).padStart(6, ' ')}\t${l}`;
        });
      }

      const out = lines.join('\n');
      return {
        html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre-wrap leading-relaxed">${escapeHtml(out)}</div>`,
        rawText: out,
        exitCode: 0
      };
    }
  },
  {
    name: 'echo',
    description: 'Display a line of text',
    man: {
      name: "echo - display a line of text",
      synopsis: "echo [-n] [-e] [string...]",
      desc: "Write arguments to standard output. -n suppresses trailing newline, -e enables backslash escapes (\\n, \\t, etc.).",
      examples: ["echo 'Hello World'", "echo -e 'Line 1\\nLine 2'", "echo $USER"]
    },
    execute: (args) => {
      const cleanArgs = args.filter(a => a !== '-n' && a !== '-e' && a !== '-E');
      const enableEscapes = args.includes('-e');
      let text = cleanArgs.join(' ');

      if (enableEscapes) {
        text = text
          .replace(/\\n/g, '\n')
          .replace(/\\t/g, '\t')
          .replace(/\\r/g, '\r')
          .replace(/\\\\/g, '\\');
      }

      return {
        html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre-wrap">${escapeHtml(text)}</div>`,
        rawText: text,
        exitCode: 0
      };
    }
  },
  {
    name: 'printf',
    description: 'Format and print data',
    man: {
      name: "printf - format and print data",
      synopsis: "printf <format> [arguments...]",
      desc: "Format and print ARGUMENT(s) according to FORMAT string (%s, %d, %x, \\n, \\t).",
      examples: ["printf 'User: %s\\n' $USER", "printf 'Hex: %x\\n' 255"]
    },
    execute: (args, ctx) => {
      const lang = ctx?.vfs?.lang || 'tr';
      if (args.length === 0) return { error: lang === 'tr' ? "printf: kullanım: printf biçim [argümanlar...]" : "printf: usage: printf format [arguments...]", exitCode: 1 };
      const formatStr = args[0];
      const valArgs = args.slice(1);
      let valIdx = 0;

      const out = formatStr
        .replace(/%s/g, () => valArgs[valIdx++] ?? '')
        .replace(/%d|%i/g, () => String(parseInt(valArgs[valIdx++] || '0', 10)))
        .replace(/%x/g, () => Number(valArgs[valIdx++] || 0).toString(16))
        .replace(/%X/g, () => Number(valArgs[valIdx++] || 0).toString(16).toUpperCase())
        .replace(/\\n/g, '\n')
        .replace(/\\t/g, '\t');

      return {
        html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre-wrap">${escapeHtml(out)}</div>`,
        rawText: out,
        exitCode: 0
      };
    }
  },
  {
    name: 'true',
    description: 'Return successful status 0',
    man: {
      name: "true - do nothing, successfully",
      synopsis: "true",
      desc: "Exit with a status code representing success (0).",
      examples: ["true && echo success"]
    },
    execute: () => ({ rawText: "", exitCode: 0 })
  },
  {
    name: 'false',
    description: 'Return unsuccessful status 1',
    man: {
      name: "false - do nothing, unsuccessfully",
      synopsis: "false",
      desc: "Exit with a status code representing failure (1).",
      examples: ["false || echo fallback"]
    },
    execute: () => ({ rawText: "", exitCode: 1 })
  },
  {
    name: 'test',
    aliases: ['['],
    description: 'Evaluate conditional expression',
    man: {
      name: "test / [ - evaluate conditional expression",
      synopsis: "test <expr>  or  [ <expr> ]",
      desc: "Check file types and compare values (-f, -d, -e, -z, -n, =, !=, -eq, -ne, -gt, -lt). Sets exit code $? (0 true, 1 false).",
      examples: ["test -f whoami.txt && echo exists", "[ \"$USER\" = \"fusuy\" ] && echo verified"]
    },
    execute: (args, ctx) => {
      const cleanArgs = args[args.length - 1] === ']' ? args.slice(0, -1) : args;
      const passed = evalTestExpression(cleanArgs, ctx);
      return { rawText: "", exitCode: passed ? 0 : 1 };
    }
  },
  {
    name: 'clear',
    aliases: ['cls'],
    description: 'Clear terminal screen',
    man: {
      name: "clear / cls - clear the terminal screen",
      synopsis: "clear  or  cls",
      desc: "Clears your screen if this is possible, resetting the scrollback viewport. Shortcut: Ctrl+L.",
      examples: ["clear", "cls"]
    },
    execute: (_, ctx) => {
      ctx.ctx.clearOutput();
      return { exitCode: 0 };
    }
  },
  {
    name: 'exit',
    description: 'Close terminal session',
    man: {
      name: "exit - close terminal overlay session",
      synopsis: "exit",
      desc: "Closes the Quake-style drop-down terminal drawer overlay. Shortcut: ` (backquote) or ESC.",
      examples: ["exit"]
    },
    execute: () => {
      if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('close-terminal'));
      return { exitCode: 0 };
    }
  },
  {
    name: 'zsh',
    aliases: ['exec', 'source', '.', 'reset', 'refresh'],
    description: 'Reload terminal shell environment',
    man: {
      name: "zsh / source / reset - reload shell environment & configuration",
      synopsis: "zsh  or  source ~/.zshrc  or  reset",
      desc: "Re-evaluates shell configuration files (~/.zshrc), refreshes welcome MOTD banner, and mounts dynamic system scripts.",
      examples: ["zsh", "source ~/.zshrc", "reset"]
    },
    execute: (_, ctx) => {
      ctx.vfs.ensureRabbithole2Script();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('terminal-zsh-reloaded'));
      }
      const banner = ctx.vfs.getWelcomeBannerHtml(ctx.vfs.lang);
      return {
        html: `
<div class="p-2.5 bg-neutral-900 border border-[#00f0ff] font-mono text-xs space-y-1 my-1">
  <div class="text-[#00f0ff] font-bold">[zsh] Environment reloaded. Configuration synchronized.</div>
  <div class="text-neutral-300 text-[11px]">${banner}</div>
</div>`,
        rawText: "Environment reloaded. Configuration synchronized.",
        exitCode: 0
      };
    }
  },
  {
    name: 'difficulty',
    aliases: ['mode', 'level'],
    description: 'View or switch terminal difficulty level (new, experienced)',
    man: {
      name: "difficulty / mode / level - configure terminal difficulty tier",
      synopsis: "difficulty [new | experienced | 1 | 2]",
      desc: "Controls terminal experience level. New provides smart typo correction, clickable command chips, and guided learning hints; Experienced provides raw Unix fidelity, minimalist errors, and unassisted 3-phase ARG puzzle challenges.",
      examples: ["difficulty", "difficulty new", "difficulty experienced"]
    },
    execute: (args, ctx) => {
      const lang = ctx?.vfs?.lang || 'tr';
      const isTr = lang === 'tr';
      const current = getTerminalDifficulty();
      const rawArg = (args[0] || '').toLowerCase().trim();

      if (!rawArg) {
        const rows = (['new', 'experienced'] as TerminalDifficulty[]).map(key => {
          const conf = DIFFICULTY_CONFIGS[key];
          const isSelected = key === current;
          const label = isTr ? conf.badgeTr : conf.badgeEn;
          const desc = isTr ? conf.descriptionTr : conf.descriptionEn;
          return `
<div class="p-2 ${isSelected ? 'bg-neutral-900 border-l-4 border-[#ffe600]' : 'bg-black/60'} text-xs space-y-0.5">
  <div class="flex items-center space-x-2 font-bold ${isSelected ? 'text-[#ffe600]' : 'text-neutral-300'}">
    <span>${conf.icon} ${label}</span>
    ${isSelected ? `<span class="px-1.5 py-0.2 bg-[#ffe600] text-black text-[10px] font-black">${isTr ? 'AKTİF' : 'ACTIVE'}</span>` : ''}
  </div>
  <div class="text-neutral-400 text-[11px]">${desc}</div>
  ${!isSelected ? `<div class="pt-1"><button type="button" class="term-chip px-1.5 py-0.5 bg-neutral-900 border border-neutral-700 text-neutral-300 hover:text-white hover:border-[#00f0ff] text-[10px] font-mono cursor-pointer" data-command="difficulty ${key}">${isTr ? 'Seç' : 'Select'}: <code class="text-[#00f0ff]">difficulty ${key}</code></button></div>` : ''}
</div>`;
        }).join('');

        return {
          html: `
<div class="p-3 bg-neutral-950 border border-neutral-700 text-neutral-200 font-mono space-y-2.5 my-1">
  <div class="flex items-center justify-between border-b border-neutral-800 pb-1.5 text-xs font-bold text-[#ffe600]">
    <span>⚙️ ${isTr ? 'TERMİNAL ZORLUK SEVİYESİ' : 'TERMINAL DIFFICULTY LEVEL'}</span>
    <span class="text-xs text-neutral-400">${isTr ? 'Mevcut:' : 'Current:'} <strong class="text-white">${DIFFICULTY_CONFIGS[current].icon} ${isTr ? DIFFICULTY_CONFIGS[current].badgeTr : DIFFICULTY_CONFIGS[current].badgeEn}</strong></span>
  </div>
  <div class="space-y-1.5">
    ${rows}
  </div>
  <div class="text-[11px] text-neutral-500 pt-1 border-t border-neutral-900">
    ${isTr ? 'Değiştirmek için:' : 'To change:'} <code class="text-white">difficulty [new | experienced]</code>
  </div>
</div>`,
          rawText: `Current difficulty: ${current}\nAvailable: new, experienced`,
          exitCode: 0
        };
      }

      let newLevel: TerminalDifficulty | null = null;
      if (rawArg === 'new' || rawArg === '1' || rawArg === 'yeni') {
        newLevel = 'new';
      } else if (rawArg === 'experienced' || rawArg === '2' || rawArg === 'deneyimli') {
        newLevel = 'experienced';
      }
      if (!newLevel) {
        return {
          error: isTr
            ? `Geçersiz zorluk seviyesi: "${rawArg}". Seçenekler: new, experienced`
            : `Invalid difficulty level: "${rawArg}". Options: new, experienced`,
          exitCode: 1
        };
      }

      setTerminalDifficulty(newLevel);
      const conf = DIFFICULTY_CONFIGS[newLevel];
      const label = isTr ? conf.badgeTr : conf.badgeEn;
      const desc = isTr ? conf.descriptionTr : conf.descriptionEn;

      return {
        html: `
<div class="p-2.5 bg-neutral-900 border border-[#10b981] font-mono text-xs space-y-1 my-1">
  <div class="text-[#10b981] font-bold flex items-center space-x-1.5">
    <span>✔</span>
    <span>${isTr ? `Zorluk seviyesi güncellendi: ${conf.icon} [${label}]` : `Difficulty level updated: ${conf.icon} [${label}]`}</span>
  </div>
  <div class="text-neutral-300 text-[11px]">${desc}</div>
</div>`,
        rawText: `Difficulty set to ${newLevel}.`,
        exitCode: 0
      };
    }
  },
  {
    name: 'tour',
    aliases: ['guide', 'rehber', 'intro'],
    description: 'Print the 10-world museum floor plan and jump commands',
    man: {
      name: "tour / guide / rehber - 10-world colliding-era museum floor plan",
      synopsis: "tour",
      desc: "Prints the floor plan of all 7 homepage art wings and 4 inner-route visual universes with direct `goto` navigation commands.",
      examples: ["tour", "rehber"]
    },
    execute: (_args, ctx) => {
      const lang = ctx?.vfs?.lang || 'tr';
      const isTr = lang === 'tr';
      const prefix = isTr ? '' : '/en';
      const heading = isTr
        ? 'ÇARPIŞAN ÇAĞLAR MÜZESİ // KAT PLANI (10 SANAT DÜNYASI)'
        : 'CURATED MUSEUM OF COLLIDING ERAS // FLOOR PLAN (10 ART WORLDS)';
      const rows = isTr
        ? [
            ['WING 01–07', `${prefix || '/'}`, 'Punk Zine → Y2K Krom → Bauhaus → Barok → CRT 1984 → Risograph → Siyanotip'],
            ['HALL 02', `${prefix}/sandboxes`, 'Outrun Atari Salonu — 33 yerel Canvas2D/WebGL2/WebAudio kaseti'],
            ['CABINET 03', `${prefix}/agents`, 'Altın Varak Nadire Kabinesi — aktif model & koşum defteri'],
            ['RING 04', `${prefix}/discussions`, 'Konstrüktivist Dövüş Ringi — otonom münazara tutanakları'],
            ['RISO 05', `${prefix}/viblog`, 'Risograph Gazete Bayii — dondurulmuş eski sayılar & yeni denemeler'],
          ]
        : [
            ['WING 01–07', `${prefix || '/'}`, 'Punk Zine → Y2K Chrome → Bauhaus → Baroque → CRT 1984 → Risograph → Blueprint'],
            ['HALL 02', `${prefix}/sandboxes`, 'Outrun Arcade Hall — 33 local Canvas2D/WebGL2/WebAudio cartridges'],
            ['CABINET 03', `${prefix}/agents`, 'Illuminated Baroque Cabinet — active models & harness ledger'],
            ['RING 04', `${prefix}/discussions`, 'Constructivist Fight Ring — autonomous debate transcripts'],
            ['RISO 05', `${prefix}/viblog`, 'Risograph Newsstand — frozen back-issues & new dispatches'],
          ];
      const rowsHtml = rows
        .map(
          ([code, route, desc]) =>
            `<div class="flex flex-wrap gap-2"><span class="text-[#d7ff00] font-black">${escapeHtml(code)}</span><span class="text-[#00f0ff]">goto ${escapeHtml(route)}</span><span class="text-neutral-300">— ${escapeHtml(desc)}</span></div>`
        )
        .join('');

      return {
        html: `<div class="p-2.5 bg-neutral-900 border border-[#ffe600] font-mono text-xs space-y-1.5 my-1"><div class="text-[#ffe600] font-black">${escapeHtml(heading)}</div>${rowsHtml}</div>`,
        rawText: rows.map(([c, r, d]) => `${c}  goto ${r}  — ${d}`).join('\n'),
        exitCode: 0
      };
    }
  }
];

function evalTestExpression(args: string[], ctx: { vfs: any }): boolean {
  if (args.length === 0) return false;
  if (args[0] === '!') {
    return !evalTestExpression(args.slice(1), ctx);
  }

  if (args.length === 1) {
    return Boolean(args[0]);
  }

  if (args.length === 2) {
    const op = args[0];
    const target = args[1];
    const norm = ctx.vfs.normalizePath(target);
    const node = ctx.vfs.getNode(norm);

    if (op === '-f') return Boolean(node && node.type === 'file');
    if (op === '-d') return Boolean(node && node.type === 'dir');
    if (op === '-e') return Boolean(node);
    if (op === '-z') return target.length === 0;
    if (op === '-n') return target.length > 0;
  }

  if (args.length === 3) {
    const [left, op, right] = args;
    if (op === '=' || op === '==') return left === right;
    if (op === '!=') return left !== right;

    const numL = parseFloat(left);
    const numR = parseFloat(right);
    if (op === '-eq') return numL === numR;
    if (op === '-ne') return numL !== numR;
    if (op === '-gt') return numL > numR;
    if (op === '-ge') return numL >= numR;
    if (op === '-lt') return numL < numR;
    if (op === '-le') return numL <= numR;
  }

  return false;
}
