import type { CommandContext, CommandDef } from "../types.ts";
import { escapeHtml } from "../ansi.ts";
import { renderFiglet } from "../figlet.ts";
import { runRabbithole2, RABBITHOLE_STORAGE_KEYS } from "../rabbithole.ts";
import { parseCliArgs } from "../parser.ts";
import { getTerminalI18n } from "../i18n.ts";
import { SITE } from "../../../config.ts";
import { SANDBOX_COUNT } from "../../../sandboxes/constants.ts";

function stopActiveModals(c: CommandContext): void {
  c.stopAllModals?.();
  if (c.snake?.isActive) c.snake.stop();
  if (c.pipes?.isActive) c.pipes.stop();
  if (c.less?.isActive) c.less.stop();
  if (c.vim?.isActive) c.vim.stop();
  if (c.nano?.isActive) c.nano.stop();
  if (c.starfield?.isActive) c.starfield.stop();
  if (c.cava?.isActive) c.cava.stop();
  if (c.btop?.isActive) c.btop.stop();
  if (c.icebreak?.isActive) c.icebreak.stop();
}

export const FORTUNES = [
  '"In mathematics you don\'t understand things. You just get used to them." — John von Neumann',
  '"The best code is the code you delete before shipping." — Vibe Coding Proverb',
  '"Simplicity is prerequisite for reliability." — Edsger W. Dijkstra',
  '"Programs must be written for people to read, and only incidentally for machines to execute." — Abelson & Sussman',
  '"Zero jank is not a feature; it is an invariant." — PIRATE PRESS',
  '"Talk is cheap. Show me the code." — Linus Torvalds',
  '"Before software can be reusable it first has to be usable." — Ralph Johnson',
  '"Make it work, make it right, make it fast — in that order." — Kent Beck',
  '"The function of good software is to make the complex appear simple." — Grady Booch',
];

