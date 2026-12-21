import { warnOnce } from "./diagnostics.ts";

export type TerminalDifficulty = "new" | "experienced";

export const DIFFICULTY_STORAGE_KEYS = {
  DIFFICULTY: "_sys_term_difficulty",
} as const;

export interface DifficultyConfig {
  id: TerminalDifficulty;
  icon: string;
  badgeTr: string;
  badgeEn: string;
  descriptionTr: string;
  descriptionEn: string;
}

export const DIFFICULTY_CONFIGS: Record<TerminalDifficulty, DifficultyConfig> =
  {
    new: {
      id: "new",
      icon: "[*]",
      badgeTr: "YENİ",
      badgeEn: "NEW",
      descriptionTr:
        "Yeni başlayanlar için rehberli mod: Akıllı yazım düzeltme, tıklanabilir komut butonları ve eğitici ipuçları.",
      descriptionEn:
        "Guided mode for newcomers: Smart typo suggestions, clickable command chips, and educational hints.",
    },
    experienced: {
      id: "experienced",
      icon: "[>_]",
      badgeTr: "HAM",
      badgeEn: "RAW",
      descriptionTr:
        "Tavizsiz hacker modu: Saf Unix gerçekçiliği, minimalist hata çıktıları ve yardımsız 3 aşamalı ARG meydan okumaları.",
      descriptionEn:
        "Hardcore hacker mode: Raw Unix fidelity, minimalist errors, and unassisted 3-phase ARG puzzle challenges.",
    },
  };

/**
 * Runtime values a tier prompt needs that only the terminal shell knows about.
 * Injected by the caller so this module stays free of DOM/dispatcher access.
 */
export interface TierPromptContext {
  /** Prompt badge appended to the user, e.g. a modal marker. */
  badge: string;
  /** VFS display path rendered after the `:` */
  path: string;
  /** Resolved shell user. */
  user: string;
  /** Resolved hostname. */
  host: string;
  /** Universe icon fallback used by the identity-style prompts. */
  icon: string;
}

export interface TierPromptConfig {
  /** The one tier this row serves: a wrong key/row pairing fails the regression test. */
  tier: TerminalDifficulty;
  /** Prompt colour/text classes. */
  className: string;
  placeholderTr: string;
  placeholderEn: string;
  label: (ctx: TierPromptContext) => string;
}

/**
 * Every tier owns its prompt row. A Record<TerminalDifficulty, ...> table means a newly
 * added tier fails to compile until it gets a row, instead of silently inheriting the
 * last `else` branch.
 */
const TIER_PROMPTS: Record<TerminalDifficulty, TierPromptConfig> = {
  new: {
    tier: "new",
    className: "text-[#10b981] font-black text-xs sm:text-sm whitespace-nowrap",
    placeholderTr:
      "komut yazın veya butonlara tıklayın... (örn: whoami, projects, ls)",
    placeholderEn: "type command or click chips... (e.g. whoami, projects, ls)",
    label: (ctx) => `[*] new${ctx.badge}@press:${ctx.path}$`,
  },
  experienced: {
    tier: "experienced",
    className: "text-[#ff1e42] font-black text-xs sm:text-sm whitespace-nowrap",
    placeholderTr: "komut yazın... (örn: ls -la, cat .manifesto, verify, remix)",
    placeholderEn: "type command... (e.g. ls -la, cat .manifesto, verify, remix)",
    label: (ctx) =>
      `[>_] ${ctx.user}${ctx.badge}@${ctx.host}:${ctx.path}$`,
  },
};

/**
 * Resolve the prompt row for a tier. Pure: the caller injects the runtime context.
 */
export function getTierPromptConfig(
  tier: TerminalDifficulty,
): TierPromptConfig {
  return TIER_PROMPTS[tier];
}

let memoryDifficulty: TerminalDifficulty = "experienced";

/**
 * Get current difficulty from localStorage or fallback to default ('experienced')
 */
export function getTerminalDifficulty(): TerminalDifficulty {
  if (typeof localStorage === "undefined") return memoryDifficulty;
  try {
    const saved = localStorage.getItem(DIFFICULTY_STORAGE_KEYS.DIFFICULTY);
    if (saved === "new" || saved === "experienced") {
      return saved;
    }
  } catch (err) {
    warnOnce("difficulty:load", err, DIFFICULTY_STORAGE_KEYS.DIFFICULTY);
  }
  return memoryDifficulty;
}

/**
 * Set terminal difficulty and dispatch global event
 */
export function setTerminalDifficulty(difficulty: TerminalDifficulty): void {
  memoryDifficulty = difficulty;
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.setItem(DIFFICULTY_STORAGE_KEYS.DIFFICULTY, difficulty);
    } catch (err) {
      warnOnce("difficulty:save", err, DIFFICULTY_STORAGE_KEYS.DIFFICULTY);
    }
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("terminal-difficulty-updated", {
        detail: { difficulty, config: DIFFICULTY_CONFIGS[difficulty] },
      }),
    );
  }
}

