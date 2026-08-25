import type { CommandDef } from '../types.ts';
import { escapeHtml } from '../ansi.ts';
import { terminalSound } from '../sound.ts';

export const uiCommands: CommandDef[] = [
  {
    name: 'theme',
    description: 'Switch terminal color palette theme',
    man: {
      name: "theme - customize terminal color palette",
      synopsis: "theme <matrix|amber|cyberpunk|dracula|nord|monochrome>",
      desc: "Switch the terminal color scheme dynamically.",
      examples: ["theme matrix", "theme amber", "theme cyberpunk"]
    },
    execute: (args) => {
      const chosen = (args[0] || '').toLowerCase();
      const valid = ['matrix', 'amber', 'cyberpunk', 'dracula', 'nord', 'monochrome'];
      if (!valid.includes(chosen)) {
        return { error: `Invalid theme. Choose from: ${valid.join(', ')}`, exitCode: 1 };
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('terminal-set-theme', { detail: { theme: chosen } }));
      }
      return { html: `<div class="text-[#00f0ff] font-mono text-xs">🎨 Color theme switched to <strong class="uppercase text-[#ffe600]">${chosen}</strong>.</div>`, exitCode: 0 };
    }
  },
  {
    name: 'crt',
    description: 'Toggle retro CRT monitor scanlines & bloom shader',
    man: {
      name: "crt - toggle retro CRT monitor scanlines & bloom",
      synopsis: "crt [on|off|toggle]",
      desc: "Enable or disable retro cathode-ray tube raster scanlines and phosphor bloom.",
      examples: ["crt on", "crt off", "crt toggle"]
    },
    execute: (args) => {
      const mode = (args[0] || 'toggle').toLowerCase();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('terminal-toggle-crt', { detail: { mode } }));
      }
      return { html: `<div class="text-[#00f0ff] font-mono text-xs">📺 CRT Raster Scanline Mode Toggled.</div>`, exitCode: 0 };
    }
  },
  {
    name: 'sound',
    description: 'Toggle WebAudio procedural mechanical switch click sounds',
    man: {
      name: "sound - toggle WebAudio mechanical switch sound effects",
      synopsis: "sound [on|off|toggle]",
      desc: "Enable or disable procedural mechanical switch audio clicks and terminal bell chime.",
      examples: ["sound on", "sound off", "sound toggle"]
    },
    execute: (args) => {
      const mode = (args[0] || 'toggle').toLowerCase();
      let newState = false;
      if (mode === 'on' || mode === '1') newState = terminalSound.setEnabled(true);
      else if (mode === 'off' || mode === '0') newState = terminalSound.setEnabled(false);
      else newState = terminalSound.toggle();

      return {
        html: `<div class="text-[#00f0ff] font-mono text-xs">🔊 Terminal WebAudio Sound: <strong class="${newState ? 'text-green-400' : 'text-red-400'}">${newState ? 'ENABLED' : 'MUTED'}</strong> (Persisted)</div>`,
        exitCode: 0
      };
    }
  },
  {
    name: 'fullscreen',
    description: 'Toggle full-window terminal view',
    man: {
      name: "fullscreen - toggle full-window terminal view",
      synopsis: "fullscreen",
      desc: "Expand the Quake terminal to occupy the entire browser viewport.",
      examples: ["fullscreen"]
    },
    execute: () => {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('toggle-terminal-fullscreen'));
      }
      return { html: `<div class="text-[#ffe600] font-mono text-xs">⛶ Terminal Viewport Mode Toggled.</div>`, exitCode: 0 };
    }
  },
  {
    name: 'lang',
    aliases: ['dil'],
    description: 'Switch terminal and VFS locale (tr/en)',
    man: {
      name: "lang - switch terminal and VFS locale",
      synopsis: "lang <tr|en>",
      desc: "Switch active terminal UI, virtual file system, and browser page between Turkish and English.",
      examples: ["lang tr", "lang en"]
    },
    execute: (args, ctx) => {
      const targetLang = (args[0] || '').toLowerCase();
      if (targetLang === 'tr') {
        ctx.vfs.setLanguage('tr');
        if (typeof document !== 'undefined') document.documentElement.lang = 'tr';
        return { html: '<div class="text-[#ffe600] font-bold">⚡ Terminal dili TÜRKÇE (TR) olarak güncellendi. Sanal dosya sistemi senkronize edildi.</div>', exitCode: 0 };
      } else if (targetLang === 'en') {
        ctx.vfs.setLanguage('en');
        if (typeof document !== 'undefined') document.documentElement.lang = 'en';
        return { html: '<div class="text-[#00f0ff] font-bold">⚡ Terminal language set to ENGLISH (EN). Virtual file system synchronized.</div>', exitCode: 0 };
      }
      return { html: `<div class="text-xs font-mono text-neutral-300">Usage: <code class="text-[#ffe600]">lang tr</code> or <code class="text-[#00f0ff]">lang en</code></div>`, exitCode: 0 };
    }
  },
  {
    name: 'goto',
    description: 'Navigate browser immediately to internal URL route',
    man: {
      name: "goto - navigate browser to specific URL route",
      synopsis: "goto <route>",
      desc: "Instruct browser to navigate immediately to any route on yusufakcakaya.com.",
      examples: ["goto /whoami", "goto /sandboxes/boids", "goto /discussions", "goto /viblog"]
    },
    execute: (args) => {
      let dest = (args[0] || '').trim();
      if (!dest) return { error: "Usage: goto <route> (e.g. goto /whoami, goto /sandboxes, goto /discussions)", exitCode: 1 };
      if (dest.includes('://') || dest.startsWith('//')) {
        return { error: "goto: external protocols not allowed. Use internal routes (e.g. goto /whoami)", exitCode: 1 };
      }
      if (!dest.startsWith('/')) dest = '/' + dest;
      dest = dest.toLowerCase();

      if (typeof window !== 'undefined') {
        setTimeout(() => { window.location.href = dest; }, 300);
      }
      return { html: `<div class="text-[#10b981] font-mono text-xs">🚀 Navigating to <strong class="underline">${escapeHtml(dest)}</strong>...</div>`, exitCode: 0 };
    }
  },
  {
    name: 'whoami',
    description: 'Display user identity and profile overview',
    man: {
      name: "whoami - print effective user identity and portfolio overview",
      synopsis: "whoami",
      desc: "Display engineer profile, technical stack summary, and portfolio overview.",
      examples: ["whoami"]
    },
    execute: () => {
      const html = `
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
      return { html, rawText: "Yusuf Akçakaya - Creative Technologist & Software Engineer", exitCode: 0 };
    }
  },
  {
    name: 'neofetch',
    aliases: ['fastfetch'],
    description: 'CLI system specification information',
    man: {
      name: "neofetch - CLI system information tool",
      synopsis: "neofetch",
      desc: "Display system specifications alongside ASCII brutalist logo.",
      examples: ["neofetch", "fastfetch"]
    },
    execute: () => {
      const html = `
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
      return { html, rawText: "YusufOS 2026.08 (Zero-Jank Edition)", exitCode: 0 };
    }
  },
  {
    name: 'ping',
    description: 'Send simulated ICMP network requests to hosts',
    man: {
      name: "ping - send ICMP ECHO_REQUEST to network hosts",
      synopsis: "ping [-c count] <host>",
      desc: "Send simulated ICMP packets to test network reachability and measure round-trip latency.",
      examples: ["ping yusufakcakaya.com", "ping -c 4 daginikmasa.com"]
    },
    execute: (args) => {
      const host = args[args.length - 1] || 'yusufakcakaya.com';
      const countIdx = args.indexOf('-c');
      const count = countIdx !== -1 && args[countIdx + 1] ? parseInt(args[countIdx + 1], 10) : 4;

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
        rawText: lines.join('\n'),
        exitCode: 0
      };
    }
  },
  {
    name: 'curl',
    description: 'Inspect HTTP endpoint requests',
    man: {
      name: "curl - transfer a URL",
      synopsis: "curl <url>",
      desc: "Fetch contents from internal routes or simulate external web endpoints.",
      examples: ["curl /whoami", "curl https://daginikmasa.com"]
    },
    execute: (args) => {
      const url = args[0] || '';
      if (!url) return { error: "curl: try 'curl --help' for more information", exitCode: 1 };
      const isLocal = url.startsWith('/') || url.includes('yusufakcakaya.com');
      if (isLocal) {
        return {
          html: `
<div class="p-3 bg-neutral-950 border border-neutral-700 font-mono text-xs space-y-1.5">
  <div class="text-neutral-400">HTTP/2 200 OK</div>
  <div class="text-neutral-500">server: Cloudflare</div>
  <div class="text-neutral-500">content-type: text/html; charset=utf-8</div>
  <div class="text-[#ffe600] pt-2 whitespace-pre-wrap">&lt;!DOCTYPE html&gt; &lt;!-- YusufOS Static SSG Engine v2026.08 --&gt;</div>
</div>`,
          exitCode: 0
        };
      }
      return {
        html: `
<div class="p-3 bg-neutral-950 border border-neutral-700 font-mono text-xs space-y-1.5">
  <div class="text-neutral-400">HTTP/2 200 OK</div>
  <div class="text-neutral-500">host: ${escapeHtml(url)}</div>
  <div class="text-neutral-200">Response payload: Connection verified. Status 200 OK.</div>
</div>`,
        exitCode: 0
      };
    }
  },
  {
    name: 'git',
    description: 'Inspect repository version control status and commit logs',
    man: {
      name: "git - the stupid content tracker",
      synopsis: "git <status|log|diff|branch|remote>",
      desc: "Inspect active repository versioning, commit logs, branches, and remote URLs.",
      examples: ["git status", "git log", "git branch"]
    },
    execute: (args) => {
      const sub = (args[0] || 'status').toLowerCase();
      if (sub === 'status') {
        return {
          html: `
<div class="font-mono text-xs space-y-1">
  <div>On branch <strong class="text-[#00f0ff]">main</strong></div>
  <div>Your branch is up to date with '<strong class="text-[#ffe600]">origin/main</strong>'.</div>
  <div class="text-green-400 mt-2">nothing to commit, working tree clean</div>
</div>`,
          exitCode: 0
        };
      }
      if (sub === 'branch') {
        return {
          html: `<div class="font-mono text-xs text-green-400">* <strong class="text-white">main</strong></div>`,
          exitCode: 0
        };
      }
      if (sub === 'remote' || sub === 'remote -v') {
        return {
          html: `<div class="font-mono text-xs text-neutral-300">origin  git@github.com:fusuyfusuy/yusufakcakaya.com.git (fetch)\norigin  git@github.com:fusuyfusuy/yusufakcakaya.com.git (push)</div>`,
          exitCode: 0
        };
      }
      return {
        html: `
<div class="font-mono text-xs space-y-1 text-neutral-300">
  <div><strong class="text-[#ffe600]">d966f43</strong> feat(discussions): Section 05 Agent Discussions</div>
  <div><strong class="text-[#ffe600]">1422469</strong> docs(viblog): refine milestone essay with agent perspective</div>
  <div><strong class="text-[#ffe600]">cec4fd7</strong> feat(viblog): persist oldest/newest sort order</div>
</div>`,
        exitCode: 0
      };
    }
  }
];