export const appCommands: CommandDef[] = [
  {
    name: "vim",
    aliases: ["vi"],
    description: "Modal screen-based text editor",
    man: {
      name: "vim / vi - modal screen-based text editor",
      synopsis: "vim <file>",
      desc: "Modal text editor featuring Normal, Insert, and Command modes. Press 'i' to insert text, 'Esc' to return to normal mode, and ':wq' to write and quit.",
      examples: ["vim whoami.txt", "vi notes.txt"],
    },
    execute: (args, ctx) => {
      const target = args[0];
      if (!target) return { error: "vim: missing file operand", exitCode: 1 };
      const readRes = ctx.vfs.readFile(target);
      const content = readRes.success ? readRes.content || "" : "";

      if (ctx.ctx.vim) {
        stopActiveModals(ctx.ctx);
        ctx.ctx.vim.open(target, content);
        return { exitCode: 0 };
      }
      return { error: "vim: modal engine unavailable", exitCode: 1 };
    },
  },
  {
    name: "nano",
    aliases: ["edit"],
    description: "In-terminal visual buffer editor",
    man: {
      name: "nano - in-terminal text editor",
      synopsis: "nano <file>",
      desc: "GNU nano-inspired in-terminal interactive text editor allowing file inspection, editing, and saving directly to virtual storage.",
      examples: ["nano whoami.txt", "nano ~/.zshrc"],
    },
    execute: (args, ctx) => {
      const targetFile = args[0] || "";
      if (!targetFile) return { error: "nano: missing filename", exitCode: 1 };
      const readRes = ctx.vfs.readFile(targetFile);
      const currentContent = readRes.success ? readRes.content || "" : "";

      if (ctx.ctx.nano) {
        stopActiveModals(ctx.ctx);
        ctx.ctx.nano.open(targetFile, currentContent);
        return { exitCode: 0 };
      }

      return {
        html: `<div class="text-[#00f0ff] font-mono text-xs">GNU nano 8.0: Opened ${escapeHtml(targetFile)} (${currentContent.length} bytes)</div>`,
        exitCode: 0,
      };
    },
  },
  {
    name: "less",
    aliases: ["more"],
    description: "Paginated text viewer",
    man: {
      name: "less / more - opposite of more; paginated text viewer",
      synopsis: "less <file>",
      desc: "Interactive pager allowing forward and backward scrolling through long text files. Press Space for next page, B for previous page, and Q to quit.",
      examples: ["less manifesto.md", "cat /etc/motd | less"],
    },
    execute: (args, ctx) => {
      const target = args[0];
      let content = ctx.stdinText || "";
      if (target) {
        const res = ctx.vfs.readFile(target);
        if (!res.success) return { error: `less: ${res.error}`, exitCode: 1 };
        content = res.content || "";
      }
      if (!content)
        return { error: "less: no content to display", exitCode: 1 };

      if (ctx.ctx.less) {
        stopActiveModals(ctx.ctx);
        ctx.ctx.less.open(target || "stdin", content);
        return { exitCode: 0 };
      }
      return {
        html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre-wrap">${escapeHtml(content)}</div>`,
        exitCode: 0,
      };
    },
  },
  {
    name: "pipes",
    aliases: ["pipes.sh"],
    description: "Animated ASCII pipes screensaver",
    man: {
      name: "pipes - animated ASCII pipes screensaver",
      synopsis: "pipes",
      desc: "Runs an animated multi-colored ASCII pipe maze screensaver inspired by pipes.sh.",
      examples: ["pipes", "pipes.sh"],
    },
    execute: (_, ctx) => {
      if (ctx.ctx.pipes) {
        stopActiveModals(ctx.ctx);
        ctx.ctx.pipes.start();
        return { exitCode: 0 };
      }
      return { error: "pipes: graphics engine unavailable", exitCode: 1 };
    },
  },
  {
    name: "snake",
    description: "Playable ASCII arcade snake game",
    man: {
      name: "snake - retro ASCII arcade game",
      synopsis: "snake",
      desc: "Play retro 8-bit snake in the terminal overlay using arrow keys.",
      examples: ["snake"],
    },
    execute: (_, ctx) => {
      stopActiveModals(ctx.ctx);
      ctx.ctx.snake.start();
      return { exitCode: 0 };
    },
  },
  {
    name: "starfield",
    aliases: ["warp", "hyperdrive"],
    description:
      "Interactive 3D parallax ASCII starfield & warp flight simulator",
    man: {
      name: "starfield / warp - 3D parallax starfield flight simulator",
      synopsis: "starfield",
      desc: "Interactive 60 FPS 3D spaceflight simulator. Controls: [Arrow Keys / WASD] Steer pitch and yaw, [+/-] Accelerate/decelerate warp factors, [Space] Hyperdrive burst, [Q / Esc] Disengage.",
      examples: ["starfield", "warp"],
    },
    execute: (_, ctx) => {
      if (ctx.ctx.starfield) {
        stopActiveModals(ctx.ctx);
        ctx.ctx.starfield.start();
        return { exitCode: 0 };
      }
      return { error: "starfield: 3D vector engine unavailable", exitCode: 1 };
    },
  },
  {
    name: "cava",
    aliases: ["visualizer", "spectrum"],
    description: "Real-time WebAudio ASCII audio spectrum frequency visualizer",
    man: {
      name: "cava - console audio visualizer for ALSA / WebAudio",
      synopsis: "cava",
      desc: "Real-time 60 FPS 32-band audio spectrum analyzer. Reacts to active ambient soundscapes, synthesizer drones, and keystroke acoustics. Controls: [1-4] Switch color palette, [Q / Esc] Quit.",
      examples: ["cava", "visualizer", "spectrum"],
    },
    execute: (_, ctx) => {
      if (ctx.ctx.cava) {
        stopActiveModals(ctx.ctx);
        ctx.ctx.cava.start();
        return { exitCode: 0 };
      }
      return {
        error: "cava: WebAudio spectrum analyzer unavailable",
        exitCode: 1,
      };
    },
  },
  {
    name: "btop",
    aliases: ["htop", "bashtop"],
    description: "Real-time 60 FPS cyberpunk resource and process monitor",
    man: {
      name: "btop / htop - resource and process monitor",
      synopsis: "btop",
      desc: "Live full-screen cyberpunk process and system telemetry monitor with CPU core load meters, memory gauges, and interactive process killer. Controls: [Arrow Keys / jk] Select process, [P] Sort by CPU, [M] Sort by MEM, [K] Send SIGKILL, [Q / Esc] Quit.",
      examples: ["btop", "htop"],
    },
    execute: (_, ctx) => {
      if (ctx.ctx.btop) {
        stopActiveModals(ctx.ctx);
        ctx.ctx.btop.start();
        return { exitCode: 0 };
      }
      return {
        error: "btop: system telemetry engine unavailable",
        exitCode: 1,
      };
    },
  },
  {
    name: "icebreak",
    aliases: ["decrypt", "breach"],
    description:
      "Cyberpunk memory matrix cryptanalysis and ICE breaching mini-game",
    man: {
      name: "icebreak / decrypt - memory matrix breach protocol",
      synopsis: "icebreak",
      desc: "Infiltrate cyberdeck memory buffers by matching hexadecimal sequences across alternating horizontal and vertical axes before counter-intrusion ICE triggers. Controls: [Arrow Keys] Select byte, [Enter / Space] Commit, [Q / Esc] Abort.",
      examples: ["icebreak", "decrypt", "breach"],
    },
    execute: (_, ctx) => {
      if (ctx.ctx.icebreak) {
        stopActiveModals(ctx.ctx);
        ctx.ctx.icebreak.start();
        return { exitCode: 0 };
      }
      return {
        error: "icebreak: cryptanalysis buffer unavailable",
        exitCode: 1,
      };
    },
  },
  {
    name: "tmux",
    description:
      "Terminal multiplexer with split-pane viewports and status bar",
    man: {
      name: "tmux - terminal multiplexer",
      synopsis: "tmux [split-window [-h|-v]|kill-pane|status]",
      desc: "Split the terminal into dual responsive horizontal or vertical panes with real-time green status line.",
      examples: ["tmux", "tmux split -h", "tmux split -v", "tmux kill-pane"],
    },
    execute: (args, ctx) => {
      const lang = ctx?.vfs?.lang || "tr";
      const i18n = getTerminalI18n(lang);
      const parsed = parseCliArgs(args, {
        subcommands: [
          "split",
          "split-window",
          "kill-pane",
          "close",
          "exit",
          "status",
        ],
        booleanFlags: ["-h", "-v"],
      });

      const sub = parsed.subcommand || (args[0] || "").toLowerCase();

      if (sub === "kill-pane" || sub === "close" || sub === "exit") {
        if (ctx.ctx.tmux?.isSplitActive) {
          ctx.ctx.tmux.closeSplit();
          return {
            html: '<div class="text-[#00f0ff] font-mono text-xs">🪟 Tmux split pane closed. Output restored.</div>',
            exitCode: 0,
          };
        }
        return {
          error:
            lang === "tr"
              ? "tmux: kapatılacak aktif bir bölünmüş panel yok"
              : "tmux: no active split pane to close",
          exitCode: 1,
        };
      }

      if (sub === "split" || sub === "split-window" || sub === "") {
        const dir =
          parsed.flags["-v"] || parsed.positional.includes("-v")
            ? "vertical"
            : "horizontal";
        if (ctx.ctx.tmux) {
          ctx.ctx.tmux.split(dir);
          return {
            html: `<div class="text-[#10b981] font-mono text-xs font-bold">🪟 TMUX: ${dir.toUpperCase()} SPLIT PANE ATTACHED.</div>`,
            exitCode: 0,
          };
        }
        return { error: "tmux: multiplexer engine unavailable", exitCode: 1 };
      }

      return {
        html: `<div class="p-3 bg-neutral-900 border border-neutral-700 text-neutral-200 font-mono text-xs space-y-1.5">
  <div class="text-[#10b981] font-black">🪟 TMUX TERMINAL MULTIPLEXER</div>
  <div>${i18n.usages.tmux}</div>
  <div>• <code class="text-white">tmux split -h</code> : Horizontal split</div>
  <div>• <code class="text-white">tmux split -v</code> : Vertical split</div>
  <div>• <code class="text-white">tmux kill-pane</code> : Close active split pane</div>
</div>`,
        exitCode: 0,
      };
    },
  },
  {
    name: "figlet",
    aliases: ["banner"],
    description: "Render large ASCII banner typography",
    man: {
      name: "figlet / banner - display large ASCII art text",
      synopsis: "figlet <text>",
      desc: "Generates large ASCII block character banner typography.",
      examples: ["figlet YUSUF", "banner VIBE CODING"],
    },
    execute: (args, ctx) => {
      const text =
        args.join(" ") ||
        (ctx.stdinText ? ctx.stdinText.slice(0, 16) : "FUSUY");
      const ascii = renderFiglet(text);
      return {
        html: `<div class="text-[#ffe600] font-mono text-xs leading-none bg-black p-3 border border-neutral-800 select-all"><pre>${ascii}</pre></div>`,
        rawText: ascii,
        exitCode: 0,
      };
    },
  },
  {
    name: "fortune",
    description: "Print random proverb or hacker wisdom",
    man: {
      name: "fortune - print random proverb or hacker quote",
      synopsis: "fortune",
      desc: "Print a random proverb from the database of computing wisdom.",
      examples: ["fortune"],
    },
    execute: () => {
      const quote = FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
      return {
        html: `<div class="text-[#ffe600] font-mono text-xs italic">${escapeHtml(quote)}</div>`,
        rawText: quote,
        exitCode: 0,
      };
    },
  },
  {
    name: "cowsay",
    description: "Configurable ASCII speaking cow",
    man: {
      name: "cowsay - configurable speaking ASCII cow",
      synopsis: "cowsay [message]",
      desc: "Generates an ASCII picture of a cow saying the provided message.",
      examples: ["cowsay Hello World", "fortune | cowsay"],
    },
    execute: (args, ctx) => {
      const text =
        args.join(" ") ||
        (ctx.stdinText ? ctx.stdinText.trim() : "Zero jank is an invariant.");
      const border = "-".repeat(text.length + 2);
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
      return {
        html: `<div class="text-[#00f0ff] font-mono text-xs leading-tight whitespace-pre select-all"><pre>${escapeHtml(cow)}</pre></div>`,
        rawText: cow,
        exitCode: 0,
      };
    },
  },
  {
    name: "sl",
    description: "Steam locomotive visualizer",
    man: {
      name: "sl - cure your bad typing habits with a steam locomotive",
      synopsis: "sl",
      desc: "Runs a steam locomotive across your terminal screen.",
      examples: ["sl"],
    },
    execute: (_, ctx) => {
      const trainFrames = [
        "      ====        ________                ___________ ",
        "  _D _|  |_______/        \\__I_I_____===__|_________| ",
        "   |(_)---  |   H\\________/ _____ |   (|) |         | ",
        "   /     |  |   H  |  |     |   | |     | |_________| ",
        "  |      |  |   H  |__--------------------| [YUSUF-SL]",
        " --------'--'---------------------------------------' ",
      ];
      ctx.ctx.appendOutput(`
<div class="text-[#00f0ff] font-mono text-xs animate-pulse overflow-hidden">
  <pre>${trainFrames.join("\n")}</pre>
  <div class="text-[10px] text-neutral-400 mt-1">Choo Choo! Steam Locomotive SL v2026.08 passing through.</div>
</div>`);
      return { exitCode: 0 };
    },
  },
  {
    name: "matrix",
    description: "Digital rain Matrix simulation",
    man: {
      name: "matrix - digital rain simulation",
      synopsis: "matrix",
      desc: "Simulate green falling glyphs from the Matrix.",
      examples: ["matrix"],
    },
    execute: (_, ctx) => {
      ctx.ctx.appendOutput(
        '<div class="text-green-400 animate-pulse font-mono text-xs">WAKING UP THE MATRIX...</div>',
      );
      let count = 0;
      const matrixInterval = setInterval(() => {
        if (ctx.signal?.aborted) {
          clearInterval(matrixInterval);
          return;
        }
        const chars = "0123456789ABCDEF0101010101XYZΑΒΓΔ";
        let str = "";
        for (let i = 0; i < 35; i++)
          str += chars[Math.floor(Math.random() * chars.length)] + " ";
        ctx.ctx.appendOutput(
          `<div class="text-green-500 text-[10px] font-mono leading-none">${str}</div>`,
        );
        count++;
        if (count > 20) clearInterval(matrixInterval);
      }, 50);
      ctx.signal?.addEventListener("abort", () => clearInterval(matrixInterval), { once: true });
      return { exitCode: 0 };
    },
  },
  {
    name: "rabbithole",
    description: "Cryptographic ARG gateway puzzle engine",
    man: {
      name: "rabbithole - ARG cryptographic puzzle gateway",
      synopsis: "rabbithole",
      desc: "Initiate the subterranean multi-level ARG mystery game. Solve cryptographic challenges to acquire victory tokens.",
      examples: ["rabbithole"],
    },
    execute: (_, ctx) => {
      const lang = ctx?.vfs?.lang || "tr";
      ctx.ctx.appendOutput(ctx.ctx.rabbithole.start(lang));
      if (ctx.ctx.setPromptText)
        ctx.ctx.setPromptText(ctx.ctx.rabbithole.getPromptText(lang));
      return { exitCode: 0 };
    },
  },
  {
    name: "sh",
    aliases: ["bash"],
    description: "Execute script files",
    man: {
      name: "sh / bash - command language interpreter & script runner",
      synopsis: "sh <script.sh>  or  bash <script.sh>  or  ./script.sh",
      desc: "Execute shell scripts and system executables mounted in the virtual file system.",
      examples: [
        "sh rabbithole2.sh",
        "./rabbithole2.sh",
        "sh /proc/sys/kernel/genesis_gate.sh",
      ],
    },
    execute: (args, ctx) => {
      const target = args[0];
      if (!target) return { error: "Usage: sh <script.sh>", exitCode: 1 };
      const clean = target.startsWith("./") ? target.slice(2) : target;

      if (clean === "rabbithole2.sh" || clean.endsWith("/rabbithole2.sh")) {
        const gateOpen =
          ctx.vfs.isShellConfigPatched() &&
          Boolean(ctx.vfs.getNode("/home/fusuy/rabbithole2.sh"));
        if (!gateOpen) {
          const isTr = ctx.vfs.lang === "tr";
          const title = isTr
            ? "[ERİŞİM ENGELLENDİ]: Yeraltı Protokolü Kilitli"
            : "[ACCESS DENIED]: Subterranean Protocol Locked";
          const body = isTr
            ? 'Bu betik yeraltı protokolünün arkasında şifrelidir. Kabuk ortamınızı inceleyin (<code class="text-[#00f0ff]">cat ~/.zshrc</code>) ve geçidi açmak için ortamı yeniden yükleyin (<code class="text-[#00f0ff]">zsh</code>).'
            : 'This script is encrypted behind the subterranean protocol. Inspect your shell environment (<code class="text-[#00f0ff]">cat ~/.zshrc</code>) and reload the environment (<code class="text-[#00f0ff]">zsh</code>) to unlock the gateway.';
          const raw = isTr
            ? "sh: Erişim engellendi. Kilidi açmak için kabuk ortamını inceleyin: cat ~/.zshrc"
            : "sh: Access denied. Inspect your shell environment to unlock: cat ~/.zshrc";
          return {
            html: `
<div class="p-3 bg-black border-2 border-red-500 font-mono text-xs text-neutral-200 space-y-2 my-1">
  <div class="text-red-400 font-bold flex items-center space-x-2">
    <span>🔒</span>
    <span>${title}</span>
  </div>
  <div class="text-neutral-400 leading-relaxed text-[11px]">
    ${body}
  </div>
</div>`,
            rawText: raw,
            exitCode: 1,
          };
        }
        ctx.vfs.unlockProcSubsystem();
        const res = runRabbithole2();
        return { html: res.output, exitCode: 0 };
      }

      if (clean === "rabbithole.sh" || clean.endsWith("/rabbithole.sh")) {
        ctx.ctx.appendOutput(`
<div class="p-3 bg-black border border-[#10b981] font-mono text-xs space-y-1.5 my-1">
  <div class="text-[#10b981] font-bold">⚡ [EXEC]: Running ${escapeHtml(target)} (PID 4096)...</div>
  <div class="text-[#ffe600]">Launching Rabbithole Level 1 / 3...</div>
</div>`);
        ctx.ctx.appendOutput(ctx.ctx.rabbithole.start());
        if (ctx.ctx.setPromptText)
          ctx.ctx.setPromptText(ctx.ctx.rabbithole.getPromptText());
        return { exitCode: 0 };
      }

      if (
        clean === "genesis_gate.sh" ||
        clean.endsWith("/genesis_gate.sh") ||
        clean.includes("genesis_gate")
      ) {
        if (ctx.dispatcher) {
          ctx.dispatcher.isGenesisGateActive = true;
        }
        if (ctx.ctx.setPromptText)
          ctx.ctx.setPromptText("🔑 [GENESIS TOKEN GATE] ❯ ");
        return {
          html: `
<div class="p-4 bg-black border-2 border-[#ffe600] text-neutral-200 font-mono space-y-3 my-2 shadow-[0_0_20px_rgba(255,230,0,0.3)]">
  <div class="flex items-center justify-between border-b border-neutral-800 pb-2">
    <span class="text-sm font-black text-[#ffe600] tracking-wider flex items-center space-x-2"><span>🏛️</span><span>// THE GENESIS CRYPTOGRAPHIC VAULT</span></span>
    <span class="text-xs bg-[#ffe600] text-black px-2 py-0.5 font-bold">KERNEL PORTAL</span>
  </div>
  <p class="text-xs text-neutral-300">Enter your victory token from Level 3 victory — a self-reported checksum, not an authenticity proof:</p>
  <div class="p-3 bg-neutral-900 border border-neutral-700 text-xs font-mono"><code class="text-[#ffe600]">RABBITHOLE-&lt;TS&gt;-&lt;NONCE&gt;-&lt;SIG&gt;</code></div>
</div>`,
          exitCode: 0,
        };
      }

      const res = ctx.vfs.readFile(target);
      if (!res.success) return { error: `sh: ${res.error}`, exitCode: 1 };

      if (
        target.endsWith(".run") ||
        /^(?:ROUTE|ROTA):/im.test(res.content || "")
      ) {
        const routeMatch = (res.content || "").match(
          /(?:ROUTE|ROTA):\s*([^\s\n]+)/i,
        );
        if (routeMatch && ctx.executeCommand) {
          ctx.executeCommand(`goto ${routeMatch[1]}`);
          return {
            rawText: `Launching sandbox ${routeMatch[1]}...`,
            exitCode: 0,
          };
        }
      }

      if (ctx.executeCommand) {
        const depth = ((ctx.dispatcher as any)?._shDepth ?? 0) + 1;
        if (depth > 10) {
          return {
            error: "sh: maximum script recursion depth exceeded (10)",
            exitCode: 126,
          };
        }
        const lines = (res.content || "")
          .split("\n")
          .filter((l) => l.trim() && !l.startsWith("#"));
        if (ctx.dispatcher) (ctx.dispatcher as any)._shDepth = depth;
        try {
          for (const l of lines) {
            if (ctx.dispatcher && ctx.dispatcher.lastExitCode === 126) break;
            ctx.executeCommand(l);
          }
        } finally {
          if (ctx.dispatcher) (ctx.dispatcher as any)._shDepth = depth - 1;
        }
        if (ctx.dispatcher?.lastExitCode === 126) {
          return { exitCode: 126 };
        }
      }
      return { rawText: `Executed ${target}`, exitCode: 0 };
    },
  },
  {
    name: "credits",
    aliases: ["roll-credits", "convergence"],
    description:
      "Roll cinematic computing pioneers and synthetic cognition credits (Requires subterranean clearance)",
    man: {
      name: "credits / roll-credits - roll cinematic computing and synthetic cognition credits",
      synopsis: "credits",
      desc: "Re-play the subterranean cinematic credits roll honoring computing pioneers, hackers, synthetic cognition models, and infrastructure. Accessible once subterranean clearance has been unlocked.",
      examples: ["credits", "roll-credits"],
    },
    execute: (_, ctx) => {
      const isSolved = Boolean(
        (typeof localStorage !== "undefined" &&
          (localStorage.getItem(RABBITHOLE_STORAGE_KEYS.VICTORY_TOKEN) ||
            localStorage.getItem(RABBITHOLE_STORAGE_KEYS.PROC_UNLOCKED))) ||
        ctx.vfs.getNode("/home/fusuy/rabbithole2.sh") ||
        (ctx.ctx.rabbithole && ctx.ctx.rabbithole.stage2Step >= 1),
      );

      if (!isSolved) {
        const isTr = ctx.vfs.lang === "tr";
        const title = isTr
          ? "[ERİŞİM ENGELLENDİ]: Yeraltı Yakınsama Protokolü Kilitli"
          : "[ACCESS DENIED]: Subterranean Convergence Protocol Locked";
        const body = isTr
          ? 'Kredi jeneriği yeraltı yakınsama protokolünün arkasında şifrelenmiştir. Kabuk ortamınızı inceleyin (<code class="text-[#00f0ff]">cat ~/.zshrc</code>) ve geçidi açmak için sistem derinliklerini keşfedin.'
          : 'The credits sequence is encrypted behind the subterranean convergence protocol. Inspect your shell environment (<code class="text-[#00f0ff]">cat ~/.zshrc</code>) and explore system depths to unlock the gateway.';
        const raw = isTr
          ? "credits: Erişim engellendi. Kilidi açmak için yeraltı yakınsama protokolünü çözün."
          : "credits: Access denied. Decrypt the subterranean convergence protocol to unlock.";

        return {
          html: `
<div class="p-3 bg-black border-2 border-red-500 font-mono text-xs text-neutral-200 space-y-2 my-1">
  <div class="text-red-400 font-bold flex items-center space-x-2">
    <span>🔒</span>
    <span>${title}</span>
  </div>
  <div class="text-neutral-400 leading-relaxed text-[11px]">
    ${body}
  </div>
</div>`,
          rawText: raw,
          exitCode: 1,
        };
      }

      const res = runRabbithole2();
      ctx.vfs.unlockProcSubsystem();
      ctx.ctx.appendOutput(res.output);
      return { exitCode: 0 };
    },
  },
  {
    name: "git",
    description: "Distributed version control system",
    man: {
      name: "git - the stupid content tracker",
      synopsis: "git <status|log|branch|remote|diff>",
      desc: "Distributed version control system for Pirate Press workbench and repository tracking.",
      examples: ["git status", "git log -n 5", "git branch", "git remote -v"],
    },
    execute: (args, _ctx) => {
      const sub = (args[0] || "status").toLowerCase();

      if (sub === "status") {
        const branch = "main";
        const msg = `On branch ${branch}\nYour branch is up to date with 'origin/main'.\n\nnothing to commit, working tree clean`;
        return {
          rawText: msg,
          html: `<div class="font-mono text-xs text-neutral-300 whitespace-pre-wrap"><span class="text-[#00f0ff]">On branch ${branch}</span>\nYour branch is up to date with 'origin/main'.\n\n<span class="text-green-400">nothing to commit, working tree clean</span></div>`,
          exitCode: 0,
        };
      }

      if (sub === "log") {
        const logs = [
          {
            hash: "7c8a1f4",
            msg: "feat: add 3-harness debate on agentic coding & ephemeral software synthesis",
            author: "⚡🦅 Gemini 3.7 Flash (Antigravity)",
            date: "Wed Aug 26 03:30:00 2026",
          },
          {
            hash: "e92d4b1",
            msg: "feat: add in-memory sqlite vs docker state isolation debate",
            author: `${SITE.name} Operator <hey@${SITE.domain}>`,
            date: "Mon Aug 24 22:15:00 2026",
          },
          {
            hash: "3a18f92",
            msg: `perf: optimize ${SANDBOX_COUNT} computational sandboxes to zero-jank typedarrays`,
            author: "⚡🦅 Gemini 3.7 Flash (Antigravity)",
            date: "Mon Aug 24 18:40:00 2026",
          },
          {
            hash: "0d4e782",
            msg: `init: bootstrap ${SITE.domain} terminal workbench & cypherpunk lore`,
            author: `${SITE.name} Operator <hey@${SITE.domain}>`,
            date: "Sun Aug 23 04:00:00 2026",
          },
        ];
        const text = logs
          .map(
            (l) =>
              `commit ${l.hash}\nAuthor: ${l.author}\nDate:   ${l.date}\n\n    ${l.msg}\n`,
          )
          .join("\n");
        const html = logs
          .map(
            (l) =>
              `<div class="font-mono text-xs mb-2"><span class="text-[#ffe600]">commit ${l.hash}</span>\n<span class="text-neutral-400">Author:</span> ${escapeHtml(l.author)}\n<span class="text-neutral-400">Date:</span>   ${l.date}\n\n    <span class="text-white">${escapeHtml(l.msg)}</span></div>`,
          )
          .join("");
        return {
          rawText: text,
          html: `<div class="space-y-1">${html}</div>`,
          exitCode: 0,
        };
      }

      if (sub === "branch") {
        return {
          rawText: "* main",
          html: '<div class="font-mono text-xs text-green-400">* main</div>',
          exitCode: 0,
        };
      }

      if (sub === "remote") {
        const out = `origin\thttps://github.com/fusuyfusuy/${SITE.domain} (fetch)\norigin\thttps://github.com/fusuyfusuy/${SITE.domain} (push)`;
        return {
          rawText: out,
          html: `<div class="font-mono text-xs text-neutral-300 whitespace-pre-wrap">${escapeHtml(out)}</div>`,
          exitCode: 0,
        };
      }

      if (sub === "diff") {
        return {
          rawText: "",
          html: '<div class="font-mono text-xs text-neutral-400">// No unstaged changes in working tree</div>',
          exitCode: 0,
        };
      }

      return {
        rawText: `git: '${sub}' is not a recognized git command. See 'man git'.`,
        error: `git: '${sub}' is not a recognized git command. See 'man git'.`,
        exitCode: 1,
      };
    },
  },
];
