// Functional core of the first-boot [y/N] interactive terminal tutorial.
//
// Pure by construction: no `document`, no `window`, no `localStorage`, no timers, no imports.
// Every decision is (TutorialState, TutorialInput) -> TutorialTransition, and every user-facing
// line is emitted as an HTML string inside the returned effect. The imperative shell
// (src/components/TerminalOverlay.astro) owns the DOM writes, the prompt-label echo and the
// tutorial-done storage key; this module only says *what* to render and *where the tour goes next*.

export type TutorialLang = "tr" | "en";

export type TutorialStep = number;

export type TutorialStatus =
  "idle" | "asking" | "active" | "dismissed" | "complete";

export interface TutorialState {
  status: TutorialStatus;
  step: TutorialStep;
}

export interface TutorialEffect {
  /** Raw line to echo behind the shell prompt (the shell owns prompt-label formatting). */
  echo?: string;
  /** HTML fragment to append to the terminal output. */
  html?: string;
  /** Marker the shell must store under the tutorial-done key. */
  persist?: string;
}

/**
 * How the shell must treat the submitted line:
 * - `consumed` — the tutorial handled it end to end; do not execute the command.
 * - `proceed`  — the line satisfied the current step; execute it, then render `effect`.
 * - `abort`    — the user declined the tutorial at the prompt; render `effect` first, then
 *                execute the command as a normal shell line (the tour is over, so no advance).
 */
export type TutorialGate = "consumed" | "proceed" | "abort";

export type TutorialInput =
  | { kind: "boot"; lang: TutorialLang }
  | { kind: "submit"; raw: string; lang: TutorialLang };

export interface TutorialTransition {
  state: TutorialState;
  effect: TutorialEffect;
  gate: TutorialGate;
}

/** States are replaced, never mutated — this constant can be shared safely. */
export const TUTORIAL_IDLE: TutorialState = { status: "idle", step: 0 };

const TUTORIAL_STEP_COUNT = 5;

const STEP_ANSWERS = ["help", "ls", "cat manifesto.md", "theme", "snake"];

const STEP_TEXT: Record<TutorialLang, string[]> = {
  en: [
    'Step 1/5 — type <code class="text-white">help</code> to see every command.',
    'Step 2/5 — type <code class="text-white">ls</code> to list the files here.',
    'Step 3/5 — type <code class="text-white">cat manifesto.md</code> to read a file.',
    'Step 4/5 — type <code class="text-white">theme</code> to switch the phosphor palette.',
    'Step 5/5 — type <code class="text-white">snake</code> to play. Afterwards try <code class="text-white">rabbithole</code>… a deeper puzzle waits.',
  ],
  tr: [
    'Adım 1/5 — tüm komutları görmek için <code class="text-white">help</code> yazın.',
    'Adım 2/5 — buradaki dosyaları listelemek için <code class="text-white">ls</code> yazın.',
    'Adım 3/5 — bir dosyayı okumak için <code class="text-white">cat manifesto.md</code> yazın.',
    'Adım 4/5 — fosfor paletini değiştirmek için <code class="text-white">theme</code> yazın.',
    'Adım 5/5 — oynamak için <code class="text-white">snake</code> yazın. Sonra <code class="text-white">rabbithole</code> yazmayı deneyin… daha derin bir bulmaca bekliyor.',
  ],
};

function tutorialAskHtml(lang: TutorialLang): string {
  const tr = lang === "tr";
  return `
<div class="p-3 bg-neutral-900 border border-[#ffe600] font-mono text-xs space-y-1.5 my-1">
  <div class="text-[#ffe600] font-bold">👋 Welcome to FUSUY OS v2.6. Would you like a quick interactive tutorial? [y/N]</div>
  ${tr ? '<div class="text-neutral-400 text-[11px]">Hızlı bir interaktif tur ister misiniz? [y/N]</div>' : ""}
</div>`;
}

function tutorialStepHtml(step: number, lang: TutorialLang): string {
  const tr = lang === "tr";
  return `
<div class="p-3 bg-neutral-900 border border-[#00f0ff] font-mono text-xs space-y-1 my-1">
  <div class="text-[#00f0ff] font-bold">🎓 ${(tr ? STEP_TEXT.tr[step] : STEP_TEXT.en[step]) || ""}</div>
  <div class="text-neutral-500 text-[10px]">(${tr ? 'bitirmek için <code class="text-white">skip</code> yazın' : 'type <code class="text-white">skip</code> to end the tutorial'})</div>
</div>`;
}

function tutorialReminderHtml(step: number, lang: TutorialLang): string {
  const tr = lang === "tr";
  const expected = STEP_ANSWERS[step] || "help";
  return `
<div class="p-2.5 bg-neutral-900 border border-neutral-700 font-mono text-xs my-1">
  <div class="text-neutral-300">${tr ? "Turda kalalım" : "Let's stay on track"} — <code class="text-[#ffe600]">${expected}</code> ${tr ? "yazın." : "is the next step."} <span class="text-neutral-500">(${tr ? "çıkmak için" : "to quit"}: <code class="text-white">skip</code>)</span></div>
</div>`;
}

