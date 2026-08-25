import type { CommandDef } from '../types.ts';
import { escapeHtml } from '../ansi.ts';

export const coreCommands: CommandDef[] = [
  {
    name: 'help',
    description: 'Display list of available commands and usage guide',
    execute: (_, ctx) => {
      const html = `
<div class="p-3 bg-neutral-900 border border-neutral-700 text-neutral-200 font-mono space-y-2">
  <div class="text-[#ffe600] font-black">// YUSUF.OS UNIX SHELL - AVAILABLE COMMANDS:</div>
  <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-1 text-xs">
    <div><strong class="text-[#00f0ff]">ls [path]</strong> : List directory</div>
    <div><strong class="text-[#00f0ff]">cd &lt;path&gt;</strong> : Change directory</div>
    <div><strong class="text-[#00f0ff]">cat &lt;file&gt;</strong> : Read file contents</div>
    <div><strong class="text-[#00f0ff]">echo / printf</strong> : Formatted I/O</div>
    <div><strong class="text-[#00f0ff]">cp / mv / rm</strong> : File management</div>
    <div><strong class="text-[#00f0ff]">vim / nano</strong> : Text editors</div>
    <div><strong class="text-[#00f0ff]">less / more</strong> : Paged file viewer</div>
    <div><strong class="text-[#00f0ff]">diff &lt;f1&gt; &lt;f2&gt;</strong> : Compare files</div>
    <div><strong class="text-[#00f0ff]">grep &lt;pat&gt;</strong> : Search text/pipes</div>
    <div><strong class="text-[#00f0ff]">head / tail</strong> : First/last N lines</div>
    <div><strong class="text-[#00f0ff]">wc &lt;file&gt;</strong> : Count lines/words</div>
    <div><strong class="text-[#00f0ff]">sort / uniq</strong> : Line manipulation</div>
    <div><strong class="text-[#00f0ff]">cut / tr</strong> : Column/char transforms</div>
    <div><strong class="text-[#00f0ff]">sed / awk</strong> : Stream & record filters</div>
    <div><strong class="text-[#00f0ff]">tee [file]</strong> : Output bifurcator</div>
    <div><strong class="text-[#00f0ff]">test / [ ]</strong> : Condition evaluator</div>
    <div><strong class="text-[#00f0ff]">which / whereis</strong> : Command resolution</div>
    <div><strong class="text-[#00f0ff]">sleep / jobs</strong> : Process lifecycle</div>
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
    ⚡ Supports Unix Pipes (<code class="text-[#ffe600]">|</code>), Redirections (<code class="text-[#ffe600]">&gt;</code>, <code class="text-[#ffe600]">&gt;&gt;</code>, <code class="text-[#ffe600]">&lt;</code>), Chaining (<code class="text-[#ffe600]">&amp;&amp;</code>, <code class="text-[#ffe600]">||</code>, <code class="text-[#ffe600]">;</code>), and <code class="text-[#ffe600]">$VAR</code> expansion!
  </div>
</div>`;
      return {
        html,
        rawText: "Available commands: ls, cd, cat, echo, printf, cp, mv, rm, chmod, diff, nano, vim, less, grep, find, head, tail, wc, sort, uniq, cut, tr, sed, awk, tee, which, whereis, type, test, top, ps, uptime, ping, curl, pipes, figlet, git, theme, crt, sound",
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
      desc: "man is the system's manual pager. Format and display on-line manual pages for all YusufOS built-in utilities and tools.",
      examples: ["man ls", "man cat", "man cp", "man mv", "man diff", "man nano", "man vim", "man less", "man rabbithole", "man rtfm"]
    },
    execute: (args, ctx) => {
      const query = (args[0] || '').toLowerCase();
      // Look up in MAN_PAGES registry
      if (!query) {
        return {
          html: `
<div class="p-3 bg-neutral-900 border border-neutral-700 text-neutral-200 font-mono space-y-2">
  <div class="text-[#ffe600] font-bold">What manual page do you want?</div>
  <div class="text-xs text-neutral-400">Usage: <code class="text-white">man &lt;command&gt;</code> (e.g. man ls, man grep, man sed, man awk)</div>
</div>`,
          exitCode: 0
        };
      }
      return { error: `No manual entry for ${query}. Type help for command list.`, exitCode: 1 };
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
    description: 'List directory contents',
    man: {
      name: "ls - list directory contents",
      synopsis: "ls [-l] [-a] [-h] [-t] [-r] [-1] [path]",
      desc: "List information about the FILEs (the current directory by default). Directories are highlighted in cyan, executable scripts in yellow.",
      examples: ["ls", "ls -la", "ls sandboxes", "ls /home/fusuy/projects"]
    },
    execute: (args, ctx) => {
      const pathArg = args.find(a => !a.startsWith('-'));
      const isLong = args.some(a => a.startsWith('-') && a.includes('l'));
      const showHidden = args.some(a => a.startsWith('-') && a.includes('a'));
      const res = ctx.vfs.list(pathArg, showHidden);
      if (!res.success) return { error: res.error, exitCode: 1 };

      const items = res.items || [];
      const rawLines = items.map(i => i.name).join('  ');

      if (isLong) {
        const rows = items.map(i => {
          const color = i.type === 'dir' ? '#00f0ff' : i.name.endsWith('.sh') || i.name.endsWith('.run') ? '#ffe600' : '#ffffff';
          return `<div><span class="text-neutral-500">${i.permissions || (i.type === 'dir' ? 'drwxr-xr-x' : '-rw-r--r--')}</span> <span class="text-neutral-400">fusuy fusuy</span> <span class="text-neutral-500">${String(i.size || 0).padStart(5, ' ')}B</span> <span class="text-neutral-500">${i.updatedAt || 'Aug 24 08:00'}</span> <span style="color: ${color}; font-weight: bold;">${escapeHtml(i.name)}</span></div>`;
        }).join('');
        return { html: `<div class="font-mono text-xs space-y-0.5">${rows}</div>`, rawText: rawLines, exitCode: 0 };
      }

      const pillHtml = items.map(i => {
        const color = i.type === 'dir' ? '#00f0ff' : i.name.endsWith('.sh') || i.name.endsWith('.run') ? '#ffe600' : '#ffffff';
        const icon = i.type === 'dir' ? '📁' : i.name.endsWith('.run') ? '🧪' : '📄';
        return `<span style="color: ${color};" class="font-bold">${icon} ${escapeHtml(i.name)}</span>`;
      }).join('  ');
      return { html: `<div class="font-mono text-xs flex flex-wrap gap-x-4 gap-y-1">${pillHtml}</div>`, rawText: rawLines, exitCode: 0 };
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
      return { html: `<div class="text-[#00f0ff] font-mono text-xs">${ctx.vfs.cwd}</div>`, rawText: ctx.vfs.cwd, exitCode: 0 };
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
    execute: (args) => {
      if (args.length === 0) return { error: "printf: usage: printf format [arguments]", exitCode: 1 };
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
    execute: (_, ctx) => {
      ctx.ctx.clearOutput();
      return { exitCode: 0 };
    }
  },
  {
    name: 'exit',
    description: 'Close terminal session',
    execute: () => {
      if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('close-terminal'));
      return { exitCode: 0 };
    }
  },
  {
    name: 'zsh',
    aliases: ['exec', 'source', '.', 'reset', 'refresh'],
    description: 'Reload terminal shell environment',
    execute: (_, ctx) => {
      ctx.vfs.ensureRabbithole2Script();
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