/**
 * Cycle difficulty between 'experienced' and 'new'
 */
export function cycleTerminalDifficulty(): TerminalDifficulty {
  const current = getTerminalDifficulty();
  const next: TerminalDifficulty =
    current === "experienced" ? "new" : "experienced";
  setTerminalDifficulty(next);
  return next;
}

/**
 * Levenshtein distance calculation for fuzzy command matching
 */
export function levenshteinDistance(a: string, b: string): number {
  const an = a ? a.length : 0;
  const bn = b ? b.length : 0;
  if (an === 0) return bn;
  if (bn === 0) return an;

  const matrix = Array.from({ length: bn + 1 }, () =>
    new Array(an + 1).fill(0),
  );
  for (let i = 0; i <= an; i++) matrix[0][i] = i;
  for (let j = 0; j <= bn; j++) matrix[j][0] = j;

  for (let j = 1; j <= bn; j++) {
    for (let i = 1; i <= an; i++) {
      if (a[i - 1] === b[j - 1]) {
        matrix[j][i] = matrix[j - 1][i - 1];
      } else {
        matrix[j][i] = Math.min(
          matrix[j - 1][i] + 1, // deletion
          matrix[j][i - 1] + 1, // insertion
          matrix[j - 1][i - 1] + 1, // substitution
        );
      }
    }
  }

  return matrix[bn][an];
}

/**
 * Known common typos and aliases mapping
 */
const COMMON_TYPOS: Record<string, string> = {
  sl: "ls",
  lss: "ls",
  ll: "ls -la",
  la: "ls -a",
  clr: "clear",
  claer: "clear",
  cler: "clear",
  cls: "clear",
  hle: "help",
  hlp: "help",
  helpp: "help",
  yardim: "help",
  yardım: "help",
  whomi: "whoami",
  whoami_: "whoami",
  whoami1: "whoami",
  proj: "projects",
  project: "projects",
  proje: "projects",
  projeler: "projects",
  rabbit: "rabbithole",
  tavsan: "rabbithole",
  tavşan: "rabbithole",
  oyun: "snake",
  game: "snake",
};

/**
 * Find close command suggestions given user input and available commands.
 * The difficulty tier is injected by the caller: this stays a pure function with no
 * hidden dependency on the localStorage-backed global tier.
 */
export function getCommandSuggestions(
  query: string,
  availableCmds: string[],
  difficulty: TerminalDifficulty,
  maxDistance = 2,
): string[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return [];
  // Experienced mode: raw POSIX unknown-command errors, no typo suggestions.
  if (maxDistance <= 0 || difficulty === "experienced") return [];

  // Check known common typos dictionary first
  if (COMMON_TYPOS[trimmed]) {
    const directMatch = COMMON_TYPOS[trimmed];
    return [directMatch];
  }

  // Calculate distance for all available commands
  const candidates: Array<{ cmd: string; dist: number }> = [];

  for (const cmd of availableCmds) {
    if (cmd === trimmed) continue;

    // Direct prefix match (e.g. "proj" -> "projects")
    if (cmd.startsWith(trimmed) && trimmed.length >= 3) {
      candidates.push({ cmd, dist: 0.5 });
      continue;
    }

    const dist = levenshteinDistance(trimmed, cmd);
    if (dist <= maxDistance && dist < Math.max(trimmed.length, cmd.length)) {
      candidates.push({ cmd, dist });
    }
  }

  candidates.sort((a, b) => a.dist - b.dist);
  return candidates.slice(0, 3).map((c) => c.cmd);
}

/**
 * Build HTML for Experienced Welcome message.
 * When ~/.zshrc still has MOTD_FORMAT="raw_escaped" (isShellConfigPatched === false),
 * renders the deliberate raw-escaped HTML tags clue that leads players to inspect ~/.zshrc.
 */
function renderExperiencedBanner(
  isTr: boolean,
  isShellConfigPatched = false,
): string {
  const motdLine = isShellConfigPatched
    ? isTr
      ? 'Komutlar için <strong class="text-[#ffe600]">help</strong>, dosya sistemi için <strong class="text-[#10b981]">ls</strong>, gizli görev için <strong class="text-[#ff2a85]">rabbithole</strong> yazın.'
      : 'Type <strong class="text-[#ffe600]">help</strong> for commands, <strong class="text-[#10b981]">ls</strong> to browse VFS, or <strong class="text-[#ff2a85]">rabbithole</strong> for hidden mystery.'
    : isTr
      ? 'Komutlar için &lt;strong class="text-[#ffe600]"&gt;help&lt;/strong&gt;, dosya sistemi için &lt;strong class="text-[#10b981]"&gt;ls&lt;/strong&gt;, gizli görev için &lt;strong class="text-[#ff2a85]"&gt;rabbithole&lt;/strong&gt; yazın.'
      : 'Type &lt;strong class="text-[#ffe600]"&gt;help&lt;/strong&gt; for commands, &lt;strong class="text-[#10b981]"&gt;ls&lt;/strong&gt; to browse VFS, or &lt;strong class="text-[#ff2a85]"&gt;rabbithole&lt;/strong&gt; for hidden mystery.';

  return `
<div class="text-[#00f0ff] font-mono leading-relaxed">
  ========================================================================<br/>
  [&gt;_] PIRATE PRESS // SUBTERRANEAN UNIX SHELL (RAW MODE)<br/>
  <span class="text-neutral-400">
    ${motdLine}
  </span><br/>
  <span class="text-[#d7ff00] text-[11px]">
    ${isTr ? 'Sinyal ipucu: ls -la | cat .manifesto | cat /etc/truth | verify | remix' : 'Signal trail: ls -la | cat .manifesto | cat /etc/truth | verify | remix'}
  </span><br/>
  ========================================================================
</div>`;
}

