import type { CommandDef } from '../types.ts';
import { escapeHtml } from '../ansi.ts';
import { renderFiglet } from '../figlet.ts';
import { runRabbithole2 } from '../rabbithole.ts';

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

export const appCommands: CommandDef[] = [
  {
    name: 'vim',
    aliases: ['vi'],
    description: 'Modal screen-based text editor',
    man: {
      name: "vim / vi - modal screen-based text editor",
      synopsis: "vim <file>",
      desc: "Modal text editor featuring Normal, Insert, and Command modes. Press 'i' to insert text, 'Esc' to return to normal mode, and ':wq' to write and quit.",
      examples: ["vim whoami.txt", "vi notes.txt"]
    },
    execute: (args, ctx) => {
      const target = args[0];
      if (!target) return { error: "vim: missing file operand", exitCode: 1 };
      const readRes = ctx.vfs.readFile(target);
      const content = readRes.success ? (readRes.content || '') : '';

      if (ctx.ctx.vim) {
        ctx.ctx.vim.open(target, content);
        return { exitCode: 0 };
      }
      return { error: "vim: modal engine unavailable", exitCode: 1 };
    }
  },
  {
    name: 'nano',
    aliases: ['edit'],
    description: 'In-terminal visual buffer editor',
    man: {
      name: "nano - in-terminal text editor",
      synopsis: "nano <file>",
      desc: "GNU nano-inspired in-terminal interactive text editor allowing file inspection, editing, and saving directly to virtual storage.",
      examples: ["nano whoami.txt", "nano ~/.zshrc"]
    },
    execute: (args, ctx) => {
      const targetFile = args[0] || '';
      if (!targetFile) return { error: "nano: missing filename", exitCode: 1 };
      const readRes = ctx.vfs.readFile(targetFile);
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
</div>`,
        exitCode: 0
      };
    }
  },
  {
    name: 'less',
    aliases: ['more'],
    description: 'Paginated text viewer',
    man: {
      name: "less / more - opposite of more; paginated text viewer",
      synopsis: "less <file>",
      desc: "Interactive pager allowing forward and backward scrolling through long text files. Press Space for next page, B for previous page, and Q to quit.",
      examples: ["less manifesto.md", "cat /etc/motd | less"]
    },
    execute: (args, ctx) => {
      const target = args[0];
      let content = ctx.stdinText || '';
      if (target) {
        const res = ctx.vfs.readFile(target);
        if (!res.success) return { error: `less: ${res.error}`, exitCode: 1 };
        content = res.content || '';
      }
      if (!content) return { error: "less: no content to display", exitCode: 1 };

      if (ctx.ctx.less) {
        ctx.ctx.less.open(target || 'stdin', content);
        return { exitCode: 0 };
      }
      return { html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre-wrap">${escapeHtml(content)}</div>`, exitCode: 0 };
    }
  },
  {
    name: 'pipes',
    aliases: ['pipes.sh'],
    description: 'Animated ASCII pipes screensaver',
    man: {
      name: "pipes - animated ASCII pipes screensaver",
      synopsis: "pipes",
      desc: "Runs an animated multi-colored ASCII pipe maze screensaver inspired by pipes.sh.",
      examples: ["pipes", "pipes.sh"]
    },
    execute: (_, ctx) => {
      if (ctx.ctx.pipes) {
        ctx.ctx.pipes.start();
        return { exitCode: 0 };
      }
      return { error: "pipes: graphics engine unavailable", exitCode: 1 };
    }
  },
  {
    name: 'snake',
    description: 'Playable ASCII arcade snake game',
    man: {
      name: "snake - retro ASCII arcade game",
      synopsis: "snake",
      desc: "Play retro 8-bit snake in the terminal overlay using arrow keys.",
      examples: ["snake"]
    },
    execute: (_, ctx) => {
      ctx.ctx.snake.start();
      return { exitCode: 0 };
    }
  },
  {
    name: 'figlet',
    aliases: ['banner'],
    description: 'Render large ASCII banner typography',
    man: {
      name: "figlet / banner - display large ASCII art text",
      synopsis: "figlet <text>",
      desc: "Generates large ASCII block character banner typography.",
      examples: ["figlet YUSUF", "banner VIBE CODING"]
    },
    execute: (args, ctx) => {
      const text = args.join(' ') || (ctx.stdinText ? ctx.stdinText.slice(0, 16) : 'FUSUY');
      const ascii = renderFiglet(text);
      return {
        html: `<div class="text-[#ffe600] font-mono text-xs leading-none bg-black p-3 border border-neutral-800 select-all"><pre>${ascii}</pre></div>`,
        rawText: ascii,
        exitCode: 0
      };
    }
  },
  {
    name: 'fortune',
    description: 'Print random proverb or hacker wisdom',
    man: {
      name: "fortune - print random proverb or hacker quote",
      synopsis: "fortune",
      desc: "Print a random proverb from the database of computing wisdom.",
      examples: ["fortune"]
    },
    execute: () => {
      const quote = FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
      return { html: `<div class="text-[#ffe600] font-mono text-xs italic">${escapeHtml(quote)}</div>`, rawText: quote, exitCode: 0 };
    }
  },
  {
    name: 'cowsay',
    description: 'Configurable ASCII speaking cow',
    man: {
      name: "cowsay - configurable speaking ASCII cow",
      synopsis: "cowsay [message]",
      desc: "Generates an ASCII picture of a cow saying the provided message.",
      examples: ["cowsay Hello World", "fortune | cowsay"]
    },
    execute: (args, ctx) => {
      const text = args.join(' ') || (ctx.stdinText ? ctx.stdinText.trim() : 'Zero jank is an invariant.');
      const border = '-'.repeat(text.length + 2);
      const cow = `
 ${border}
< ${text} >
 ${border}
        \\   ^__^
         \\  (oo)\\_______
            (__)\\       )\\/\\
                ||----w |
                ||     ||
`;
      return { html: `<div class="text-[#00f0ff] font-mono text-xs leading-tight whitespace-pre select-all"><pre>${cow}</pre></div>`, rawText: cow, exitCode: 0 };
    }
  },
  {
    name: 'sl',
    description: 'Steam locomotive visualizer',
    man: {
      name: "sl - cure your bad typing habits with a steam locomotive",
      synopsis: "sl",
      desc: "Runs a steam locomotive across your terminal screen.",
      examples: ["sl"]
    },
    execute: (_, ctx) => {
      const trainFrames = [
        "      ====        ________                ___________ ",
        "  _D _|  |_______/        \\__I_I_____===__|_________| ",
        "   |(_)---  |   H\\________/ _____ |   (|) |         | ",
        "   /     |  |   H  |  |     |   | |     | |_________| ",
        "  |      |  |   H  |__--------------------| [YUSUF-SL]",
        " --------'--'---------------------------------------' "
      ];
      ctx.ctx.appendOutput(`
<div class="text-[#00f0ff] font-mono text-xs animate-pulse overflow-hidden">
  <pre>${trainFrames.join('\n')}</pre>
  <div class="text-[10px] text-neutral-400 mt-1">Choo Choo! Steam Locomotive SL v2026.08 passing through.</div>
</div>`);
      return { exitCode: 0 };
    }
  },
  {
    name: 'matrix',
    description: 'Digital rain Matrix simulation',
    man: {
      name: "matrix - digital rain simulation",
      synopsis: "matrix",
      desc: "Simulate green falling glyphs from the Matrix.",
      examples: ["matrix"]
    },
    execute: (_, ctx) => {
      ctx.ctx.appendOutput('<div class="text-green-400 animate-pulse font-mono text-xs">WAKING UP THE MATRIX...</div>');
      let count = 0;
      const matrixInterval = setInterval(() => {
        const chars = "0123456789ABCDEF0101010101XYZΑΒΓΔ";
        let str = "";
        for (let i = 0; i < 35; i++) str += chars[Math.floor(Math.random() * chars.length)] + " ";
        ctx.ctx.appendOutput(`<div class="text-green-500 text-[10px] font-mono leading-none">${str}</div>`);
        count++;
        if (count > 20) clearInterval(matrixInterval);
      }, 50);
      return { exitCode: 0 };
    }
  },
  {
    name: 'rabbithole',
    description: 'Cryptographic ARG gateway puzzle engine',
    man: {
      name: "rabbithole - ARG cryptographic puzzle gateway",
      synopsis: "rabbithole",
      desc: "Initiate the subterranean multi-level ARG mystery game. Solve cryptographic challenges to acquire victory tokens.",
      examples: ["rabbithole"]
    },
    execute: (_, ctx) => {
      ctx.ctx.appendOutput(ctx.ctx.rabbithole.start());
      if (ctx.ctx.setPromptText) ctx.ctx.setPromptText(ctx.ctx.rabbithole.getPromptText());
      return { exitCode: 0 };
    }
  },
  {
    name: 'sh',
    aliases: ['bash'],
    description: 'Execute script files',
    execute: (args, ctx) => {
      const target = args[0];
      if (!target) return { error: "Usage: sh <script.sh>", exitCode: 1 };
      const clean = target.startsWith('./') ? target.slice(2) : target;

      if (clean === 'rabbithole2.sh' || clean.endsWith('/rabbithole2.sh')) {
        ctx.vfs.unlockProcSubsystem();
        const res = runRabbithole2();
        return { html: res.output, exitCode: 0 };
      }

      if (clean === 'rabbithole.sh' || clean.endsWith('/rabbithole.sh')) {
        ctx.ctx.appendOutput(`
<div class="p-3 bg-black border border-[#10b981] font-mono text-xs space-y-1.5 my-1">
  <div class="text-[#10b981] font-bold">⚡ [EXEC]: Running ${escapeHtml(target)} (PID 4096)...</div>
  <div class="text-[#ffe600]">Launching Rabbithole Level 1 / 3...</div>
</div>`);
        ctx.ctx.appendOutput(ctx.ctx.rabbithole.start());
        if (ctx.ctx.setPromptText) ctx.ctx.setPromptText(ctx.ctx.rabbithole.getPromptText());
        return { exitCode: 0 };
      }

      if (clean === 'genesis_gate.sh' || clean.endsWith('/genesis_gate.sh') || clean.includes('genesis_gate')) {
        if (ctx.dispatcher) {
          ctx.dispatcher.isGenesisGateActive = true;
        }
        if (ctx.ctx.setPromptText) ctx.ctx.setPromptText('🔑 [GENESIS TOKEN GATE] ❯ ');
        return {
          html: `
<div class="p-4 bg-black border-2 border-[#ffe600] text-neutral-200 font-mono space-y-3 my-2 shadow-[0_0_20px_rgba(255,230,0,0.3)]">
  <div class="flex items-center justify-between border-b border-neutral-800 pb-2">
    <span class="text-sm font-black text-[#ffe600] tracking-wider flex items-center space-x-2"><span>🏛️</span><span>// THE GENESIS CRYPTOGRAPHIC VAULT</span></span>
    <span class="text-xs bg-[#ffe600] text-black px-2 py-0.5 font-bold">KERNEL PORTAL</span>
  </div>
  <p class="text-xs text-neutral-300">Enter your Proof-of-Victory Token from Level 3 victory:</p>
  <div class="p-3 bg-neutral-900 border border-neutral-700 text-xs font-mono"><code class="text-[#ffe600]">RABBITHOLE-&lt;TS&gt;-&lt;NONCE&gt;-&lt;SIG&gt;</code></div>
</div>`,
          exitCode: 0
        };
      }

      const res = ctx.vfs.readFile(target);
      if (!res.success) return { error: `sh: ${res.error}`, exitCode: 1 };

      if (ctx.executeCommand) {
        const lines = (res.content || '').split('\n').filter(l => l.trim() && !l.startsWith('#'));
        for (const l of lines) ctx.executeCommand(l);
      }
      return { rawText: `Executed ${target}`, exitCode: 0 };
    }
  }
];
