import { warnOnce } from "./diagnostics.ts";

export type TerminalDifficulty =
  "beginner" | "intermediate" | "expert" | "godmode";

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
    beginner: {
      id: "beginner",
      icon: "🌱",
      badgeTr: "ÇAYLAK",
      badgeEn: "BEGINNER",
      descriptionTr:
        "Yeni başlayanlar için rehberli mod: Akıllı yazım düzeltme, tıklanabilir komut butonları ve eğitici ipuçları.",
      descriptionEn:
        "Guided mode for beginners: Smart typo suggestions, clickable command chips, and educational hints.",
    },
    intermediate: {
      id: "intermediate",
      icon: "⚡",
      badgeTr: "GELİŞTİRİCİ",
      badgeEn: "INTERMEDIATE",
      descriptionTr:
        "Dengeli Unix modu: Standart otomatik tamamlama, komut geçmişi ve ihtiyaç anında yardım.",
      descriptionEn:
        "Balanced Unix mode: Standard autocomplete, command history, and on-demand help.",
    },
    expert: {
      id: "expert",
      icon: "💀",
      badgeTr: "UZMAN",
      badgeEn: "EXPERT",
      descriptionTr:
        "Tavizsız hacker modu: Saf Unix gerçekçiliği, minimalist hata çıktıları ve gizemli ARG meydan okumaları.",
      descriptionEn:
        "Hardcore hacker mode: Raw Unix fidelity, minimalist errors, and unassisted ARG puzzle challenges.",
    },
    godmode: {
      id: "godmode",
      icon: "👹",
      badgeTr: "TANRI MODU",
      badgeEn: "GODMODE",
      descriptionTr:
        "Acımasız mod: yazım önerisi yok, ipuçları redakte, her hata glitch ile cezalandırılır.",
      descriptionEn:
        "Ruthless mode: zero typo suggestions, redacted hints, every error punished with a glitch.",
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
 * last `else` branch. `expert` and `godmode` intentionally share values: godmode's
 * prompt text/colour is unchanged, it is merely no longer reached by fall-through.
 */
const TIER_PROMPTS: Record<TerminalDifficulty, TierPromptConfig> = {
  beginner: {
    tier: "beginner",
    className: "text-[#10b981] font-black text-xs sm:text-sm whitespace-nowrap",
    placeholderTr:
      "komut yazın veya butonlara tıklayın... (örn: whoami, projects, ls)",
    placeholderEn: "type command or click chips... (e.g. whoami, projects, ls)",
    label: (ctx) => `🌱 beginner${ctx.badge}@workbench:${ctx.path}$`,
  },
  intermediate: {
    tier: "intermediate",
    className: "text-[#00f0ff] font-black text-xs sm:text-sm whitespace-nowrap",
    placeholderTr:
      "unix komutu yazın... (örn: help, ls, cat manifesto.md, snake)",
    placeholderEn:
      "type unix command... (e.g. help, ls, cat manifesto.md, snake)",
    label: (ctx) => `⚡ dev${ctx.badge}@workbench:${ctx.path}$`,
  },
  expert: {
    tier: "expert",
    className: "text-[#ff2a85] font-black text-xs sm:text-sm whitespace-nowrap",
    placeholderTr: "komut yazın... (örn: help, ls, rabbithole, vim)",
    placeholderEn: "type command... (e.g. help, ls, rabbithole, vim)",
    label: (ctx) =>
      `${ctx.icon} ${ctx.user}${ctx.badge}@${ctx.host}:${ctx.path}$`,
  },
  godmode: {
    tier: "godmode",
    className: "text-[#ff2a85] font-black text-xs sm:text-sm whitespace-nowrap",
    placeholderTr: "komut yazın... (örn: help, ls, rabbithole, vim)",
    placeholderEn: "type command... (e.g. help, ls, rabbithole, vim)",
    label: (ctx) =>
      `${ctx.icon} ${ctx.user}${ctx.badge}@${ctx.host}:${ctx.path}$`,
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

let memoryDifficulty: TerminalDifficulty = "beginner";

/**
 * Get current difficulty from localStorage or fallback to default ('beginner')
 */
export function getTerminalDifficulty(): TerminalDifficulty {
  if (typeof localStorage === "undefined") return memoryDifficulty;
  try {
    const saved = localStorage.getItem(DIFFICULTY_STORAGE_KEYS.DIFFICULTY);
    if (
      saved === "beginner" ||
      saved === "intermediate" ||
      saved === "expert" ||
      saved === "godmode"
    ) {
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
 * Cycle difficulty to next tier: beginner -> intermediate -> expert -> godmode -> beginner
 */
export function cycleTerminalDifficulty(): TerminalDifficulty {
  const current = getTerminalDifficulty();
  const nextMap: Record<TerminalDifficulty, TerminalDifficulty> = {
    beginner: "intermediate",
    intermediate: "expert",
    expert: "godmode",
    godmode: "beginner",
  };
  const next = nextMap[current] || "beginner";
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
  // Godmode: strict unknown-command errors, no typo suggestions ever.
  if (maxDistance <= 0 || difficulty === "godmode") return [];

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
 * Build HTML for Beginner Welcome message with clickable quick-action chips
 */
function renderExpertBanner(isTr: boolean): string {
  return `
<div class="text-[#00f0ff] font-mono leading-relaxed">
  ========================================================================<br/>
  ⚡ YUSUF.OS // SUBTERRANEAN UNIX ENVIRONMENT (EXPERT HACKER MODE)<br/>
  <span class="text-neutral-400">
    ${isTr ? 'Doğrudan POSIX kabuğu devrede. Komut kılavuzları için "help", dosya sistemi için "ls", ARG görevi için "rabbithole".' : 'Direct POSIX shell active. Type "help" for commands, "ls" for VFS, "rabbithole" for ARG mission.'}
  </span><br/>
  ========================================================================
</div>`;
}

function renderIntermediateBanner(isTr: boolean): string {
  const config = DIFFICULTY_CONFIGS.intermediate;
  return `
<div class="text-[#00f0ff] font-mono leading-relaxed">
  ========================================================================<br/>
  ⚡ YUSUF.OS // UNIX CLI ENVIRONMENT [${config.icon} ${isTr ? config.badgeTr : config.badgeEn}]<br/>
  <span class="text-neutral-300">
    ${isTr ? 'Komutlar için <strong class="text-[#ffe600]">help</strong>, dosya sistemi için <strong class="text-[#10b981]">ls</strong>, gizli görev için <strong class="text-[#ff2a85]">rabbithole</strong> yazın.' : 'Type <strong class="text-[#ffe600]">help</strong> for commands, <strong class="text-[#10b981]">ls</strong> to browse VFS, or <strong class="text-[#ff2a85]">rabbithole</strong> for mystery.'}
  </span><br/>
  ========================================================================
</div>`;
}

function renderBeginnerBanner(isTr: boolean): string {
  const chips = isTr
    ? [
        { cmd: "whoami", label: "👤 Hakkımda" },
        { cmd: "projects", label: "🚀 Projeler" },
        { cmd: "ls", label: "📁 Dosyaları Listele" },
        { cmd: "cat manifesto.md", label: "📜 Manifesto" },
        { cmd: "rabbithole", label: "🐇 Gizem Oyunu" },
        { cmd: "snake", label: "🐍 Yılan Oyunu" },
        { cmd: "help", label: "❓ Tüm Komutlar" },
        { cmd: "clear", label: "🧹 Temizle" },
      ]
    : [
        { cmd: "whoami", label: "👤 Whoami" },
        { cmd: "projects", label: "🚀 Projects" },
        { cmd: "ls", label: "📁 List Files" },
        { cmd: "cat manifesto.md", label: "📜 Manifesto" },
        { cmd: "rabbithole", label: "🐇 Rabbithole ARG" },
        { cmd: "snake", label: "🐍 Snake Game" },
        { cmd: "help", label: "❓ All Commands" },
        { cmd: "clear", label: "🧹 Clear Screen" },
      ];

  const chipButtons = chips
    .map(
      (c) =>
        `<button type="button" class="term-chip px-2 py-0.5 bg-neutral-900 border border-[#10b981] hover:bg-[#10b981] hover:text-black text-[#10b981] text-xs font-mono rounded cursor-pointer transition-colors duration-150" data-command="${c.cmd}">${c.label} (<code class="font-bold">${c.cmd}</code>)</button>`,
    )
    .join(" ");

  return `
<div class="p-3 bg-neutral-950 border-2 border-[#10b981] text-neutral-200 font-mono space-y-2.5 my-1 shadow-[0_0_20px_rgba(16,185,129,0.15)]">
  <div class="flex items-center justify-between border-b border-neutral-800 pb-1.5 text-xs">
    <div class="flex items-center space-x-2">
      <span class="text-[#10b981] font-bold">🌱 YUSUF.OS // HOŞ GELDİNİZ</span>
      <span class="px-1.5 py-0.2 bg-[#10b981] text-black text-[10px] font-black">${isTr ? "BAŞLANGIÇ MODU" : "BEGINNER MODE"}</span>
    </div>
    <span class="text-[11px] text-neutral-400">${isTr ? "Mod değiştirmek için: " : "To change mode: "}<code class="text-[#ffe600]">difficulty expert</code></span>
  </div>

  <p class="text-xs text-neutral-300 leading-relaxed">
    ${isTr ? "Bu etkileşimli terminalde doğrudan komut yazabilir ya da aşağıdaki butonlara tıklayarak anında çalıştırabilirsiniz:" : "You can type shell commands directly into this terminal or click the quick-launch buttons below:"}
  </p>

  <div class="flex flex-wrap gap-1.5 pt-1">
    ${chipButtons}
  </div>

  <div class="text-[11px] text-neutral-500 pt-1 border-t border-neutral-900 flex items-center justify-between">
    <span>💡 ${isTr ? "İpucu: Komutları otomatik tamamlamak için [TAB] tuşunu kullanabilirsiniz." : "Tip: Press [TAB] anytime to auto-complete commands and file paths."}</span>
    <span>[${isTr ? "Yardım:" : "Help:"} <strong class="text-white">help</strong>]</span>
  </div>
</div>`;
}

function renderGodmodeBanner(isTr: boolean): string {
  const config = DIFFICULTY_CONFIGS.godmode;
  return `
<div class="text-red-500 font-mono leading-relaxed">
  ========================================================================<br/>
  ${config.icon} YUSUF.OS // GODMODE RELAY [${isTr ? config.badgeTr : config.badgeEn}]<br/>
  <span class="text-neutral-400">
    ${isTr ? "İpucu yok. Yazım affı yok. Her hata glitch ile cezalandırılır. Yolun sonunu yalnız yürüyeceksin." : "No hints. No typo mercy. Every error is punished with a glitch. You reach the end alone."}
  </span><br/>
  ========================================================================
</div>`;
}

/**
 * Every tier owns its banner. A Record<TerminalDifficulty, ...> table means a newly
 * added tier fails to compile until it gets one, instead of silently inheriting the
 * last `else` branch.
 */
const WELCOME_BANNERS: Record<
  TerminalDifficulty,
  (lang: "tr" | "en") => string
> = {
  beginner: (lang) => renderBeginnerBanner(lang === "tr"),
  intermediate: (lang) => renderIntermediateBanner(lang === "tr"),
  expert: (lang) => renderExpertBanner(lang === "tr"),
  godmode: (lang) => renderGodmodeBanner(lang === "tr"),
};

/**
 * Build the welcome banner for the given tier.
 */
export function getWelcomeBannerHtml(
  lang: "tr" | "en",
  difficulty: TerminalDifficulty,
): string {
  return WELCOME_BANNERS[difficulty](lang);
}
