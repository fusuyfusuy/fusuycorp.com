# Audio Learning-Seam Audit — 7 Audio Slugs

**Scope:** `chiptune`, `bytebeat`, `euclidean-rhythms`, `theremin`, `granular-shredder`, `modem-telecom`, `audio-visualizer-3d`
**Date:** 2026-09-10 · **Auditor:** Audio Learning-Seam Auditor (direct inspection, no subagents)
**Sources:** `src/data/sandboxResources.ts` (EN), `src/i18n/sandboxResources.ts` (TR),
`src/components/sandboxes/{ChiptuneSynth,BytebeatSynth,EuclideanRhythmWheel,ThereminCanvas,GranularShredderCanvas,ModemTelecomCanvas,AudioVisualizer3DCanvas}.astro`,
`src/data/sandboxPlusModes.ts`, `tests/challenger-katex-vfs-symmetry.mjs`, `tests/verify-{chiptune,bytebeat,euclidean-audio,theremin-audio}.mjs`

## Health Score: 8.1/10 — Moderate

| Dimension | Score | Band |
|---|---|---|
| EN↔TR key/schema parity (counts, isPlus, URLs, math presence) | 10.0 | Exemplary |
| KaTeX formula plausibility (all 7 slugs) | 10.0 | Exemplary |
| Experiment↔UI fidelity, non-chiptune slugs (6 slugs) | 9.0 | Minor |
| TR/EN content drift (outcomes, formulas) | 9.0 | Minor |
| Test coverage for these slugs | 7.5 | Moderate |
| Chiptune plus-gating integrity (inverse of the physics-DP defect) | 5.5 | **Critical** |
| Resource URL liveness (10 unique audio URLs) | 5.5 | **Critical** |

Two Critical seams (dead URLs; chiptune gating/fidelity) keep this out of Minor territory despite
perfect structural parity and green KaTeX/VFS gates.

## F1 [Critical] Two dead resource URLs in chiptune (EN + TR share URLs)

Both files pin identical URLs, so one fix repairs both languages.

| URL | Result | Verdict |
|---|---|---|
| `https://archive.org/details/6581_sid` (MOS 6581 SID Datasheet) | **404**, body `<title>Internet Archive: Error</title>` (browser UA, no redirect) | Genuinely dead |
| `https://www.cs.cmu.edu/~music/mathews/papers/chowning.pdf` (Chowning FM paper) | **404**, Apache `Not Found`, 197-byte HTML body | Genuinely dead |
| `https://www.nesdev.org/wiki/APU` | 403 `Just a moment...` (Cloudflare bot challenge) | Bot-wall, keep — canonical documented URL, loads in real browsers |
| `https://mitpress.mit.edu/9780262681544/microsound/` | 403 `Access Denied` (Akamai vs curl) | Bot-wall, keep |
| 6 remaining URLs (webaudio spec, kragen bytebeat, Toussaint banff.pdf, Theremin wiki, ITU V.90, AMS Cooley–Tukey) | 200 | Healthy |

Verified replacements (curl, browser UA, this session):

- SID datasheet → `https://archive.6502.org/datasheets/mos_6581_sid.pdf`
  (`200 application/pdf`, 8.3 MB — the actual datasheet, a *better* match for the
  "MOS 6581 Sound Interface Device (SID) Datasheet" title than the dead archive.org item).
- Chowning FM paper → `https://www.aes.org/e-lib/browse.cfm?elib=1954`
  (`200 text/html`, ~556 KB — authoritative AES e-library entry for the exact cited paper;
  free alternative if a PDF is preferred: `https://ccrma.stanford.edu/software/snd/snd/fm.html`,
  verified 200, though the title/attribution would then need rewriting).

**Remediation:** retarget the two URLs in both `src/data/sandboxResources.ts:272-292` and
`src/i18n/sandboxResources.ts:249-278`. Add a URL-liveness check to CI — no existing test
covers link rot (see Coverage).

## F2 [Critical] Chiptune: 3 of 4 PLUS experiments instruct impossible actions

`ChiptuneSynth.astro` (1326 lines) contains **no** FM-modulation-depth control, **no**
Amiga LED hardware-filter button, and **no** wavetable/Channel-3 selector
(verified by case-insensitive grep for `fmdepth|fm-depth|modulation|led|hardwar|wavetable|channel3|organ|robot`
— only hits are the `plusDspTitle` string, an HTML comment, and a code comment about 2-operator FM).
Yet the learning data promises them:

- Exp 4 `YM2612 FM Metallic Overtones` (isPlus): "increase FM Modulation Depth to 1.8" —
  control does not exist. (Chip `fm` + preset `spacefm` exist and are plus-gated, so the
  first half is fine.)