function tutorialDismissHtml(lang: TutorialLang): string {
  const tr = lang === "tr";
  return `<div class="p-2.5 bg-neutral-900 border border-neutral-700 font-mono text-xs my-1"><div class="text-neutral-400">${tr ? 'Tur kapatıldı. İstediğiniz zaman <code class="text-white">help</code> yazın.' : 'Tutorial dismissed. Type <code class="text-white">help</code> anytime.'}</div></div>`;
}

function tutorialCompleteHtml(lang: TutorialLang): string {
  const tr = lang === "tr";
  return `
<div class="p-3 bg-neutral-900 border border-[#10b981] font-mono text-xs space-y-1 my-1">
  <div class="text-[#10b981] font-bold">✔ ${tr ? "Tur tamamlandı!" : "Tutorial complete!"}</div>
  <div class="text-neutral-300 text-[11px]">${tr ? 'Gerçek oyun <code class="text-white">rabbithole</code> komutunun arkasında gizli — söylentiler <code class="text-white">~/.zshrc</code> dosyasından bahsediyor. İyi eğlenceler.' : 'The real game hides behind <code class="text-white">rabbithole</code> — and rumors mention <code class="text-white">~/.zshrc</code>. Have fun.'}</div>
</div>`;
}

/**
 * Answer matcher for the current step. Exported to pin the matching semantics
 * (loose `help`/`ls` prefixes, any `cat <file>`, step 5 also accepts `rabbithole`).
 */
export function tutorialMatchesStep(step: number, raw: string): boolean {
  const t = raw.trim().toLowerCase();
  if (step === 0) return t === "help" || t.startsWith("help ");
  if (step === 1) return t === "ls" || t.startsWith("ls ");
  if (step === 2) return /^cat\s+\S+/.test(t);
  if (step === 3) return t === "theme" || t.startsWith("theme ");
  if (step === 4)
    return (
      t === "snake" ||
      t.startsWith("snake ") ||
      t === "rabbithole" ||
      t.startsWith("rabbithole ")
    );
  return false;
}

function acceptsTutorial(raw: string): boolean {
  const t = raw.trim().toLowerCase();
  return t === "y" || t === "yes" || t === "evet" || t === "e";
}

function isSkip(raw: string): boolean {
  return raw.trim().toLowerCase() === "skip";
}

/** Emits the next step banner, or the completion banner when the tour just ran past its last step. */
function afterStep(
  state: TutorialState,
  lang: TutorialLang,
): TutorialTransition {
  const next = state.step + 1;
  if (next > TUTORIAL_STEP_COUNT - 1) {
    return {
      state: { status: "complete", step: state.step },
      effect: { persist: "done", html: tutorialCompleteHtml(lang) },
      gate: "proceed",
    };
  }
  return {
    state: { status: "active", step: next },
    effect: { html: tutorialStepHtml(next, lang) },
    gate: "proceed",
  };
}

/**
 * The tutorial state machine. Two triggers cover every shell call site:
 * `boot` (first-ever mount) and `submit` (Enter key or a clicked command chip).
 */
export function tutorialReduce(
  state: TutorialState,
  input: TutorialInput,
): TutorialTransition {
  if (input.kind === "boot") {
    if (state.status !== "idle") {
      return { state, effect: {}, gate: "consumed" };
    }
    return {
      state: { status: "asking", step: 0 },
      effect: { html: tutorialAskHtml(input.lang) },
      gate: "consumed",
    };
  }

  const { raw, lang } = input;

  if (state.status === "asking") {
    if (acceptsTutorial(raw)) {
      return {
        state: { status: "active", step: 0 },
        effect: {
          echo: raw,
          persist: "y",
          html: tutorialStepHtml(0, lang),
        },
        gate: "consumed",
      };
    }
    return {
      state: { status: "dismissed", step: 0 },
      effect: {
        echo: raw,
        persist: "n",
        html: tutorialDismissHtml(lang),
      },
      gate: "abort",
    };
  }

  if (state.status === "active") {
    if (isSkip(raw)) {
      return {
        state: { status: "dismissed", step: state.step },
        effect: {
          echo: raw,
          persist: "skipped",
          html: tutorialDismissHtml(lang),
        },
        gate: "consumed",
      };
    }
    if (tutorialMatchesStep(state.step, raw)) {
      return afterStep(state, lang);
    }
    return {
      state,
      effect: { echo: raw, html: tutorialReminderHtml(state.step, lang) },
      gate: "consumed",
    };
  }

  // idle / dismissed / complete: the tour is not running, hand the line straight to the shell.
  return { state, effect: {}, gate: "proceed" };
}