function renderNewBanner(isTr: boolean): string {
  const chips = isTr
    ? [
        { cmd: "ls -la", label: "[*] Gizli Dosyalar" },
        { cmd: "cat .manifesto", label: "[!] Manifesto" },
        { cmd: "cat /etc/truth", label: "[#] Gerçekler" },
        { cmd: "verify", label: "[+] SHA-256 Doğrula" },
        { cmd: "remix", label: "[~] Gürültü Boz" },
        { cmd: "invert", label: "[X] Xerox Tersle" },
        { cmd: "rabbithole", label: "[?] ARG Görevi" },
        { cmd: "help", label: "[?] Komutlar" },
      ]
    : [
        { cmd: "ls -la", label: "[*] Dotfiles" },
        { cmd: "cat .manifesto", label: "[!] Manifesto" },
        { cmd: "cat /etc/truth", label: "[#] /etc/truth" },
        { cmd: "verify", label: "[+] SHA-256 Verify" },
        { cmd: "remix", label: "[~] Mutate Beat" },
        { cmd: "invert", label: "[X] Xerox Invert" },
        { cmd: "rabbithole", label: "[?] Rabbithole ARG" },
        { cmd: "help", label: "[?] All Commands" },
      ];

  const chipButtons = chips
    .map(
      (c) =>
        `<button type="button" class="term-chip px-2 py-0.5 bg-neutral-900 border border-[#d7ff00] hover:bg-[#d7ff00] hover:text-black text-[#d7ff00] text-xs font-mono cursor-pointer transition-colors duration-150" data-command="${c.cmd}">${c.label} (<code class="font-bold">${c.cmd}</code>)</button>`,
    )
    .join(" ");

  return `
<div class="p-3 bg-neutral-950 border-2 border-[#d7ff00] text-neutral-200 font-mono space-y-2.5 my-1">
  <div class="flex items-center justify-between border-b border-neutral-800 pb-1.5 text-xs">
    <div class="flex items-center space-x-2">
      <span class="text-[#d7ff00] font-bold">[&gt;_] PIRATE PRESS // ${isTr ? "AÇIK KABUK" : "OPEN SHELL"}</span>
      <span class="px-1.5 py-0.2 bg-[#d7ff00] text-black text-[10px] font-black">${isTr ? "YENİ MOD" : "NEW MODE"}</span>
    </div>
    <span class="text-[11px] text-neutral-400">${isTr ? "Ham mod: " : "Raw mode: "}<code class="text-[#00f0ff]">difficulty experienced</code></span>
  </div>

  <p class="text-xs text-neutral-300 leading-relaxed">
    ${isTr ? "Komut yazabilir ya da aşağıdaki fişlere dokunup anında çalıştırabilirsiniz:" : "Type commands directly or tap a chip below to run it locally:"}
  </p>

  <div class="flex flex-wrap gap-1.5 pt-1">
    ${chipButtons}
  </div>

  <div class="text-[11px] text-neutral-500 pt-1 border-t border-neutral-900 flex items-center justify-between">
    <span>[*] ${isTr ? "[TAB] ile komut ve dosya yollarını tamamlayın." : "Press [TAB] anytime to auto-complete commands and paths."}</span>
    <span>[${isTr ? "Yardım:" : "Help:"} <strong class="text-white">help</strong>]</span>
  </div>
</div>`;
}

/**
 * Every tier owns its banner. A Record<TerminalDifficulty, ...> table means a newly
 * added tier fails to compile until it gets one, instead of silently inheriting the
 * last `else` branch.
 */
const WELCOME_BANNERS: Record<
  TerminalDifficulty,
  (lang: "tr" | "en", isShellConfigPatched?: boolean) => string
> = {
  new: (lang) => renderNewBanner(lang === "tr"),
  experienced: (lang, isShellConfigPatched = false) =>
    renderExperiencedBanner(lang === "tr", isShellConfigPatched),
};

/**
 * Build the welcome banner for the given tier.
 */
export function getWelcomeBannerHtml(
  lang: "tr" | "en",
  difficulty: TerminalDifficulty,
  isShellConfigPatched = false,
): string {
  return WELCOME_BANNERS[difficulty](lang, isShellConfigPatched);
}
