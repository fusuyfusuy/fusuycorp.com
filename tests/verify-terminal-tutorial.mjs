// Regression suite for the pure tutorial state machine extracted out of
// setupQuakeTerminal() in src/components/TerminalOverlay.astro.
// Drives tutorialReduce() directly: no DOM, no build, no dist/ string-grepping.
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  TUTORIAL_IDLE,
  tutorialReduce,
  tutorialMatchesStep,
} from "../src/utils/terminal/tutorial.ts";

console.log("--- VERIFYING PURE TERMINAL TUTORIAL STATE MACHINE ---");

/** Whitespace-insensitive comparison: pi-lens autofix re-indents and re-quotes files. */
const norm = (s) => s.replace(/\s+/g, " ").trim();
let checks = 0;
const eq = (actual, expected, msg) => {
  checks++;
  assert.equal(actual, expected, msg);
};
const ok = (cond, msg) => {
  checks++;
  assert.ok(cond, msg);
};
const htmlEq = (actual, expected, msg) => {
  checks++;
  assert.equal(norm(actual), norm(expected), msg);
};
const has = (haystack, needle, msg) => {
  checks++;
  assert.ok(
    norm(haystack).includes(norm(needle)),
    `${msg} :: missing "${needle}"`,
  );
};

const LANGS = ["tr", "en"];
const ANSWERS = ["help", "ls", "cat manifesto.md", "theme", "snake"];

const submit = (state, raw, lang) =>
  tutorialReduce(state, { kind: "submit", raw, lang });
const boot = (lang) => tutorialReduce(TUTORIAL_IDLE, { kind: "boot", lang });

// -----------------------------------------------------------------------------
// 1. Frozen copy: every banner is produced by the module, whitespace-normalised
// -----------------------------------------------------------------------------
console.log("1. Step banner copy (tr/en) is stable...");