- Exp 5 `Amiga Paula Linear Interpolation & Filter` (isPlus): "toggle the Amiga LED
  Hardware Filter button" — button does not exist.
- Exp 6 `Game Boy Custom Wavetable Synthesis` (isPlus): "select custom Organ/Robot
  wavetable on Channel 3" — no wavetable UI of any kind. (32-step mode *is* genuinely
  plus-gated via `steps-length-container`, `ChiptuneSynth.astro:327-336` + `updatePlusUI`.)
- Exp 3 `SID 6581 Resonant Filter Sweep` (isPlus): actionable — cutoff slider
  (200–12000 Hz covers 300–4000 Hz) and Q slider (1–18 covers Q=12) both live inside the
  plus-gated panel (`ChiptuneSynth.astro:241-257`). Only defect is preset naming (F4).

Adjacent overpromise in `src/data/sandboxPlusModes.ts:167-199` (chiptune `hasPlus:true` entry):
"Ring Modulation", "State-variable LP/BP/HP filter" (filter type is hardcoded
`lowpass`, `ChiptuneSynth.astro:543`; no type switcher), "Game Boy DMG Custom Wavetable",
and "4-Operator FM" (code comment says "YM2612 2-Operator FM Phase Modulation",
`ChiptuneSynth.astro:615`).

**Remediation (either half, consistently):** implement the three controls behind the plus
panel (FM depth slider, LED-filter toggle, wavetable selector) **or** rewrite exps 4–6
to use controls that exist; either way align `sandboxPlusModes.ts` copy (2-op vs 4-op,
fixed-lowpass vs LP/BP/HP, ring mod).

## F3 [Critical] Chiptune: non-PLUS experiments require PLUS-gated controls (inverse physics-DP defect)

The physics session found `hasPlus:true` regimes that were *not* gated. Chiptune has the
mirror image: the **entire** chip selector (`data-chip="nes|gameboy|sid|fm|amiga"`) and the
**entire** DSP rack (bitcrusher, cutoff, Q, duty, arpeggiator) live inside
`#chiptune-plus-panel`, hidden until `sandbox:plus-toggle`
(`ChiptuneSynth.astro:200-302,512-531`) — but two baseline experiments need them:

- Exp 1 `Cyberpunk 2084 Arpeggios` (no isPlus): "Select NES 2A03 chip" (selector hidden
  in baseline; default chip happens to be `nes`, so the outcome is audible but the step
  is unactionable) and "enable 60Hz Arpeggiator" (arp buttons, `ChiptuneSynth.astro:270-279`,
  strictly plus-gated). Tempo 140 BPM ✓ (slider 60–220, baseline).
- Exp 2 `Arcade Boss Battle Groove` (no isPlus): "adjust the Bitcrusher slider to 4 bits"
  (`#slider-bits` 1–8, `ChiptuneSynth.astro:232-239`, strictly plus-gated). Base preset
  `boss` ✓ baseline.

**Remediation:** set `isPlus:true` on both experiments in EN **and** TR (challenger asserts
`isPlus` parity, so both files must change together), matching the marketed
"32-Step Tracker & Bitcrusher" plus feature — or hoist chip/arpeggiator/bitcrusher controls
to the baseline panel.

## F4 [Minor] Chiptune preset-name drift (EN + TR)

Learning data vs `data-preset` buttons / visible labels:

| Learning text | Component (`ChiptuneSynth.astro`) |
|---|---|
| 'Cyberpunk 2084' | `data-preset="cyber"`, label CYBERPUNK (`:185`) |
| 'Arcade Boss Battle' | `data-preset="boss"`, label ARCADE BOSS (`:193`) |
| 'Dungeon Crawl' | `data-preset="dungeon"`, label DUNGEON (`:189`) |
| 'Space Invaders FM' | `data-preset="spacefm"`, label SPACE FM (`:296`) |
| 'Castlevania Baroque' | `data-preset="castlevania"`, label CASTLEVANIA (`:292`) |

**Remediation:** use the exact on-screen names in `instruction` strings (both languages).

## F5 [Moderate] Modem canvas is unlocalized — TR instruction names a button that doesn't exist

- TR instruction (`src/i18n/sandboxResources.ts:672`): "FSK kutusuna 'MERHABA DUNYA' yazın
  ve **GÖNDER**'e basın." The transmit button is hardcoded `SEND` in **both** languages
  (`ModemTelecomCanvas.astro:94-96`).
- Root cause: the whole `labels` i18n block (`ModemTelecomCanvas.astro:9-31`) is **dead code**
  — `labels` is defined once and referenced zero times; title, handshake, transmit, stop,
  and tip strings are all hardcoded English in the template. (EN instruction "click SEND" ✓.)
