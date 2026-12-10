import type { CommandDef } from "../types.ts";
import { escapeHtml } from "../ansi.ts";
import { TerminalSessionStore } from "../session.ts";
import { SCI_FI_IDENTITIES, DEFAULT_HOSTNAME } from "../identities.ts";
import { parseCliArgs } from "../parser.ts";
import { getTerminalI18n } from "../i18n.ts";
import { setTerminalDifficulty } from "../difficulty.ts";
import { globalTour } from "../../tour.ts";
import { warnOnce } from "../diagnostics.ts";

export const sysCommands: CommandDef[] = [
  {
    name: "export",
    description: "Set environment variables",
    man: {
      name: "export - set environment variables",
      synopsis: "export [KEY=VAL...]",
      desc: "Set shell environment variables accessible via $KEY expansion.",
      examples: ["export NAME=Yusuf", "export THEME=matrix", "export"],
    },
    execute: (args, ctx) => {
      if (args.length === 0) {
        const list = Object.entries(ctx.env)
          .map(([k, v]) => `export ${k}="${v}"`)
          .join("\n");
        return {
          html: `<div class="text-neutral-300 font-mono text-xs whitespace-pre">${escapeHtml(list)}</div>`,
          rawText: list,
          exitCode: 0,
        };
      }
      const expr = args.join(" ");
      const [k, ...rest] = expr.split("=");
      if (k && rest.length > 0) {
        let val = rest.join("=");
        if (
          (val.startsWith('"') && val.endsWith('"')) ||
          (val.startsWith("'") && val.endsWith("'"))
        ) {
          val = val.slice(1, -1);
        }
        ctx.env[k.trim()] = val;
        return { rawText: `export ${k.trim()}="${val}"`, exitCode: 0 };
      }
      return { error: "export: invalid format, use KEY=VALUE", exitCode: 1 };
    },
  },
  {
    name: "env",
    aliases: ["printenv"],
    description: "Print environment variables",
    man: {
      name: "env / printenv - print environment variables",
      synopsis: "env",
      desc: "Display all defined shell environment variables.",
      examples: ["env", "printenv", "printenv USER"],
    },
    execute: (args, ctx) => {
      const targetVar = args[0];
      if (targetVar) {
        const val = ctx.env[targetVar];
        if (val !== undefined) return { rawText: val, exitCode: 0 };
        return { exitCode: 1 };
      }
      const list = Object.entries(ctx.env)
        .map(([k, v]) => `${k}=${v}`)
        .join("\n");
      return {
        html: `<div class="text-neutral-300 font-mono text-xs whitespace-pre">${escapeHtml(list)}</div>`,
        rawText: list,
        exitCode: 0,
      };
    },
  },
  {
    name: "set",
    description: "Display shell environment variables",
    man: {
      name: "set - display shell environment variables and parameters",
      synopsis: "set",
      desc: "Display the names and values of all defined shell variables in KEY=VAL format.",
      examples: ["set", "set | grep USER"],
    },
    execute: (_, ctx) => {
      const list = Object.entries(ctx.env)
        .map(([k, v]) => `${k}=${v}`)
        .join("\n");
      return {
        html: `<div class="text-neutral-300 font-mono text-xs whitespace-pre">${escapeHtml(list)}</div>`,
        rawText: list,
        exitCode: 0,
      };
    },
  },
  {
    name: "unset",
    description: "Unset shell environment variables",
    man: {
      name: "unset - remove shell environment variables",
      synopsis: "unset <var_name...>",
      desc: "Remove variable definitions from the active shell execution environment.",
      examples: ["unset CUSTOM_KEY", "unset DEBUG"],
    },
    execute: (args, ctx) => {
      if (!args[0])
        return { error: "unset: missing variable name", exitCode: 1 };
      delete ctx.env[args[0]];
      return {
        rawText: getTerminalI18n(ctx?.vfs?.lang || "tr").success.unsetVar(
          args[0],
        ),
        exitCode: 0,
      };
    },
  },
  {
    name: "alias",
    description: "Create or display aliases",
    man: {
      name: "alias - define or display aliases",
      synopsis: "alias [name='command']",
      desc: "Create custom command abbreviations.",
      examples: ["alias ll='ls -la'", "alias cls='clear'", "alias"],
    },
    execute: (args, ctx) => {
      if (args.length === 0) {
        const list = Object.entries(ctx.aliases)
          .map(([k, v]) => `alias ${k}='${v}'`)
          .join("\n");
        return {
          html: `<div class="text-neutral-300 font-mono text-xs whitespace-pre">${escapeHtml(list)}</div>`,
          rawText: list,
          exitCode: 0,
        };
      }
      const expr = args.join(" ");
      const [name, ...cmdParts] = expr.split("=");
      if (name && cmdParts.length > 0) {
        let aliasCmd = cmdParts.join("=");
        if (
          (aliasCmd.startsWith('"') && aliasCmd.endsWith('"')) ||
          (aliasCmd.startsWith("'") && aliasCmd.endsWith("'"))
        ) {
          aliasCmd = aliasCmd.slice(1, -1);
        }
        ctx.aliases[name.trim()] = aliasCmd;
        return { rawText: `alias ${name.trim()}='${aliasCmd}'`, exitCode: 0 };
      }
      return {
        error: "alias: invalid format, use alias name='command'",
        exitCode: 1,
      };
    },
  },
  {
    name: "unalias",
    description: "Remove command alias definitions",
    man: {
      name: "unalias - remove alias definitions",
      synopsis: "unalias <name...>",
      desc: "Remove each NAME from the list of defined aliases.",
      examples: ["unalias ll"],
    },
    execute: (args, ctx) => {
      if (!args[0])
        return { error: "unalias: missing alias name", exitCode: 1 };
      delete ctx.aliases[args[0]];
      return {
        rawText: getTerminalI18n(ctx?.vfs?.lang || "tr").success.unaliased(
          args[0],
        ),
        exitCode: 0,
      };
    },
  },
  {
    name: "which",
    aliases: ["whereis", "type"],
    description: "Locate a command and describe its resolution",
    man: {
      name: "which - locate a command",
      synopsis: "which <command...>",
      desc: "Locate a command and print its resolution type (shell builtin, alias, or executable binary).",
      examples: ["which ls", "which vim", "which ll"],
    },
    execute: (args, ctx) => {
      const query = args[0];
      if (!query) return { error: "which: missing operand", exitCode: 1 };

      if (ctx.aliases[query]) {
        const out = getTerminalI18n(ctx?.vfs?.lang || "tr").success.whichAlias(
          query,
          ctx.aliases[query],
        );
        return {
          html: `<div class="text-neutral-300 font-mono text-xs">${escapeHtml(out)}</div>`,
          rawText: out,
          exitCode: 0,
        };
      }

      // Check if command is registered or in /bin
      const binNode = ctx.vfs.getNode(`/bin/${query}`);
      if (binNode) {
        const out = getTerminalI18n(
          ctx?.vfs?.lang || "tr",
        ).success.whichBuiltin(query);
        return {
          html: `<div class="text-[#00f0ff] font-mono text-xs">${escapeHtml(out)}</div>`,
          rawText: `/bin/${query}`,
          exitCode: 0,
        };
      }

      return {
        error: `which: no ${query} in (${ctx.env.PATH || "/bin"})`,
        exitCode: 1,
      };
    },
  },
  {
    name: "id",
    description: "Print real and effective user and group IDs",
    man: {
      name: "id - print real and effective user and group IDs",
      synopsis: "id [-u] [-g] [-un] [-gn]",
      desc: "Print user and group information for the current user.",
      examples: ["id", "id -u", "id -un"],
    },
    execute: (args, ctx) => {
      const flagStr = args.filter((a) => a.startsWith("-")).join("");
      const isUser = flagStr.includes("u");
      const isGroup = flagStr.includes("g");
      const isName = flagStr.includes("n");
      const user = ctx?.env?.USER || "anonymous";
      const uid = ctx?.env?.UID || "1337";
      const gid = ctx?.env?.GID || "1337";
      const group = ctx?.env?.GROUP || "netrunners";
      const rawGroups = ctx?.env?.GROUPS;
      const groups = rawGroups
        ? rawGroups
            .split(",")
            .map((g, i) => `${i === 0 ? gid : 1000 + i * 100}(${g})`)
            .join(",")
        : `1337(netrunners),777(cypherpunks),2049(replicants),101(matrix-operatives)`;

      if (isUser && isName) return { rawText: user, exitCode: 0 };
      if (isUser) return { rawText: uid, exitCode: 0 };
      if (isGroup && isName) return { rawText: group, exitCode: 0 };
      if (isGroup) return { rawText: gid, exitCode: 0 };

      const idStr = `uid=${uid}(${user}) gid=${gid}(${group}) groups=${groups}`;
      return {
        html: `<div class="text-neutral-200 font-mono text-xs">${escapeHtml(idStr)}</div>`,
        rawText: idStr,
        exitCode: 0,
      };
    },
  },
  {
    name: "uname",
    description: "Print system and kernel architecture information",
    man: {
      name: "uname - print system information",
      synopsis: "uname [-a] [-s] [-r] [-m] [-n]",
      desc: "Print system information such as kernel name, release, machine architecture, and hostname.",
      examples: ["uname -a", "uname -s", "uname -r"],
    },
    execute: (args, ctx) => {
      const isAll = args.includes("-a");
      const isRelease = args.includes("-r");
      const isArch = args.includes("-m");
      const host = ctx?.env?.HOSTNAME || DEFAULT_HOSTNAME;

      let out = "Linux";
      if (isAll)
        out = `Linux ${host} 6.12.0-synthetic-neural #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux`;
      else if (isRelease) out = "6.12.0-synthetic-neural";
      else if (isArch) out = "x86_64";

      return {
        html: `<div class="text-neutral-200 font-mono text-xs">${escapeHtml(out)}</div>`,
        rawText: out,
        exitCode: 0,
      };
    },
  },
  {
    name: "date",
    description: "Print current date and time with format options",
    man: {
      name: "date - print or set the system date and time",
      synopsis: "date [format]",
      desc: "Display the current time in the given format (+%Y-%m-%d, +%H:%M:%S, etc.).",
      examples: ["date", "date +%Y-%m-%d", "date +%s"],
    },
    execute: (args) => {
      const now = new Date();
      const fmt = args[0] || "";
      let out = now.toString();

      if (fmt.startsWith("+")) {
        const spec = fmt.slice(1);
        out = spec
          .replace(/%Y/g, String(now.getFullYear()))
          .replace(/%m/g, String(now.getMonth() + 1).padStart(2, "0"))
          .replace(/%d/g, String(now.getDate()).padStart(2, "0"))
          .replace(/%H/g, String(now.getHours()).padStart(2, "0"))
          .replace(/%M/g, String(now.getMinutes()).padStart(2, "0"))
          .replace(/%S/g, String(now.getSeconds()).padStart(2, "0"))
          .replace(/%s/g, String(Math.floor(now.getTime() / 1000)));
      }

      return {
        html: `<div class="text-neutral-200 font-mono text-xs">${escapeHtml(out)}</div>`,
        rawText: out,
        exitCode: 0,
      };
    },
  },
  {
    name: "uptime",
    description: "Tell how long the system has been running",
    man: {
      name: "uptime - tell how long the system has been running",
      synopsis: "uptime",
      desc: "Tell how long the system has been running, current active users, and load average.",
      examples: ["uptime"],
    },
    execute: () => {
      const out =
        " 08:55:00 up 7 hours, 4 users, load average: 0.08, 0.03, 0.01";
      return {
        html: `<div class="text-neutral-200 font-mono text-xs">${escapeHtml(out)}</div>`,
        rawText: out,
        exitCode: 0,
      };
    },
  },
  {
    name: "who",
    description: "Show who is logged on",
    man: {
      name: "who - show who is logged on",
      synopsis: "who",
      desc: "Print information about users who are currently logged into system virtual terminals.",
      examples: ["who"],
    },
    execute: (_, ctx) => {
      const currentUser = ctx?.env?.USER || "anonymous";
      const host = ctx?.env?.HOSTNAME || DEFAULT_HOSTNAME;
      const others = SCI_FI_IDENTITIES.filter(
        (i) => i.username !== currentUser,
      ).slice(0, 3);
      const rows = [
        {
          user: currentUser,
          tty: "pts/0",
          time: "Aug 25 23:45",
          host: `(${host}.mesh)`,
        },
        ...others.map((o, idx) => ({
          user: o.username,
          tty: `pts/${idx + 1}`,
          time: "Aug 25 22:10",
          host: `(${o.hostname}.mesh)`,
        })),
      ];
      const html = `<div class="text-neutral-200 font-mono text-xs space-y-0.5 select-text">${rows.map((r) => `<div><span class="text-[#00f0ff] font-bold w-36 inline-block">${escapeHtml(r.user)}</span> <span class="text-neutral-400 w-12 inline-block">${r.tty}</span> <span class="text-neutral-500 w-24 inline-block">${r.time}</span> <span class="text-neutral-400">${escapeHtml(r.host)}</span></div>`).join("")}</div>`;
      const rawText = rows
        .map(
          (r) =>
            `${r.user.padEnd(16)} ${r.tty.padEnd(8)} ${r.time.padEnd(16)} ${r.host}`,
        )
        .join("\n");
      return { html, rawText, exitCode: 0 };
    },
  },
  {
    name: "cal",
    description: "Display a calendar",
    man: {
      name: "cal - display a calendar",
      synopsis: "cal",
      desc: "Display a calendar of the current month with current date highlighted.",
      examples: ["cal"],
    },
    execute: () => {
      const now = new Date();
      const monthNames = [
        "January",
        "February",
        "March",
        "April",
        "May",
        "June",
        "July",
        "August",
        "September",
        "October",
        "November",
        "December",
      ];
      const year = now.getFullYear();
      const month = now.getMonth();
      const firstDay = new Date(year, month, 1).getDay();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const today = now.getDate();

      const header = `   ${monthNames[month]} ${year}\nSu Mo Tu We Th Fr Sa\n`;
      let body = "   ".repeat(firstDay);

      for (let d = 1; d <= daysInMonth; d++) {
        const dayStr = String(d).padStart(2, " ");
        if (d === today) {
          body += `<span class="bg-[#00f0ff] text-black font-bold px-0.5">${dayStr}</span> `;
        } else {
          body += `${dayStr} `;
        }
        if ((firstDay + d) % 7 === 0) body += "\n";
      }

      return {
        html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre select-text leading-snug p-2 bg-black border border-neutral-800">${header}${body}</div>`,
        rawText: `${monthNames[month]} ${year}`,
        exitCode: 0,
      };
    },
  },
  {
    name: "top",
    aliases: ["htop"],
    description: "Display Linux processes and system resource usage",
    man: {
      name: "top / htop - display Linux processes",
      synopsis: "top",
      desc: "Display dynamic real-time view of running tasks and CPU core utilization.",
      examples: ["top", "htop"],
    },
    execute: () => {
      const topOutput = `Tasks: 16 total, 2 running, 14 sleeping, 0 stopped, 0 zombie
%Cpu(s):  2.4 us,  0.8 sy,  0.0 ni, 96.8 id,  0.0 wa,  0.0 hi,  0.0 si
MiB Mem :  16384.0 total,  12140.0 free,   3240.0 used,   1004.0 buff/cache

  PID USER          PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND
 4096 anonymous     20   0  128.4M  32.1M  18.4M S   0.8   0.4   0:14.22 astro-engine
 1337 anonymous     20   0   64.2M  16.8M  12.1M S   0.3   0.2   0:04.10 terminal-vfs
 9001 anonymous     20   0   48.0M  12.0M   8.0M R   0.1   0.1   0:00.85 top
 0042 synthetic-ai  20   0  512.0M 128.0M  64.0M S   1.2   1.8   4:20.69 neural-core
    1 root          20   0   18.2M   4.1M   3.2M S   0.0   0.1   0:01.12 systemd`;
      return {
        html: `<div class="text-[#00f0ff] font-mono text-xs whitespace-pre leading-snug p-2 bg-black border border-neutral-800">${escapeHtml(topOutput)}</div>`,
        rawText: topOutput,
        exitCode: 0,
      };
    },
  },
  {
    name: "ps",
    description: "Report process status snapshot",
    man: {
      name: "ps - report process status snapshot",
      synopsis: "ps [aux]",
      desc: "Display information about a selection of the active processes.",
      examples: ["ps", "ps aux"],
    },
    execute: () => {
      const psOutput = `  PID TTY          TIME CMD
 1337 pts/0    00:00:04 zsh
 4096 pts/0    00:00:14 astro
 9001 pts/0    00:00:00 ps`;
      return {
        html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre">${escapeHtml(psOutput)}</div>`,
        rawText: psOutput,
        exitCode: 0,
      };
    },
  },
  {
    name: "sleep",
    description: "Delay execution for specified number of seconds",
    man: {
      name: "sleep - delay for a specified amount of time",
      synopsis: "sleep <seconds>",
      desc: "Pause execution for NUMBER seconds. Can be interrupted with Ctrl+C (SIGINT).",
      examples: ["sleep 2", "sleep 0.5", "echo 1 && sleep 1 && echo 2"],
    },
    execute: async (args, ctx) => {
      const sec = parseFloat(args[0] || "1") || 1;
      const ms = sec * 1000;
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(resolve, ms);
        if (ctx.signal) {
          ctx.signal.addEventListener("abort", () => {
            clearTimeout(timer);
            reject(new Error("Interrupted (SIGINT)"));
          });
        }
      });
      return { rawText: "", exitCode: 0 };
    },
  },
  {
    name: "jobs",
    description: "List active background jobs",
    man: {
      name: "jobs - display status of jobs in the current session",
      synopsis: "jobs",
      desc: "List active background and stopped jobs running in the virtual terminal session.",
      examples: ["jobs"],
    },
    execute: (_, ctx) => ({
      rawText: getTerminalI18n(ctx?.vfs?.lang || "tr").success.noJobs(),
      exitCode: 0,
    }),
  },
  {
    name: "full-reset",
    aliases: ["factory-reset", "reset-all"],
    description:
      "Reset terminal state or complete webpage state to ground zero",
    man: {
      name: "full-reset - reset terminal or webpage state to ground zero",
      synopsis: "full-reset [--full]",
      desc: "Reset the terminal operating system to factory ground zero. With the --full flag, completely purges all browser storage (localStorage, sessionStorage, stickers, sandboxes, themes) and re-hydrates the webpage.",
      examples: ["full-reset", "full-reset --full"],
    },
    execute: (args, ctx) => {
      const isFull = args.includes("--full") || args.includes("-f");

      // 1. Reset Dispatcher & Terminal OS state
      if (ctx.dispatcher && typeof ctx.dispatcher.reset === "function") {
        ctx.dispatcher.reset();
      } else {
        ctx.vfs.reset();
        // No dispatcher: replicate ground zero locally. Identity env keys survive
        // (see IDENTITY_ENV_KEYS in commands.ts); everything else is purged.
        const carried: Record<string, string> = {};
        for (const key of [
          "USER",
          "LOGNAME",
          "HOSTNAME",
          "TOKEN",
          "ALIAS",
          "UID",
          "GID",
          "GROUP",
          "GROUPS",
          "NEURAL_LINK",
          "SPECIALTY",
          "CLEARANCE",
          "UNIVERSE",
          "UNIVERSE_ICON",
          "QUOTE",
          "INVENTORY",
          "THREAT_RATING",
          "HOMEWORLD",
        ]) {
          const val = ctx.env[key];
          if (val !== undefined) carried[key] = val;
        }
        ctx.env = {
          USER: "fusuy",
          HOME: "/home/fusuy",
          SHELL: "/bin/zsh",
          TERM: "xterm-256color",
          LANG: "en_US.UTF-8",
          PATH: "/bin:/usr/bin:/usr/local/bin",
          EDITOR: "vim",
          PAGER: "less",
          HOSTNAME: "workbench",
          ...carried,
        };
        ctx.aliases = {
          ll: "ls -la",
          la: "ls -a",
          cls: "clear",
        };
        // Mirror CommandDispatcher.reset(): difficulty to experienced, tour + CRT cleared.
        setTerminalDifficulty("experienced");
        globalTour.reset();
        if (typeof localStorage !== "undefined") {
          try {
            localStorage.removeItem("yusuf_terminal_crt");
          } catch (err) {
            warnOnce("sys:crt-remove", err, "yusuf_terminal_crt");
          }
        }
      }

      // 2. Clear terminal session store
      TerminalSessionStore.clear();

      // 3. Clear terminal output buffer
      ctx.ctx.clearOutput();

      if (isFull) {
        TerminalSessionStore.purge();
        // 4. Targeted deletion of domain storage keys
        const purgeScopedLocalStorage = () => {
          if (typeof localStorage === "undefined") return;
          const prefixes = ["_sys_", "yusuf_", "fusuy_"];
          const toRemove: string[] = [];
          try {
            if (typeof localStorage.key === "function" && typeof localStorage.length === "number") {
              for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (k && prefixes.some((p) => k.startsWith(p))) {
                  toRemove.push(k);
                }
              }
            } else {
              for (const k of Object.keys(localStorage)) {
                if (prefixes.some((p) => k.startsWith(p))) {
                  toRemove.push(k);
                }
              }
            }
            for (const k of toRemove) {
              localStorage.removeItem(k);
            }
          } catch {
            // ignore storage access errors
          }
        };
        purgeScopedLocalStorage();
        if (typeof sessionStorage !== "undefined") {
          sessionStorage.clear();
        }

        // Clean storage if in browser
        if (typeof window !== "undefined") {
          (window as any).__terminalIsPurged = true;
          window.dispatchEvent(
            new CustomEvent("terminal-set-theme", {
              detail: { theme: "cyberpunk" },
            }),
          );
          setTimeout(() => {
            purgeScopedLocalStorage();
            if (typeof sessionStorage !== "undefined") sessionStorage.clear();
            TerminalSessionStore.clear();
            if (
              typeof window !== "undefined" &&
              window.location &&
              typeof window.location.reload === "function"
            ) {
              window.location.reload();
            }
          }, 700);
        }

        ctx.ctx.appendOutput(`
<div class="p-4 bg-black border-2 border-[#ff2a85] text-neutral-200 font-mono space-y-2 my-2 shadow-[0_0_25px_rgba(255,42,133,0.4)] animate-pulse">
  <div class="text-[#ff2a85] font-black text-sm flex items-center space-x-2">
    <span>⚠️</span>
    <span>// FACTORY PURGE: COMPLETE WEBPAGE STATE ZEROED</span>
  </div>
  <p class="text-xs text-neutral-300">
    All browser storage (<code class="text-[#ffe600]">localStorage</code> & <code class="text-[#00f0ff]">sessionStorage</code>), sandbox presets, and terminal sessions have been eradicated.
  </p>
  <div class="text-[11px] text-[#00f0ff] font-bold">
    Re-hydrating initial layout and reloading environment in 700ms...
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
    },
  },
  {
    name: "nmap",
    aliases: ["netscan", "portscan"],
    description: "Network exploration tool and security / port scanner",
    man: {
      name: "nmap / netscan - network port and neural node scanner",
      synopsis: "nmap [-sV] [-p <port>] [host]",
      desc: "Scans virtual subnet nodes, cyberdeck gateways, and local neural ports to discover open services and service versions.",
      examples: [
        "nmap",
        "nmap localhost",
        "nmap 10.0.42.1",
        "nmap arasaka.net",
        "nmap -p 1337 tyrell.ai",
      ],
    },
    execute: (args) => {
      const target = args.find((a) => !a.startsWith("-")) || "127.0.0.1";
      const isVerbose = args.includes("-v") || args.includes("-sV");

      const simulatedHosts: Record<
        string,
        {
          ip: string;
          name: string;
          latency: string;
          ports: Array<{
            port: string;
            proto: string;
            state: string;
            service: string;
            ver: string;
          }>;
        }
      > = {
        "127.0.0.1": {
          ip: "127.0.0.1",
          name: "localhost (Pirate Press Local Node)",
          latency: "0.04ms",
          ports: [
            {
              port: "80",
              proto: "tcp",
              state: "open",
              service: "http",
              ver: "Astro 5.0 SSR (Bun 1.3)",
            },
            {
              port: "443",
              proto: "tcp",
              state: "open",
              service: "https",
              ver: "TLSv1.3 Quantum-Resistant",
            },
            {
              port: "1337",
              proto: "tcp",
              state: "open",
              service: "ice-socket",
              ver: "Sprawl Cyberdeck Cortex v2.4",
            },
            {
              port: "4321",
              proto: "tcp",
              state: "open",
              service: "astro-dev",
              ver: "Vite HMR Dev Bridge",
            },
            {
              port: "9000",
              proto: "tcp",
              state: "open",
              service: "webaudio-dsp",
              ver: "Zero-Jank WebAudio Synth v4",
            },
          ],
        },
        "10.0.42.1": {
          ip: "10.0.42.1",
          name: "arasaka-orbital-subnet.net",
          latency: "24.2ms",
          ports: [
            {
              port: "22",
              proto: "tcp",
              state: "open",
              service: "ssh",
              ver: "OpenSSH 9.8p1 (Mikoshi Secure)",
            },
            {
              port: "443",
              proto: "tcp",
              state: "open",
              service: "https",
              ver: "Arasaka Corporate Mainframe",
            },
            {
              port: "1337",
              proto: "tcp",
              state: "filtered",
              service: "black-ice",
              ver: "Soulkiller Daemon v7.1",
            },
            {
              port: "8080",
              proto: "tcp",
              state: "open",
              service: "matrix-proxy",
              ver: "Night City Netwatch Gateway",
            },
          ],
        },
        "tyrell.ai": {
          ip: "172.16.88.4",
          name: "tyrell-nexus-core.corp",
          latency: "48.1ms",
          ports: [
            {
              port: "23",
              proto: "tcp",
              state: "open",
              service: "telnet",
              ver: "Voight-Kampff Analyzer v4",
            },
            {
              port: "5000",
              proto: "tcp",
              state: "open",
              service: "replicant-vfs",
              ver: "Nexus-6 Biomechanical Protocol",
            },
            {
              port: "8888",
              proto: "tcp",
              state: "open",
              service: "mem-archive",
              ver: "Off-World Synthetic Memory Bank",
            },
          ],
        },
      };

      const matched = simulatedHosts[target] || simulatedHosts["127.0.0.1"];
      const portRows = matched.ports
        .map(
          (p) => `
        <div class="flex items-center text-xs font-mono py-0.5">
          <span class="w-20 text-[#00f0ff] font-bold">${p.port}/${p.proto}</span>
          <span class="w-24 text-green-400 font-bold">${p.state}</span>
          <span class="w-32 text-[#ffe600]">${p.service}</span>
          <span class="text-neutral-400 truncate">${isVerbose ? p.ver : p.service}</span>
        </div>
      `,
        )
        .join("");

      const html = `
<div class="p-3 bg-neutral-900 border border-neutral-700 text-neutral-200 font-mono text-xs space-y-2">
  <div class="flex items-center justify-between border-b border-neutral-800 pb-1.5">
    <div class="text-[#ffe600] font-bold">NMAP 8.0 // NEURAL SUBNET DISCOVERY</div>
    <div class="text-neutral-400 text-[11px]">LATENCY: <strong class="text-[#00f0ff]">${matched.latency}</strong></div>
  </div>
  <div class="text-neutral-300">
    Nmap scan report for <strong class="text-white">${matched.name}</strong> (${matched.ip})
  </div>
  <div class="pt-1">
    <div class="flex items-center text-[11px] text-neutral-500 uppercase border-b border-neutral-800 pb-1 font-bold">
      <span class="w-20">PORT/PROTO</span>
      <span class="w-24">STATE</span>
      <span class="w-32">SERVICE</span>
      <span>VERSION</span>
    </div>
    <div class="pt-1 space-y-0.5">
      ${portRows}
    </div>
  </div>
  <div class="text-[11px] text-neutral-400 pt-1.5 border-t border-neutral-800">
    ⚡ Nmap done: 1 IP address (1 host up) scanned in 0.28 seconds.
  </div>
</div>`;

      return { html, exitCode: 0 };
    },
  },
  {
    name: "radio",
    aliases: ["shortwave", "tuner"],
    description:
      "Tuneable shortwave numbers station and Morse code synthesizer",
    man: {
      name: "radio / shortwave - encrypted numbers station receiver",
      synopsis: "radio [frequency|morse <text>|off]",
      desc: "Simulate listening to mysterious high-frequency numbers stations and synthesize Morse transmissions.",
      examples: ["radio 4625", "radio 8992", "radio morse SOS", "radio off"],
    },
    execute: (args) => {
      const parsed = parseCliArgs(args, {
        subcommands: ["off", "stop", "morse", "tune"],
      });

      const mode =
        parsed.subcommand || (parsed.positional[0] || "4625").toLowerCase();
      if (mode === "off" || mode === "stop") {
        return {
          html: '<div class="text-[#00f0ff] font-mono text-xs">📻 Shortwave Radio Receiver: <strong class="text-red-400">DISENGAGED</strong></div>',
          exitCode: 0,
        };
      }

      if (mode === "morse") {
        const msg = parsed.positional.join(" ") || "FUSUY";
        const morseMap: Record<string, string> = {
          A: ".-",
          B: "-...",
          C: "-.-.",
          D: "-..",
          E: ".",
          F: "..-.",
          G: "--.",
          H: "....",
          I: "..",
          J: ".---",
          K: "-.-",
          L: ".-..",
          M: "--",
          N: "-.",
          O: "---",
          P: ".--.",
          Q: "--.-",
          R: ".-.",
          S: "...",
          T: "-",
          U: "..-",
          V: "...-",
          W: ".--",
          X: "-..-",
          Y: "-.--",
          Z: "--..",
          "0": "-----",
          "1": ".----",
          "2": "..---",
          "3": "...--",
          "4": "....-",
          "5": ".....",
          "6": "-....",
          "7": "--...",
          "8": "---..",
          "9": "----.",
        };
        const encoded = msg
          .toUpperCase()
          .split("")
          .map((c) => morseMap[c] || (c === " " ? "/" : ""))
          .join(" ");
        return {
          html: `<div class="p-3 bg-black border border-[#ffe600] text-neutral-200 font-mono text-xs space-y-1.5">
  <div class="text-[#ffe600] font-black">📻 MORSE CODE TRANSMISSION BUFFER</div>
  <div class="text-neutral-400">PLAIN TEXT: <strong class="text-white">${escapeHtml(msg)}</strong></div>
  <div class="text-[#00f0ff] font-bold text-sm tracking-widest bg-neutral-900 p-2 border border-neutral-800">${escapeHtml(encoded)}</div>
</div>`,
          exitCode: 0,
        };
      }

      const freq =
        parsed.subcommand === "tune"
          ? parsed.positional[0] || "4625"
          : parsed.positional[0] || "4625";
      const stations: Record<
        string,
        { name: string; location: string; mode: string; message: string }
      > = {
        "4625": {
          name: "UVB-76 (The Buzzer)",
          location: "Povarovo (56°5′0″N 37°6′37″E)",
          mode: "AM / USB Shortwave",
          message:
            "ANVF 28 321 VOZGLAS 41 85 99 22 // 25 BUZZ REPEATS PER MINUTE",
        },
        "8992": {
          name: "USAF High Frequency Global Communications System (HF-GCS)",
          location: "Andrews AFB Subterranean Array",
          mode: "USB Voice EAM",
          message:
            "SKYKING SKYKING DO NOT ANSWER // 7Q4 ALPHA BRAVO ECHO CHARLIE",
        },
        "1337": {
          name: "Sprawl Netrunner Autonomous Beacon",
          location: "Chiba City Quantum Satellite Node",
          mode: "Encrypted Matrix Telemetry",
          message: "TOKEN 0xDEADBEEF // ALL CIPHERS VERIFIED // VIBE NOMINAL",
        },
      };

      const st = (Object.hasOwn(stations, freq) ? stations[freq] : null) || {
        name: `Unknown Frequency Channel (${freq} kHz)`,
        location: "Deep Space Ionosphere",
        mode: "Wideband Noise Receiver",
        message: "STATIC STATIC // INTERMITTENT CARRIER TONE DETECTED",
      };

      return {
        html: `
<div class="p-3 bg-black border-2 border-[#00f0ff] text-neutral-200 font-mono text-xs space-y-2">
  <div class="flex justify-between items-center border-b border-neutral-800 pb-1.5">
    <div class="text-[#00f0ff] font-black">📻 SHORTWAVE NUMBERS STATION [${escapeHtml(freq)} kHz]</div>
    <div class="text-[#ffe600] font-bold">${escapeHtml(st.mode)}</div>
  </div>
  <div class="space-y-1">
    <div>STATION: <strong class="text-white">${escapeHtml(st.name)}</strong></div>
    <div class="text-neutral-400">ORIGIN: ${escapeHtml(st.location)}</div>
    <div class="p-2 bg-neutral-900 border border-neutral-800 text-[#10b981] font-bold tracking-wider">
      "${st.message}"
    </div>
  </div>
  <div class="text-[11px] text-neutral-500 pt-1 border-t border-neutral-800">
    Tune frequencies: <code class="text-white">radio 4625</code>, <code class="text-white">radio 8992</code>, <code class="text-white">radio 1337</code>, or transmit <code class="text-white">radio morse &lt;text&gt;</code>
  </div>
</div>`,
        exitCode: 0,
      };
    },
  },
];