const STEP_COPY = {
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
const SKIP_HINT = {
  en: 'type <code class="text-white">skip</code> to end the tutorial',
  tr: 'bitirmek için <code class="text-white">skip</code> yazın',
};
const bannerHtml = (
  lang,
  step,
) => `<div class="p-3 bg-neutral-900 border border-[#00f0ff] font-mono text-xs space-y-1 my-1">
  <div class="text-[#00f0ff] font-bold">🎓 ${STEP_COPY[lang][step]}</div>
  <div class="text-neutral-500 text-[10px]">(${SKIP_HINT[lang]})</div>
</div>`;

for (const lang of LANGS) {
  const intro = boot(lang);
  has(
    intro.effect.html,
    "👋 Welcome to FUSUY OS v2.6. Would you like a quick interactive tutorial? [y/N]",
    `${lang} ask banner greeting`,
  );
  has(intro.effect.html, "border-[#ffe600]", `${lang} ask banner accent`);
  has(intro.effect.html, "space-y-1.5", `${lang} ask banner layout`);

  const accepted = submit(intro.state, "y", lang);
  htmlEq(
    accepted.effect.html,
    bannerHtml(lang, 0),
    `${lang} step 0 banner html`,
  );

  let state = accepted.state;
  for (let step = 0; step < 4; step++) {
    const transition = submit(state, ANSWERS[step], lang);
    htmlEq(
      transition.effect.html,
      bannerHtml(lang, step + 1),
      `${lang} step ${step + 1} banner html`,
    );
    state = transition.state;
  }
}

ok(
  norm(boot("tr").effect.html).includes(
    "Hızlı bir interaktif tur ister misiniz? [y/N]",
  ),
  "tr ask banner carries the Turkish sub-line",
);
ok(
  !norm(boot("en").effect.html).includes("ister misiniz"),
  "en ask banner omits the Turkish sub-line",
);

// -----------------------------------------------------------------------------
// 2. Happy path, both languages: y -> 5 answers -> complete
// -----------------------------------------------------------------------------
console.log("2. Happy path (tr + en): boots, walks 5 steps, completes...");

for (const lang of LANGS) {
  let state = TUTORIAL_IDLE;
  eq(state.status, "idle", `${lang} idle before boot`);

  const intro = boot(lang);
  eq(intro.state.status, "asking", `${lang} boot enters asking`);
  eq(intro.state.step, 0, `${lang} boot step 0`);
  eq(intro.gate, "consumed", `${lang} boot is not a shell command`);
  eq(intro.effect.echo, undefined, `${lang} boot does not echo`);
  eq(intro.effect.persist, undefined, `${lang} boot persists nothing`);

  const accepted = submit(intro.state, "y", lang);
  eq(accepted.state.status, "active", `${lang} accepts y`);
  eq(accepted.state.step, 0, `${lang} accepted y starts at step 0`);
  eq(accepted.gate, "consumed", `${lang} the y/N answer is swallowed`);
  eq(accepted.effect.echo, "y", `${lang} the y/N answer is echoed`);
  eq(accepted.effect.persist, "y", `${lang} y is persisted`);
  has(accepted.effect.html, STEP_COPY[lang][0], `${lang} first step advert`);

  state = accepted.state;
  for (let step = 0; step < 5; step++) {
    const transition = submit(state, ANSWERS[step], lang);
    eq(
      transition.gate,
      "proceed",
      `${lang} step ${step} answer runs the command`,
    );
    eq(
      transition.effect.echo,
      undefined,
      `${lang} step ${step} answer is not echoed by the tutorial`,
    );
    state = transition.state;

    if (step < 4) {
      eq(state.status, "active", `${lang} step ${step} keeps the tour running`);
      eq(state.step, step + 1, `${lang} step ${step} advances to ${step + 1}`);
      eq(
        transition.effect.persist,
        undefined,
        `${lang} step ${step} persists no marker`,
      );
      has(
        transition.effect.html,
        STEP_COPY[lang][step + 1],
        `${lang} step ${step} advertises step ${step + 1}`,
      );
    }
  }

  eq(state.status, "complete", `${lang} completes after the 5th answer`);
  eq(state.step, 4, `${lang} completion keeps step 4`);
  eq(
    state.status === "complete" && state.step === 4,
    true,
    `${lang} final state signature`,
  );

  const finalBanner = submit({ status: "active", step: 4 }, ANSWERS[4], lang);
  eq(finalBanner.effect.persist, "done", `${lang} completion persists 'done'`);
  has(finalBanner.effect.html, "border-[#10b981]", `${lang} complete accent`);
  has(
    finalBanner.effect.html,
    lang === "tr" ? "✔ Tur tamamlandı!" : "✔ Tutorial complete!",
    `${lang} completion headline`,
  );
  has(
    finalBanner.effect.html,
    lang === "tr"
      ? 'Gerçek oyun <code class="text-white">rabbithole</code> komutunun arkasında gizli'
      : 'The real game hides behind <code class="text-white">rabbithole</code>',
    `${lang} completion tail`,
  );
  has(
    finalBanner.effect.html,
    '<code class="text-white">~/.zshrc</code>',
    `${lang} completion zshrc hint`,
  );
}

// -----------------------------------------------------------------------------
// 3. Dismiss at the ask prompt (n / no / anything else) -> abort but still run
// -----------------------------------------------------------------------------
console.log("3. Dismiss path: declined at the [y/N] prompt...");

for (const lang of LANGS) {
  for (const declined of ["n", "no", "hayir", "x", ""]) {
    const transition = submit({ status: "asking", step: 0 }, declined, lang);
    eq(
      transition.gate,
      "abort",
      `${lang} "${declined}" aborts the tour yet still runs the line`,
    );
    eq(
      transition.state.status,
      "dismissed",
      `${lang} "${declined}" dismisses the tour`,
    );
    eq(transition.effect.echo, declined, `${lang} "${declined}" is echoed`);
    eq(transition.effect.persist, "n", `${lang} "${declined}" persists 'n'`);
    has(
      transition.effect.html,
      lang === "tr"
        ? 'Tur kapatıldı. İstediğiniz zaman <code class="text-white">help</code> yazın.'
        : 'Tutorial dismissed. Type <code class="text-white">help</code> anytime.',
      `${lang} dismiss copy`,
    );
  }

  for (const accepted of ["y", "yes", "evet", "Y", " yes "]) {
    const transition = submit({ status: "asking", step: 0 }, accepted, lang);
    eq(
      transition.state.status,
      "active",
      `${lang} "${accepted}" starts the tour`,
    );
    eq(transition.gate, "consumed", `${lang} "${accepted}" is swallowed`);
  }
  for (const declined of ["n", "YOLO", "skip"]) {
    const transition = submit({ status: "asking", step: 0 }, declined, lang);
    eq(
      transition.state.status,
      "dismissed",
      `${lang} "${declined}" does not start the tour`,
    );
    eq(transition.gate, "abort", `${lang} "${declined}" aborts the tour`);
  }
}

// -----------------------------------------------------------------------------
// 4. Abort path: `skip` at every step
// -----------------------------------------------------------------------------
console.log("4. Abort path: skip is swallowed at every step...");

for (const lang of LANGS) {
  for (let step = 0; step < 5; step++) {
    const transition = submit({ status: "active", step }, "skip", lang);
    eq(transition.gate, "consumed", `${lang} skip@${step} is swallowed`);
    eq(transition.state.status, "dismissed", `${lang} skip@${step} dismisses`);
    eq(transition.state.step, step, `${lang} skip@${step} keeps the step`);
    eq(transition.effect.persist, "skipped", `${lang} skip@${step} marker`);
    eq(transition.effect.echo, "skip", `${lang} skip@${step} echoes`);
    has(
      transition.effect.html,
      lang === "tr"
        ? 'Tur kapatıldı. İstediğiniz zaman <code class="text-white">help</code> yazın.'
        : 'Tutorial dismissed. Type <code class="text-white">help</code> anytime.',
      `${lang} skip@${step} copy`,
    );
  }
  for (const variant of ["SKIP", " skip ", "Skip"]) {
    eq(
      submit({ status: "active", step: 2 }, variant, lang).gate,
      "consumed",
      `${lang} "${variant}" also skips`,
    );
  }
  // A dismissed tour hands the next line straight to the shell.
  const after = submit({ status: "dismissed", step: 2 }, "whoami", lang);
  eq(after.gate, "proceed", `${lang} post-dismiss input falls through`);
  eq(after.effect.html, undefined, `${lang} post-dismiss renders nothing`);
  eq(after.state.status, "dismissed", `${lang} post-dismiss stays dismissed`);
}

// -----------------------------------------------------------------------------
// 5. Wrong answer at each step -> stays put with a reminder
// -----------------------------------------------------------------------------
console.log("5. Wrong answer at each step -> reminder, no advance...");

for (const lang of LANGS) {
  for (let step = 0; step < 5; step++) {
    for (const wrong of ["bogus nonsense", "whoami", "n"]) {
      const transition = submit({ status: "active", step }, wrong, lang);
      eq(
        transition.gate,
        "consumed",
        `${lang} wrong@${step} swallows the line`,
      );
      eq(
        transition.state.status,
        "active",
        `${lang} wrong@${step} keeps the tour active`,
      );
      eq(transition.state.step, step, `${lang} wrong@${step} does not advance`);
      eq(transition.effect.echo, wrong, `${lang} wrong@${step} echoes`);
      eq(
        transition.effect.persist,
        undefined,
        `${lang} wrong@${step} persists nothing`,
      );
      has(
        transition.effect.html,
        "border-neutral-700",
        `${lang} wrong@${step} reminder frame`,
      );
      has(
        transition.effect.html,
        `<code class="text-[#ffe600]">${ANSWERS[step]}</code>`,
        `${lang} wrong@${step} names the expected answer`,
      );
      has(
        transition.effect.html,
        lang === "tr"
          ? '<span class="text-neutral-500">(çıkmak için: <code class="text-white">skip</code>)</span>'
          : '<span class="text-neutral-500">(to quit: <code class="text-white">skip</code>)</span>',
        `${lang} wrong@${step} quit hint`,
      );
      has(
        transition.effect.html,
        lang === "tr" ? "Turda kalalım" : "Let's stay on track",
        `${lang} wrong@${step} reminder copy`,
      );
    }
  }
}

// -----------------------------------------------------------------------------
// 6. Out-of-order + empty input
// -----------------------------------------------------------------------------
console.log("6. Out-of-order and empty input...");

for (const lang of LANGS) {
  // snake is step 5's answer: at step 0 it must NOT advance.
  const ooc = submit({ status: "active", step: 0 }, "snake", lang);
  eq(ooc.gate, "consumed", `${lang} out-of-order snake is refused`);
  eq(ooc.state.step, 0, `${lang} out-of-order snake does not advance`);
  has(
    ooc.effect.html,
    '<code class="text-[#ffe600]">help</code>',
    `${lang} out-of-order reminder asks for help`,
  );

  // help is step 1's answer: at step 3 it must NOT advance.
  const late = submit({ status: "active", step: 3 }, "help", lang);
  eq(late.gate, "consumed", `${lang} stale help is refused at step 3`);
  eq(late.state.step, 3, `${lang} stale help keeps step 3`);
  has(
    late.effect.html,
    '<code class="text-[#ffe600]">theme</code>',
    `${lang} stale help reminder asks for theme`,
  );

  for (const blank of ["", "   ", "\t"]) {
    const transition = submit({ status: "active", step: 1 }, blank, lang);
    eq(
      transition.gate,
      "consumed",
      `${lang} blank input is swallowed with a reminder`,
    );
    eq(transition.state.step, 1, `${lang} blank input keeps the step`);
    eq(transition.effect.echo, blank, `${lang} blank input is echoed`);
    has(
      transition.effect.html,
      '<code class="text-[#ffe600]">ls</code>',
      `${lang} blank input reminder`,
    );
  }
}

// An empty answer never satisfies a step, and never accidentally completes it.
for (const lang of LANGS) {
  let state = { status: "active", step: 4 };
  const blank = submit(state, "", lang);
  eq(blank.gate, "consumed", `${lang} empty final answer does not complete`);
  eq(blank.state.status, "active", `${lang} empty final answer stays active`);
  state = submit(state, "   ", lang).state;
  eq(state.step, 4, `${lang} whitespace does not advance step 4`);
  eq(
    submit(state, "rabbithole", lang).state.status,
    "complete",
    `${lang} step 5 also accepts rabbithole`,
  );
}

// -----------------------------------------------------------------------------
// 7. Answer matching semantics are preserved
// -----------------------------------------------------------------------------
console.log("7. tutorialMatchesStep semantics pinned...");

const MATCH_MATRIX = [
  [0, "help", true],
  [0, "help me", true],
  [0, "HELP", true],
  [0, "  help  ", true],
  [0, "hel", false],
  [0, "helper", false],
  [0, "ls", false],
  [1, "ls", true],
  [1, "ls -la", true],
  [1, "l", false],
  [2, "cat manifesto.md", true],
  [2, "cat anything", true],
  [2, "cat", false],
  [2, "cat  x", true],
  [2, "catx", false],
  [3, "theme", true],
  [3, "theme amber", true],
  [3, "themeamber", false],
  [4, "snake", true],
  [4, "snake ", true],
  [4, "rabbithole", true],
  [4, "rabbithole 2", true],
  [4, "sna", false],
  [5, "help", false],
];
for (const [step, raw, expected] of MATCH_MATRIX) {
  eq(
    tutorialMatchesStep(step, raw),
    expected,
    `matches(${step}, "${raw}") === ${expected}`,
  );
}
// Case-insensitive matching is applied identically by the reducer.
eq(
  submit({ status: "active", step: 0 }, "  HELP  ", "en").gate,
  "proceed",
  "reducer matches case-insensitively",
);

// -----------------------------------------------------------------------------
// 8. Shape, purity and shell delegation
// -----------------------------------------------------------------------------
console.log("8. Purity + shell delegation...");

eq(TUTORIAL_IDLE.status, "idle", "TUTORIAL_IDLE status");
eq(TUTORIAL_IDLE.step, 0, "TUTORIAL_IDLE step");

const moduleSource = fs.readFileSync(
  new URL("../src/utils/terminal/tutorial.ts", import.meta.url),
  "utf8",
);
const code = moduleSource
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/\/\/[^\n]*/g, "");
for (const forbidden of [
  "document",
  "window",
  "localStorage",
  "sessionStorage",
  "setTimeout",
  "setInterval",
  "requestAnimationFrame",
  "require(",
]) {
  ok(
    !new RegExp(`\\b${forbidden.replace("(", "\\(")}`).test(code),
    `tutorial.ts must not reference ${forbidden}`,
  );
}
ok(!/^\s*import\s/m.test(code), "tutorial.ts must not import anything");
has(moduleSource, "Welcome to FUSUY OS v2.6", "module owns the tutorial copy");

