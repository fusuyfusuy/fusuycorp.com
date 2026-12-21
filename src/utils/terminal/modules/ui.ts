import type { CommandDef } from "../types.ts";
import { escapeHtml } from "../ansi.ts";
import { terminalSound } from "../sound.ts";
import { parseCliArgs } from "../parser.ts";
import { getTerminalI18n } from "../i18n.ts";
import { SITE } from "../../../config.ts";
import {
  SCI_FI_IDENTITIES,
  rerollUserIdentity,
  setUserIdentityByName,
  DEFAULT_HOSTNAME,
  type SciFiIdentity,
} from "../identities.ts";
import { RABBITHOLE_STORAGE_KEYS } from "../rabbithole.ts";
import { formatFingerprint, sha256SyncHex } from "../../punk/sha256.ts";
import { THEMES, THEME_IDS } from "../../../themes/registry.ts";
import { activeTheme, setTheme } from "../../../themes/runtime.ts";

export const uiCommands: CommandDef[] = [
  {
    name: "theme",
    description: "Switch site Zen Garden theme or terminal phosphor palette",
    man: {
      name: "theme - switch site design theme (persisted) or terminal phosphor palette",
      synopsis: "theme [list | <site-theme> | <terminal-palette>]",
      desc: `Switches the active ${SITE.domain} CSS Zen Garden theme and persists it to localStorage, or switches the terminal phosphor palette.`,
      examples: [
        "theme list",
        "theme win95",
        "theme bauhaus",
        "theme mix",
        "theme amber",
      ],
    },
    execute: (args, ctx) => {
      const lang = ctx?.vfs?.lang === "en" ? "en" : "tr";
      const chosen = (args[0] || "").toLowerCase();
      const palettes = [
        "cyberpunk",
        "amber",
        "matrix",
        "apple-ii",
        "synthwave",
        "dracula",
        "monokai",
        "solarized-dark",
        "nord",
        "monochrome",
      ];

      if (!chosen || chosen === "list") {
        const current = typeof document !== "undefined" ? activeTheme() : THEME_IDS[0];
        const rows = THEMES.map(
          (t) =>
            `<div>${t.id === current ? "*" : " "} <strong>${escapeHtml(t.id)}</strong> — ${escapeHtml(t.label[lang])}</div>`,
        ).join("");
        return {
          html: `<div class="term-info"><div>Site themes (active: <strong>${escapeHtml(current)}</strong>):</div>${rows}<div style="margin-top:6px;opacity:.75">Usage: theme &lt;id&gt; · Terminal palettes: ${palettes.join(", ")}</div></div>`,
          exitCode: 0,
        };
      }

      if ((THEME_IDS as readonly string[]).includes(chosen)) {
        if (typeof window !== "undefined") {
          setTheme(chosen, { persist: true });
        }
        return {
          html: `<div class="term-ok">Site theme switched to <strong>${escapeHtml(chosen)}</strong> (saved).</div>`,
          exitCode: 0,
        };
      }

      if (palettes.includes(chosen)) {
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("terminal-set-theme", { detail: { theme: chosen } }),
          );
        }
        return {
          html: `<div class="term-ok">Terminal palette switched to <strong>${escapeHtml(chosen)}</strong>.</div>`,
          exitCode: 0,
        };
      }

      return {
        error: `Unknown theme "${chosen}". Run "theme list" to see available themes.`,
        exitCode: 1,
      };
    },
  },
  {
    name: "glitch",
    description: "Trigger analog CRT EMP interference and scanline tear glitch",
    man: {
      name: "glitch - simulate analog CRT EMP distortion and scanline jitter",
      synopsis: "glitch [durationMs]",
      desc: "Simulate electronic signal interference, chromatic aberration displacement, and horizontal sync drift.",
      examples: ["glitch", "glitch 1000"],
    },
    execute: (args) => {
      const parsed = parseCliArgs(args);
      const duration = parseInt(parsed.positional[0] || "600", 10);
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("terminal-glitch", { detail: { duration } }),
        );
      }
      terminalSound.playGlitch();
      return {
        html: `<div class="text-[#ff2a85] font-mono text-xs font-bold animate-pulse">⚡ EMP SIGNAL INTERFERENCE DETECTED (${duration}ms)</div>`,
        exitCode: 0,
      };
    },
  },
  {
    name: "crt",
    description: "Toggle retro CRT monitor scanlines & bloom shader",
    man: {
      name: "crt - toggle retro CRT monitor scanlines & bloom",
      synopsis: "crt [on|off|toggle]",
      desc: "Enable or disable retro cathode-ray tube raster scanlines and phosphor bloom.",
      examples: ["crt on", "crt off", "crt toggle"],
    },
    execute: (args) => {
      const mode = (args[0] || "toggle").toLowerCase();
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("terminal-toggle-crt", { detail: { mode } }),
        );
      }
      return {
        html: `<div class="text-[#00f0ff] font-mono text-xs">📺 CRT Raster Scanline Mode Toggled.</div>`,
        exitCode: 0,
      };
    },
  },
  {
    name: "sound",
    description:
      "Toggle and configure procedural mechanical switch audio clicks and chimes",
    man: {
      name: "sound - configure WebAudio mechanical switch sound effects",
      synopsis: "sound [on|off|toggle|switch <preset>|test]",
      desc: "Configure keyboard mechanical switch acoustics, terminal bell, and audio feedback. Available presets: default, ibm-model-m, cherry-blue, sci-fi-relay, cyberdeck.",
      examples: [
        "sound on",
        "sound switch ibm-model-m",
        "sound switch sci-fi-relay",
        "sound switch cyberdeck",
        "sound test",
      ],
    },
    execute: (args, ctx) => {
      const lang = ctx?.vfs?.lang || "tr";
      const i18n = getTerminalI18n(lang);
      const parsed = parseCliArgs(args, {
        subcommands: [
          "switch",
          "profile",
          "preset",
          "test",
          "on",
          "off",
          "toggle",
        ],
      });

      const sub = parsed.subcommand || (args[0] || "toggle").toLowerCase();
      if (sub === "switch" || sub === "profile" || sub === "preset") {
        const preset = (
          parsed.positional[0] ||
          args[1] ||
          ""
        ).toLowerCase() as any;
        const valid = [
          "default",
          "ibm-model-m",
          "cherry-blue",
          "sci-fi-relay",
          "cyberdeck",
        ];
        if (valid.includes(preset)) {
          terminalSound.setSwitchProfile(preset);
          terminalSound.playKeyClick(true);
          return {
            html: `<div class="text-[#00f0ff] font-mono text-xs">⌨️ Mechanical Switch Acoustic Profile set to: <strong class="text-[#ffe600]">${preset}</strong> (Persisted)</div>`,
            exitCode: 0,
          };
        }
        return {
          error: i18n.usages.sound,
          exitCode: 1,
        };
      }

      if (sub === "test") {
        terminalSound.playKeyClick(false);
        setTimeout(() => terminalSound.playKeyClick(true), 120);
        setTimeout(() => terminalSound.playTerminalBell(false), 240);
        return {
          html: `<div class="text-[#00f0ff] font-mono text-xs">🔔 Sound test executed (Click + Enter + Bell) with profile: <strong class="text-[#ffe600]">${terminalSound.switchProfile}</strong></div>`,
          exitCode: 0,
        };
      }

      let newState = false;
      if (sub === "on" || sub === "1")
        newState = terminalSound.setEnabled(true);
      else if (sub === "off" || sub === "0")
        newState = terminalSound.setEnabled(false);
      else newState = terminalSound.toggle();

      return {
        html: `<div class="text-[#00f0ff] font-mono text-xs">🔊 Terminal WebAudio Sound: <strong class="${newState ? "text-green-400" : "text-red-400"}">${newState ? "ENABLED" : "MUTED"}</strong> | Profile: <span class="text-[#ffe600]">${terminalSound.switchProfile}</span></div>`,
        exitCode: 0,
      };
    },
  },
  {
    name: "ambient",
    description:
      "Generative WebAudio cybernetic soundscapes and ambient synthesizer",
    man: {
      name: "ambient - generative cybernetic ambient soundscape engine",
      synopsis: "ambient <drone|rain|engine|off|volume <0-100>|status>",
      desc: "Controls procedural zero-asset real-time WebAudio background soundscapes. Features sub-bass Sprawl drone, cyberpunk rain tape-hiss, and warp engine hum.",
      examples: [
        "ambient drone",
        "ambient rain",
        "ambient engine",
        "ambient volume 40",
        "ambient off",
        "ambient status",
      ],
    },
    execute: (args, ctx) => {
      const lang = ctx?.vfs?.lang || "tr";
      const i18n = getTerminalI18n(lang);
      const parsed = parseCliArgs(args, {
        subcommands: [
          "volume",
          "vol",
          "drone",
          "rain",
          "engine",
          "off",
          "status",
        ],
        valueFlags: ["-v", "--volume"],
      });

      const mode = parsed.subcommand || (args[0] || "status").toLowerCase();
      if (
        mode === "volume" ||
        mode === "vol" ||
        parsed.values["--volume"] ||
        parsed.values["-v"]
      ) {
        const valStr =
          parsed.values["--volume"] ||
          parsed.values["-v"] ||
          parsed.positional[0] ||
          args[1] ||
          "25";
        const val = parseInt(valStr, 10);
        if (isNaN(val) || val < 0 || val > 100) {
          return { error: i18n.usages.ambient, exitCode: 1 };
        }
        const updated = terminalSound.setAmbientVolume(val);
        return {
          html: `<div class="text-[#00f0ff] font-mono text-xs">🎚️ Ambient Soundscape Volume: <strong class="text-[#ffe600]">${updated}%</strong></div>`,
          exitCode: 0,
        };
      }

      if (
        mode === "drone" ||
        mode === "rain" ||
        mode === "engine" ||
        mode === "off"
      ) {
        const active = terminalSound.setAmbient(mode);
        const desc =
          mode === "drone"
            ? "Deep Sprawl Sub-Bass Generative Drone (55Hz dual detuned saw/sine with resonant LFO lowpass)"
            : mode === "rain"
              ? "Cyberpunk Rain & Brownian Analog Tape Hiss (Bandpass filtered noise)"
              : mode === "engine"
                ? "Starship Warp Reactor Hum (Harmonic triangle with tremolo lowpass)"
                : "Ambient Soundscape Disabled";

        return {
          html: `<div class="text-[#00f0ff] font-mono text-xs">🌌 Ambient Soundscape: <strong class="text-[#ffe600]">${active.toUpperCase()}</strong> at <span class="text-[#10b981]">${terminalSound.volume}%</span> volume.<br/><span class="text-neutral-400 text-[11px]">${desc}</span></div>`,
          exitCode: 0,
        };
      }

      return {
        html: `<div class="p-3 bg-neutral-900 border border-neutral-700 text-neutral-200 font-mono text-xs space-y-1.5">
  <div class="text-[#ffe600] font-bold">🌌 PROCEDURAL AMBIENT SOUNDSCAPE ENGINE</div>
  <div>Active Atmosphere: <strong class="text-[#00f0ff]">${terminalSound.ambientType.toUpperCase()}</strong> | Volume: <strong class="text-[#10b981]">${terminalSound.volume}%</strong></div>
  <div class="text-neutral-400 text-[11px] pt-1 border-t border-neutral-800">
    Available atmospheres: <code class="text-white">ambient drone</code>, <code class="text-white">ambient rain</code>, <code class="text-white">ambient engine</code>, <code class="text-white">ambient off</code><br/>
    Adjust volume: <code class="text-white">ambient volume &lt;0-100&gt;</code>
  </div>
</div>`,
        exitCode: 0,
      };
    },
  },
  {
    name: "fullscreen",
    description: "Toggle full-window terminal view",
    man: {
      name: "fullscreen - toggle full-window terminal view",
      synopsis: "fullscreen",
      desc: "Expand the Quake terminal to occupy the entire browser viewport.",
      examples: ["fullscreen"],
    },
    execute: () => {
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("toggle-terminal-fullscreen"));
      }
      return {
        html: `<div class="text-[#ffe600] font-mono text-xs">⛶ Terminal Viewport Mode Toggled.</div>`,
        exitCode: 0,
      };
    },
  },
  {
    name: "lang",
    aliases: ["dil"],
    description: "Switch terminal and VFS locale (tr/en)",
    man: {
      name: "lang - switch terminal and VFS locale",
      synopsis: "lang <tr|en>",
      desc: "Switch active terminal UI, virtual file system, and browser page between Turkish and English.",
      examples: ["lang tr", "lang en"],
    },
    execute: (args, ctx) => {
      const lang = ctx?.vfs?.lang || "tr";
      const i18n = getTerminalI18n(lang);
      const parsed = parseCliArgs(args);
      const targetLang = (parsed.positional[0] || "").toLowerCase();
      if (targetLang === "tr") {
        ctx.vfs.setLanguage("tr");
        if (ctx?.env) ctx.env.LANG = "tr_TR.UTF-8";
        if (typeof document !== "undefined")
          document.documentElement.lang = "tr";
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("terminal-lang-updated", {
              detail: { lang: "tr" },
            }),
          );
        }
        return {
          html: '<div class="text-[#ffe600] font-bold">⚡ Terminal dili TÜRKÇE (TR) olarak güncellendi. Sanal dosya sistemi senkronize edildi.</div>',
          exitCode: 0,
        };
      } else if (targetLang === "en") {
        ctx.vfs.setLanguage("en");
        if (ctx?.env) ctx.env.LANG = "en_US.UTF-8";
        if (typeof document !== "undefined")
          document.documentElement.lang = "en";
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("terminal-lang-updated", {
              detail: { lang: "en" },
            }),
          );
        }
        return {
          html: '<div class="text-[#00f0ff] font-bold">⚡ Terminal language set to ENGLISH (EN). Virtual file system synchronized.</div>',
          exitCode: 0,
        };
      }
      return {
        html: `<div class="text-xs font-mono text-neutral-300">${i18n.usages.lang}</div>`,
        exitCode: 0,
      };
    },
  },
  {
    name: "goto",
    description: "Navigate browser immediately to internal URL route",
    man: {
      name: "goto - navigate browser to specific URL route",
      synopsis: "goto <route>",
      desc: `Instruct browser to navigate immediately to any route on ${SITE.domain}.`,
      examples: [
        "goto /viblog",
        "goto /sandboxes/boids",
        "goto /discussions",
        "goto /agents",
      ],
    },
    execute: (args, ctx) => {
      const lang = ctx?.vfs?.lang || "tr";
      const i18n = getTerminalI18n(lang);
      const parsed = parseCliArgs(args);
      let dest = (parsed.positional[0] || "").trim();
      if (!dest) return { error: i18n.usages.goto, exitCode: 1 };
      // Reject external navigation. "//host" is protocol-relative, and a backslash
      // ("//host", "\\host") is normalized to "/" by browsers, so both must be refused:
      // a backslash would otherwise smuggle an external host past the "//" check.
      if (
        dest.includes("://") ||
        dest.includes("\\") ||
        dest.startsWith("//")
      ) {
        return {
          error:
            lang === "tr"
              ? "goto: harici protokollere izin verilmez. Dahili rotaları kullanın (örn: goto /viblog)"
              : "goto: external protocols not allowed. Use internal routes (e.g. goto /viblog)",
          exitCode: 1,
        };
      }
      if (!dest.startsWith("/")) dest = "/" + dest;
      const splitIdx = dest.search(/[?#]/);
      dest =
        splitIdx === -1
          ? dest.toLowerCase()
          : dest.slice(0, splitIdx).toLowerCase() + dest.slice(splitIdx);

      if (typeof window !== "undefined") {
        setTimeout(() => {
          // `dest` is validated above to be a same-origin absolute path: it must begin
          // with "/", and "://", "\\" and a leading "//" are all rejected, so no
          // external host or scheme can survive. Same-origin navigation only.
          // pi-lens-ignore: no-open-redirect, no-open-redirect-js, ts-open-redirect
          window.location.href = dest;
        }, 300);
      }
      return {
        html: `<div class="text-[#10b981] font-mono text-xs">[&gt;] Navigating to <strong class="underline">${escapeHtml(dest)}</strong>...</div>`,
        rawText: dest,
        exitCode: 0,
      };
    },
  },
  {
    name: "whoami",
    description:
      "Display effective user identity, lore credentials, and signature quote",
    man: {
      name: "whoami - print effective user identity and lore credentials",
      synopsis: "whoami",
      desc: "Print the active operative identity, universe affiliation, quote, equipped gear, cyberdeck clearance, and neural-link parameters.",
      examples: ["whoami", "identity", "inventory", "id", "who"],
    },
    execute: (_, ctx) => {
      const user = ctx?.env?.USER || "anonymous";
      const alias = ctx?.env?.ALIAS || "Cyber-Drifter";
      const token = ctx?.env?.TOKEN || "VOID-0xDE-AD77";
      const host = ctx?.env?.HOSTNAME || DEFAULT_HOSTNAME;
      const uid = ctx?.env?.UID || "1337";
      const gid = ctx?.env?.GID || "1337";
      const group = ctx?.env?.GROUP || "netrunners";
      const groups = ctx?.env?.GROUPS || "netrunners,cypherpunks";
      const neuralLink =
        ctx?.env?.NEURAL_LINK || "tty/neural-link-0 (Cortex Sub-Mesh)";
      const specialty = ctx?.env?.SPECIALTY || "Military-Grade ICE Penetration";
      const isRoot =
        typeof localStorage !== "undefined" &&
        localStorage.getItem(RABBITHOLE_STORAGE_KEYS.RABBITHOLE_CLEARED) ===
          "true";
      const clearance = isRoot
        ? "[ROOT CLEARANCE]"
        : ctx?.env?.CLEARANCE || "[NETRUNNER CLASS-3]";
      const universe = ctx?.env?.UNIVERSE || "Sci-Fi";
      const homeworld = ctx?.env?.HOMEWORLD || "Subterranean Sector";
      const threatRating =
        ctx?.env?.THREAT_RATING || "Class-3 Active Netrunner";
      const quote =
        ctx?.env?.QUOTE || "In the neon rain, all code returns to silence.";
      const rawInv = ctx?.env?.INVENTORY || "Cyberdeck, Optic Trodes";
      const invItems = rawInv
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const sessionFp = formatFingerprint(
        sha256SyncHex(`${user}:${token}:${host}`),
      );

      const html = `
<div class="p-3.5 bg-black border-2 border-[#00f0ff] text-neutral-200 font-mono text-xs space-y-2.5 my-1 shadow-[0_0_20px_rgba(0,240,255,0.18)] select-text">
  <div class="flex items-center justify-between border-b border-neutral-800 pb-2">
    <div class="flex items-center space-x-2">
      <span class="text-xs text-[#d7ff00] font-black select-none">[ID]</span>
      <span class="font-black text-sm text-[#00f0ff] uppercase tracking-wide">${escapeHtml(user)}</span>
      <span class="text-[11px] text-neutral-400">// ${escapeHtml(alias)}</span>
    </div>
    <div class="flex items-center space-x-1.5">
      <span class="text-[10px] bg-neutral-900 text-[#10b981] border border-neutral-700 px-1.5 py-0.5 font-bold uppercase">${escapeHtml(universe)}</span>
      <span class="text-[10px] ${isRoot ? "bg-[#d7ff00] text-black" : "bg-neutral-900 text-[#d7ff00] border border-[#d7ff00]/40"} px-2 py-0.5 font-bold uppercase">${escapeHtml(clearance)}</span>
    </div>
  </div>

  <div class="p-2 bg-neutral-950/80 border-l-2 border-[#d7ff00] text-neutral-300 italic text-[11px] font-mono leading-relaxed">
    "${escapeHtml(quote)}"
  </div>

  <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-[11px] text-neutral-300 pt-0.5">
    <div><span class="text-neutral-500">Crypto Token:</span> <span class="text-[#ff1e42] font-bold font-mono">${escapeHtml(token)}</span></div>
    <div><span class="text-neutral-500">Identity:</span> <span class="text-white">uid=${escapeHtml(uid)}(${escapeHtml(user)}) gid=${escapeHtml(gid)}(${escapeHtml(group)})</span></div>
    <div class="sm:col-span-2"><span class="text-neutral-500">Session SHA-256:</span> <span class="text-[#d7ff00] font-bold font-mono">${escapeHtml(sessionFp)}</span></div>
    <div><span class="text-neutral-500">Homeworld:</span> <span class="text-neutral-200">${escapeHtml(homeworld)}</span></div>
    <div><span class="text-neutral-500">Grid Node:</span> <span class="text-white">${escapeHtml(host)}</span></div>
    <div><span class="text-neutral-500">Neural Link:</span> <span class="text-[#d7ff00]">${escapeHtml(neuralLink)}</span></div>
    <div><span class="text-neutral-500">Threat Rating:</span> <span class="text-[#00f0ff] font-semibold">${escapeHtml(threatRating)}</span></div>
    <div><span class="text-neutral-500">Specialty:</span> <span class="text-neutral-300">${escapeHtml(specialty)}</span></div>
    <div><span class="text-neutral-500">Security Groups:</span> <span class="text-[#00f0ff]">${escapeHtml(groups)}</span></div>
  </div>

  <div class="border-t border-neutral-900 pt-2 space-y-1">
    <div class="text-[10px] text-neutral-500 font-bold uppercase">Equipped Inventory:</div>
    <div class="flex flex-wrap gap-1.5">
      ${invItems.map((item) => `<span class="px-2 py-0.5 bg-neutral-900 border border-neutral-700 text-neutral-200 text-[10px] flex items-center space-x-1 font-mono"><span>[*]</span><span>${escapeHtml(item)}</span></span>`).join("")}
    </div>
  </div>
</div>`;
      return {
        html,
        rawText: `[${universe}] ${user} [${token}] FP:${sessionFp} - ${alias}`,
        exitCode: 0,
      };
    },
  },
  {
    name: "identity",
    aliases: ["token", "reroll-identity"],
    description:
      "Manage, switch, or reroll multiverse lore persona and credentials",
    man: {
      name: "identity - manage user lore credentials, tokens, and multiverse personas",
      synopsis:
        "identity [set <name>] [--reroll [universe]] [--list [universe]] [--export]",
      desc: "Inspect active lore credentials, switch directly to any persona (e.g. 'identity set darth-vader'), list all operatives, or reroll across Star Wars, Dune, Warhammer 40k, Lord of the Rings, Neuromancer, Philip K. Dick, The Matrix, Cyberpunk 2077, Hitchhiker's Guide, Foundation, Ghost in the Shell, 2001 Space Odyssey, The Culture, Elden Ring, Dark Souls, Solaris, Snow Crash, and Hyperion.",
      examples: [
        "identity",
        "identity set darth-vader",
        "identity luke-skywalker",
        "identity --reroll Star Wars",
        "identity --list Star Wars",
        "identity --export",
      ],
    },
    execute: (args, ctx) => {
      const lang = ctx?.vfs?.lang || "tr";
      const i18n = getTerminalI18n(lang);
      const parsed = parseCliArgs(args, {
        subcommands: ["list", "ls", "set", "reroll", "roll", "export"],
        booleanFlags: ["--list", "-l", "--reroll", "-r", "--export", "-e"],
      });

      const isExport =
        parsed.subcommand === "export" ||
        parsed.flags["--export"] ||
        parsed.flags["-e"];
      const isList =
        parsed.subcommand === "list" ||
        parsed.subcommand === "ls" ||
        parsed.flags["--list"] ||
        parsed.flags["-l"];
      const isReroll =
        parsed.subcommand === "reroll" ||
        parsed.subcommand === "roll" ||
        parsed.flags["--reroll"] ||
        parsed.flags["-r"];
      const isSet =
        parsed.subcommand === "set" ||
        (parsed.positional.length > 0 && !isList && !isReroll && !isExport);

      function syncEnv(ident: SciFiIdentity) {
        if (ctx?.env) {
          ctx.env.USER = ident.username;
          ctx.env.LOGNAME = ident.username;
          ctx.env.HOSTNAME = ident.hostname;
          ctx.env.TOKEN = ident.token;
          ctx.env.ALIAS = ident.alias;
          ctx.env.UID = String(ident.uid);
          ctx.env.GID = String(ident.gid);
          ctx.env.GROUP = ident.group;
          ctx.env.GROUPS = ident.groups.join(",");
          ctx.env.NEURAL_LINK = ident.neuralLink;
          ctx.env.SPECIALTY = ident.specialty;
          ctx.env.CLEARANCE = ident.clearanceLevel;
          ctx.env.UNIVERSE = ident.universe;
          ctx.env.UNIVERSE_ICON = ident.universeIcon;
          ctx.env.QUOTE = ident.quote;
          ctx.env.INVENTORY = ident.inventory.join(", ");
          ctx.env.THREAT_RATING = ident.threatRating;
          ctx.env.HOMEWORLD = ident.homeworld;
        }
        if (
          typeof window !== "undefined" &&
          typeof window.dispatchEvent === "function"
        ) {
          window.dispatchEvent(
            new CustomEvent("terminal-identity-updated", { detail: ident }),
          );
        }
      }

      if (isExport) {
        const payload = {
          USER: ctx?.env?.USER || "anonymous",
          TOKEN: ctx?.env?.TOKEN || "",
          ALIAS: ctx?.env?.ALIAS || "",
          UNIVERSE: ctx?.env?.UNIVERSE || "",
          HOSTNAME: ctx?.env?.HOSTNAME || "",
          UID: ctx?.env?.UID || "",
          GID: ctx?.env?.GID || "",
          GROUP: ctx?.env?.GROUP || "",
          NEURAL_LINK: ctx?.env?.NEURAL_LINK || "",
          HOMEWORLD: ctx?.env?.HOMEWORLD || "",
          THREAT_RATING: ctx?.env?.THREAT_RATING || "",
          INVENTORY: ctx?.env?.INVENTORY || "",
          QUOTE: ctx?.env?.QUOTE || "",
        };
        const jsonStr = JSON.stringify(payload, null, 2);
        return {
          html: `<div class="p-3 bg-black border border-neutral-800 font-mono text-xs select-text whitespace-pre text-[#00f0ff]">${escapeHtml(jsonStr)}</div>`,
          rawText: jsonStr,
          exitCode: 0,
        };
      }

      if (isList) {
        const filterArg = parsed.positional.join(" ").trim();
        let pool = SCI_FI_IDENTITIES;
        if (filterArg) {
          const q = filterArg.toLowerCase();
          pool = SCI_FI_IDENTITIES.filter(
            (i) =>
              i.universe.toLowerCase().includes(q) ||
              i.username.toLowerCase().includes(q) ||
              i.alias.toLowerCase().includes(q),
          );
        }

        const rows = pool
          .map((id, idx) => {
            return `<div class="p-2 border-b border-neutral-900 flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-1 hover:bg-neutral-950">
            <div>
              <span class="mr-1.5 select-none">${id.universeIcon}</span>
              <span class="text-[#00f0ff] font-bold">#${idx + 1} ${escapeHtml(id.username)}</span>
              <span class="text-neutral-400 text-[11px]"> // ${escapeHtml(id.alias)}</span>
            </div>
            <div class="flex items-center space-x-2 text-[10px]">
              <span class="text-[#10b981] font-bold">[${escapeHtml(id.universe)}]</span>
              <span class="text-[#ffe600] font-mono">${escapeHtml(id.token)}</span>
              <span class="text-neutral-500 font-mono">uid:${id.uid}</span>
              <span class="text-[#ff2a85]">${escapeHtml(id.group)}</span>
            </div>
          </div>`;
          })
          .join("");

        return {
          html: `<div class="p-3 bg-black border border-neutral-800 font-mono text-xs space-y-2 select-text">
            <div class="text-[#ffe600] font-bold border-b border-neutral-800 pb-1.5 flex items-center justify-between">
              <span>MULTIVERSE OPERATIVES REGISTRY (${pool.length} ENTRIES${filterArg ? ` FILTERED: "${escapeHtml(filterArg)}"` : ""})</span>
              <span class="text-neutral-500 text-[10px]">Type 'identity set &lt;name&gt;' to switch</span>
            </div>
            <div class="max-h-80 overflow-y-auto space-y-0.5">${rows || '<div class="text-neutral-500 p-2">No matching operatives found.</div>'}</div>
          </div>`,
          rawText: pool
            .map(
              (i) => `[${i.universe}] ${i.username} (${i.token}) - ${i.alias}`,
            )
            .join("\n"),
          exitCode: 0,
        };
      }

      if (isSet) {
        const targetName = parsed.positional.join(" ").trim();
        if (!targetName) {
          return { error: i18n.usages.identity, exitCode: 1 };
        }
        const target = setUserIdentityByName(targetName);
        if (!target) {
          return {
            error:
              lang === "tr"
                ? `'${targetName}' isimli ajan bulunamadı. Tüm personayı görmek için 'identity --list' yazın.`
                : `Operative '${targetName}' not found. Run 'identity --list' to browse all personas.`,
            exitCode: 1,
          };
        }
        syncEnv(target);

        return {
          html: `<div class="p-3 bg-black border-2 border-[#10b981] text-neutral-200 font-mono text-xs space-y-2 select-text shadow-[0_0_15px_rgba(16,185,129,0.25)]">
            <div class="text-[#10b981] font-bold flex items-center space-x-1.5">
              <span>${target.universeIcon}</span>
              <span>PERSONA ENGAGED // [${escapeHtml(target.universe)}]</span>
            </div>
            <div class="text-neutral-300">
              User: <strong class="text-[#00f0ff]">${escapeHtml(target.username)}</strong> (UID: ${target.uid}) | Node: <strong class="text-white">${escapeHtml(target.hostname)}</strong>
            </div>
            <div class="text-neutral-400 text-[11px] italic">"${escapeHtml(target.quote)}"</div>
            <div class="text-[10px] text-neutral-500 font-mono">Token: <span class="text-[#ff2a85] font-bold">${escapeHtml(target.token)}</span></div>
          </div>`,
          rawText: `Identity switched to [${target.universe}] ${target.username} (${target.token})`,
          exitCode: 0,
        };
      }

      if (isReroll) {
        const universeFilter = parsed.positional.join(" ").trim();
        const newIdent = rerollUserIdentity(universeFilter);
        syncEnv(newIdent);

        return {
          html: `<div class="p-3 bg-black border-2 border-[#ffe600] text-neutral-200 font-mono text-xs space-y-1.5 select-text shadow-[0_0_20px_rgba(255,230,0,0.2)] animate-pulse">
            <div class="text-[#ffe600] font-bold flex items-center space-x-1.5">
              <span>${newIdent.universeIcon}</span>
              <span>⚡ NEURAL IDENTITY RE-ASSIGNED // [${escapeHtml(newIdent.universe)}]</span>
            </div>
            <div>New Handle: <strong class="text-[#00f0ff]">${escapeHtml(newIdent.username)}</strong> (UID: ${newIdent.uid})</div>
            <div>Lore Persona: <strong class="text-white">${escapeHtml(newIdent.alias)}</strong></div>
            <div class="text-neutral-300 italic text-[11px]">"${escapeHtml(newIdent.quote)}"</div>
            <div>Cryptographic Token: <strong class="text-[#ff2a85] font-mono">${escapeHtml(newIdent.token)}</strong></div>
            <div>Grid Node: <strong class="text-neutral-300">${escapeHtml(newIdent.hostname)}</strong></div>
          </div>`,
          rawText: `Identity rerolled: [${newIdent.universe}] ${newIdent.username} (${newIdent.token})`,
          exitCode: 0,
        };
      }

      // Default inspect view
      const user = ctx?.env?.USER || "anonymous";
      const alias = ctx?.env?.ALIAS || "Cyber-Drifter";
      const token = ctx?.env?.TOKEN || "VOID-0xDE-AD77";
      const host = ctx?.env?.HOSTNAME || DEFAULT_HOSTNAME;
      const uid = ctx?.env?.UID || "1337";
      const gid = ctx?.env?.GID || "1337";
      const group = ctx?.env?.GROUP || "netrunners";
      const groups = ctx?.env?.GROUPS || "netrunners,cypherpunks";
      const neuralLink =
        ctx?.env?.NEURAL_LINK || "tty/neural-link-0 (Cortex Sub-Mesh)";
      const specialty = ctx?.env?.SPECIALTY || "Military-Grade ICE Penetration";
      const clearance = ctx?.env?.CLEARANCE || "⚡ [NETRUNNER CLASS-3]";
      const universe = ctx?.env?.UNIVERSE || "Sci-Fi";
      const universeIcon = ctx?.env?.UNIVERSE_ICON || "⚡";
      const homeworld = ctx?.env?.HOMEWORLD || "Subterranean Sector";
      const threatRating =
        ctx?.env?.THREAT_RATING || "Class-3 Active Netrunner";
      const quote =
        ctx?.env?.QUOTE || "In the neon rain, all code returns to silence.";
      const rawInv = ctx?.env?.INVENTORY || "Cyberdeck, Optic Trodes";
      const invItems = rawInv
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const html = `
<div class="p-3.5 bg-black border-2 border-[#00f0ff] text-neutral-200 font-mono text-xs space-y-2.5 my-1 shadow-[0_0_20px_rgba(0,240,255,0.2)] select-text">
  <div class="flex items-center justify-between border-b border-neutral-800 pb-2">
    <div class="flex items-center space-x-2">
      <span class="text-base select-none">${universeIcon}</span>
      <span class="font-black text-sm text-[#00f0ff] uppercase tracking-wider">${escapeHtml(user)}</span>
      <span class="text-[11px] text-neutral-400">// ${escapeHtml(alias)}</span>
    </div>
    <div class="flex items-center space-x-2">
      <span class="text-[10px] bg-neutral-900 text-[#10b981] border border-neutral-700 px-1.5 py-0.5 font-bold uppercase">${escapeHtml(universe)}</span>
      <span class="text-[10px] bg-neutral-900 text-[#ffe600] border border-[#ffe600]/40 px-2 py-0.5 font-bold uppercase">${escapeHtml(clearance)}</span>
    </div>
  </div>

  <div class="p-2 bg-neutral-950/80 border-l-2 border-[#ffe600] text-neutral-300 italic text-[11px] font-mono leading-relaxed">
    "${escapeHtml(quote)}"
  </div>

  <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-[11px] text-neutral-300 pt-0.5">
    <div><span class="text-neutral-500">Crypto Token:</span> <span class="text-[#ff2a85] font-bold font-mono">${escapeHtml(token)}</span></div>
    <div><span class="text-neutral-500">Identity:</span> <span class="text-white">uid=${escapeHtml(uid)}(${escapeHtml(user)}) gid=${escapeHtml(gid)}(${escapeHtml(group)})</span></div>
    <div><span class="text-neutral-500">Homeworld:</span> <span class="text-neutral-200">${escapeHtml(homeworld)}</span></div>
    <div><span class="text-neutral-500">Grid Node:</span> <span class="text-white">${escapeHtml(host)}</span></div>
    <div><span class="text-neutral-500">Neural Link:</span> <span class="text-[#ffe600]">${escapeHtml(neuralLink)}</span></div>
    <div><span class="text-neutral-500">Threat Rating:</span> <span class="text-[#00f0ff] font-semibold">${escapeHtml(threatRating)}</span></div>
    <div><span class="text-neutral-500">Specialty:</span> <span class="text-neutral-300">${escapeHtml(specialty)}</span></div>
    <div><span class="text-neutral-500">Security Groups:</span> <span class="text-[#00f0ff]">${escapeHtml(groups)}</span></div>
  </div>

  <div class="border-t border-neutral-900 pt-2 space-y-1">
    <div class="text-[10px] text-neutral-500 font-bold uppercase">Carried Inventory:</div>
    <div class="flex flex-wrap gap-1.5">
      ${invItems.map((item) => `<span class="px-2 py-0.5 bg-neutral-900 border border-neutral-700 text-neutral-200 text-[10px] rounded flex items-center space-x-1 font-mono"><span>📦</span><span>${escapeHtml(item)}</span></span>`).join("")}
    </div>
  </div>

  <div class="border-t border-neutral-900 pt-1.5 flex justify-between text-[10px] text-neutral-500">
    <span>Type 'identity set &lt;name&gt;' to choose</span>
    <span>Type 'identity --reroll' to randomize</span>
    <span>Type 'identity --list' to browse</span>
  </div>
</div>`;

      return {
        html,
        rawText: `[${universe}] ${user} [${token}] - ${alias}`,
        exitCode: 0,
      };
    },
  },
  {
    name: "inventory",
    aliases: ["gear", "equipment", "items"],
    description:
      "Inspect equipped cyberdeck gear, weapons, artifacts, and token",
    man: {
      name: "inventory - inspect character equipment, gear slots, and carried relics",
      synopsis: "inventory",
      desc: "Display an ASCII brutalist view of all items, tools, weapons, and cryptographic tokens carried by the active lore persona.",
      examples: ["inventory", "gear", "items"],
    },
    execute: (_, ctx) => {
      const user = ctx?.env?.USER || "anonymous";
      const alias = ctx?.env?.ALIAS || "Cyber-Drifter";
      const token = ctx?.env?.TOKEN || "VOID-0xDE-AD77";
      const universe = ctx?.env?.UNIVERSE || "Sci-Fi";
      const universeIcon = ctx?.env?.UNIVERSE_ICON || "⚡";
      const rawInv = ctx?.env?.INVENTORY || "Cyberdeck, Optic Trodes";
      const invItems = rawInv
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const rows = invItems
        .map((item, idx) => {
          const slot = String(idx + 1).padStart(2, "0");
          return `
<div class="p-2 bg-neutral-950 border border-neutral-800 rounded flex items-center justify-between font-mono text-xs hover:border-[#00f0ff] transition-colors">
  <div class="flex items-center space-x-2.5">
    <span class="text-neutral-600 font-bold">[SLOT ${slot}]</span>
    <span class="text-neutral-200 font-bold">📦 ${escapeHtml(item)}</span>
  </div>
  <span class="text-[10px] text-[#10b981] font-mono uppercase bg-neutral-900 px-1.5 py-0.5 rounded border border-neutral-700">EQUIPPED</span>
</div>`;
        })
        .join("");

      const html = `
<div class="p-4 bg-black border-2 border-[#ffe600] text-neutral-200 font-mono text-xs space-y-3 select-text shadow-[0_0_20px_rgba(255,230,0,0.15)] my-1">
  <div class="flex items-center justify-between border-b border-neutral-800 pb-2.5">
    <div class="flex items-center space-x-2">
      <span class="text-base select-none">${universeIcon}</span>
      <span class="font-black text-sm text-[#ffe600] uppercase tracking-wide">${escapeHtml(user)} // INVENTORY</span>
      <span class="text-neutral-400 text-[11px]">(${escapeHtml(alias)})</span>
    </div>
    <span class="text-[10px] bg-neutral-900 text-[#00f0ff] border border-neutral-700 px-2 py-0.5 font-bold uppercase font-mono">TOKEN: ${escapeHtml(token)}</span>
  </div>

  <div class="space-y-1.5">
    ${rows}
  </div>

  <div class="border-t border-neutral-800 pt-2 flex flex-col sm:flex-row sm:items-center justify-between text-[10px] text-neutral-500 font-mono gap-1">
    <span>CAPACITY: ${invItems.length} / 16 SLOTS OCCUPIED (WEIGHT: ${(invItems.length * 6.2).toFixed(1)} KG / 80.0 KG)</span>
    <span class="text-[#00f0ff]">UNIVERSE: [${escapeHtml(universe)}]</span>
  </div>
</div>`;

      return {
        html,
        rawText:
          `Inventory for ${user} [${universe}]:\n` +
          invItems.map((it, i) => `[${i + 1}] ${it}`).join("\n"),
        exitCode: 0,
      };
    },
  },
  {
    name: "neofetch",
    aliases: ["fastfetch"],
    description: "CLI system specification information",
    man: {
      name: "neofetch - CLI system information tool",
      synopsis: "neofetch",
      desc: "Display system specifications alongside ASCII brutalist logo.",
      examples: ["neofetch", "fastfetch"],
    },
    execute: () => {
      const html = `
<div class="font-mono text-xs flex flex-col sm:flex-row gap-4 p-3 bg-black border-2 border-neutral-700 text-neutral-200">
  <div class="text-[#d7ff00] font-black leading-none shrink-0 select-none">
    <pre>
  █████████
  █       █
  █ █   █ █   PIRATE PRESS
  █       █   ${SITE.name}
  █████████
    </pre>
  </div>
  <div class="space-y-0.5 text-xs">
    <div><span class="text-[#ff1e42] font-bold">OS:</span> PIRATE-PRESS // Subterranean Shell (0 Trackers)</div>
    <div><span class="text-[#ff1e42] font-bold">Host:</span> ${SITE.domain} Local Browser Engine</div>
    <div><span class="text-[#ff1e42] font-bold">Kernel:</span> Astro Static SSG / WebAudio DSP</div>
    <div><span class="text-[#ff1e42] font-bold">Network:</span> 0 Third-Party Hosts · Airplane-Mode Ready</div>
    <div><span class="text-[#ff1e42] font-bold">Shell:</span> Zsh 5.9 (in-memory VFS)</div>
    <div><span class="text-[#ff1e42] font-bold">Resolution:</span> 60 FPS Locked</div>
    <div><span class="text-[#ff1e42] font-bold">Memory:</span> 0 MB Daemon (Pure Client AST)</div>
  </div>
</div>`;
      return {
        html,
        rawText: "PIRATE-PRESS // Subterranean Shell (0 Trackers)",
        exitCode: 0,
      };
    },
  },
  {
    name: "ping",
    description: "Send simulated ICMP network requests to hosts",
    man: {
      name: "ping - send ICMP ECHO_REQUEST to network hosts",
      synopsis: "ping [-c count] <host>",
      desc: "Send simulated ICMP packets to test network reachability and measure round-trip latency.",
      examples: [`ping ${SITE.domain}`, "ping -c 4 daginikmasa.com"],
    },
    execute: (args) => {
      const parsed = parseCliArgs(args, {
        valueFlags: ["-c", "-W", "-i"],
      });
      const host = parsed.positional[0] || SITE.domain;
      const count = parsed.values["-c"] ? parseInt(parsed.values["-c"], 10) : 4;

      const lines: string[] = [`PING ${host} (1.1.1.1): 56 data bytes`];
      for (let i = 1; i <= Math.min(count, 8); i++) {
        const rtt = (10 + Math.random() * 8).toFixed(2);
        lines.push(
          `64 bytes from 1.1.1.1: icmp_seq=${i} ttl=57 time=${rtt} ms`,
        );
      }
      lines.push(`--- ${host} ping statistics ---`);
      lines.push(
        `${count} packets transmitted, ${count} packets received, 0.0% packet loss`,
      );

      return {
        html: `<div class="text-[#10b981] font-mono text-xs whitespace-pre bg-black p-2 border border-neutral-800">${escapeHtml(lines.join("\n"))}</div>`,
        rawText: lines.join("\n"),
        exitCode: 0,
      };
    },
  },
  {
    name: "curl",
    description: "Inspect HTTP endpoint requests",
    man: {
      name: "curl - transfer a URL",
      synopsis: "curl <url>",
      desc: "Fetch contents from internal routes or simulate external web endpoints.",
      examples: ["curl /viblog", "curl https://daginikmasa.com"],
    },
    execute: (args) => {
      const url = args[0] || "";
      if (!url)
        return {
          error: "curl: try 'curl --help' for more information",
          exitCode: 1,
        };
      const isLocal = url.startsWith("/") || url.includes(SITE.domain);
      if (isLocal) {
        return {
          html: `
<div class="p-3 bg-neutral-950 border border-neutral-700 font-mono text-xs space-y-1.5">
  <div class="text-neutral-400">HTTP/2 200 OK</div>
  <div class="text-neutral-500">server: Cloudflare</div>
  <div class="text-neutral-500">content-type: text/html; charset=utf-8</div>
  <div class="text-[#d7ff00] pt-2 whitespace-pre-wrap">&lt;!DOCTYPE html&gt; &lt;!-- PIRATE-PRESS Static SSG Engine (0 Trackers) --&gt;</div>
</div>`,
          exitCode: 0,
        };
      }
      return {
        html: `
<div class="p-3 bg-neutral-950 border border-neutral-700 font-mono text-xs space-y-1.5">
  <div class="text-neutral-400">HTTP/2 200 OK</div>
  <div class="text-neutral-500">host: ${escapeHtml(url)}</div>
  <div class="text-neutral-200">Response payload: Connection verified. Status 200 OK.</div>
</div>`,
        exitCode: 0,
      };
    },
  },
];