- Values otherwise check out: `maxlength=24` fits both 'HELLO WORLD' (11) and 'MERHABA DUNYA' (12);
  Bell 202 mark/space 1200/2200 Hz confirmed (`ModemTelecomCanvas.astro:273-276`); FSK input box exists.

**Remediation:** wire `labels` into the template (both langs) and fix the TR instruction to
match the rendered label — or, if EN-only UI is intended, rewrite the TR instruction to say SEND.

## F6 [Minor] Euclidean: "Track 1 / Track 2" vs KICK / SNARE / HIHAT / BASS (EN + TR)

UI rings are named KICK/SNARE/HIHAT/BASS with Hits (1–16) and Steps (2–16) sliders
(`EuclideanRhythmWheel.astro:101-144`); there are no "Track 1/2" labels. The prescribed
E(3,8) and E(5,16) are both reachable (SNARE even defaults to 3 hits / 8 steps), and presets
include Tresillo 3:8 (`data-preset="tresillo"`), so the experiment works — the mapping is
just ambiguous. Label mentions "Bossa Nova" but no such preset exists (instruction is manual,
so no breakage).

**Remediation:** "Set KICK to E(3,8) (3 Hits / 8 Steps) and SNARE to E(5,16)" (both languages).

## Verified healthy (no action)

- **Parity:** per-slug experiment counts identical EN↔TR — chiptune 6 (4 isPlus),
  all others 1 (0 isPlus); resource counts identical (4/1/1/1/1/1/1); URL strings identical;
  `mathFormula` present on all 7 in both files. Challenger suite re-run this session: **PASS**
  (64 display + 6 inline KaTeX, 0 errors; 32/32 symmetry; 32/32 VFS + physical pages).
- **Formulas:** 6/7 byte-identical across languages; euclidean differs only by legitimate
  localization (`pulses/steps` → `vuruş/adım`) — both parse under KaTeX. All 7 are plausible
  (pulse-duty sign function + Chowning FM + LFSR polynomial; Heikkilä-style bytebeat mod-256;
  Bjorklund E(k,n); exponential theremin map + feedback delay; Hann window; QAM s(t); DFT + Lissajous pair).
- **Fidelity spot-checks, all passing:** bytebeat 'Viznut DNB Beat' preset + 8000 Hz option
  (`BytebeatSynth.astro:190,227-235`); theremin 'Hirajoshi (Japan)' + delay 75% within 0–85%
  (`ThereminCanvas.astro:84,124`); granular 'Crystal Bells' + 180 ms / 60 / 0.8 all inside
  slider ranges (`GranularShredderCanvas.astro:76,98,106,114`); visualizer LISSAJOUS mode +
  'Synthwave Arp' (`AudioVisualizer3DCanvas.astro:74,98`); all 14 physical pages exist.
- **Plus scoping correct elsewhere:** only chiptune carries isPlus among the 7 (matches
  `sandboxPlusModes.ts`: chiptune `hasPlus:true`, bytebeat explicit `hasPlus:false` +
  no-plus notice; other five audio slugs absent from the plus table, consistent with zero
  `isPlusMode/plusRegime` refs in their components). No physics-DP-style phantom gating here —
  the defect runs the opposite direction (F3).

## Coverage (tests/challenger-katex-vfs-symmetry.mjs + verify-*.mjs)

- Challenger covers all 7 slugs generically (KaTeX parse, structural parity, VFS/pages) — green,
  re-run this session. It does **not** check URL liveness or experiment↔UI fidelity, which is
  exactly how F1–F4 survive green CI.
- Dedicated engine verify scripts exist and pass for 4/7: `verify-chiptune.mjs`,
  `verify-bytebeat.mjs`, `verify-euclidean-audio.mjs`, `verify-theremin-audio.mjs`
  (all re-run exit 0 this session).
- **Gap:** `granular-shredder`, `modem-telecom`, `audio-visualizer-3d` have no dedicated
  verify script. Recommend one fidelity test per slug asserting each named control/preset
  in learning data exists in the component (button `data-*`, slider id + range coverage),
  plus a shared URL-liveness job for all resource links.

## Remediation priority

1. F1 — retarget 2 chiptune URLs (both files; 4-line change, highest user-facing breakage).
2. F2/F3 — chiptune experiments: flag exps 1–2 `isPlus:true` (EN+TR) and either build the
   three phantom PLUS controls or rewrite exps 4–6; fix preset names (F4) in the same edit.
3. F5 — wire modem `labels` into template; fix TR GÖNDER→SEND mismatch.
4. F6 — euclidean track-name wording (both languages).
5. Coverage — fidelity assertions + link-liveness job so F1–F4 class defects fail CI.