const componentSource = fs.readFileSync(
  new URL("../src/components/TerminalOverlay.astro", import.meta.url),
  "utf8",
);
ok(
  componentSource.includes("tutorialReduce("),
  "component calls the extracted machine",
);
ok(
  !componentSource.includes("Welcome to FUSUY OS v2.6"),
  "component no longer owns the tutorial copy",
);
for (const gone of [
  "tutorialGate(",
  "advanceTutorial",
  "tutorialPhase",
  "tutorialAskHtml",
  "tutorialStepHtml",
  "tutorialReminderHtml",
  "tutorialDismissHtml",
  "tutorialCompleteHtml",
]) {
  ok(
    !componentSource.includes(gone),
    `component no longer defines/uses ${gone}`,
  );
}

// boot is idempotent: it never re-asks a running or finished tour.
for (const status of ["asking", "active", "dismissed", "complete"]) {
  const state = { status, step: 3 };
  const transition = tutorialReduce(state, { kind: "boot", lang: "en" });
  eq(transition.state, state, `boot on ${status} is a no-op`);
  eq(transition.effect.html, undefined, `boot on ${status} renders nothing`);
}

console.log(`\n✅ ALL ${checks} TUTORIAL MACHINE CHECKS PASSED (EXIT CODE 0)`);
