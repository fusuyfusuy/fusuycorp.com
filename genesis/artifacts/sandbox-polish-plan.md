# Sandbox Universal Polish & Zero-Jank Hardening Plan

## 🎯 Objectives
Systematically upgrade all 32 computational sandboxes to eliminate memory leaks during Astro View Transitions, deliver razor-sharp high-DPI Retina rendering, and provide full Turkish/English bilingual UI support across all floating HUD control panels.

---

## 🏗️ Technical Architecture & Approach

### 1. Universal Lifecycle Teardown (`astro:before-swap`)
Across every `src/components/sandboxes/*.astro` component:
- Track active `rafId` (RequestAnimationFrame ID) and `intervalId` timers.
- Track active `audioCtx: AudioContext | null`.
- Attach `document.addEventListener('astro:before-swap', cleanup, { once: true })`.
- Inside `cleanup()`:
  - `cancelAnimationFrame(rafId)`
  - `clearInterval(intervalId)` / `clearTimeout(timeoutId)`
  - `window.removeEventListener('resize', resizeHandler)`
  - `if (audioCtx && audioCtx.state !== 'closed') audioCtx.close()`

### 2. High-DPI Retina Display Scaling (`devicePixelRatio`)
- In each component's `resize()` function:
  ```typescript
  const dpr = Math.min(window.devicePixelRatio || 1, 2); // Cap at 2x for optimal fill-rate performance
  const rect = container.getBoundingClientRect();
  canvas.width = Math.floor(rect.width * dpr);
  canvas.height = Math.floor(rect.height * dpr);
  canvas.style.width = `${rect.width}px`;
  canvas.style.height = `${rect.height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); // Scale 2D context coordinates
  ```

### 3. Bilingual HUD UI Localization (`lang?: 'tr' | 'en'`)
- Mirror the proven `VictoryProoferCanvas.astro` dictionary pattern across sandboxes 1–31:
  ```astro
  ---
  interface Props {
    lang?: 'tr' | 'en';
  }
  const { lang = 'tr' } = Astro.props;
  const labels = {
    tr: { title: "...", reset: "SIFIRLA", audioOn: "🔊 SES: AÇIK", audioOff: "🔇 SES: KAPALI", ... },
    en: { title: "...", reset: "RESET", audioOn: "🔊 AUDIO: ON", audioOff: "🔇 AUDIO: OFF", ... }
  }[lang];
  ---
  ```
- Update all 32 TR pages (`src/pages/sandboxes/*.astro`) to pass `lang="tr"`.
- Update all 32 EN pages (`src/pages/en/sandboxes/*.astro`) to pass `lang="en"`.

---

## 📁 Files Touched
1. `src/components/sandboxes/*.astro` (32 components)
2. `src/pages/sandboxes/*.astro` (32 Turkish pages)
3. `src/pages/en/sandboxes/*.astro` (32 English pages)
4. `tests/verify-build.mjs` (Add test assertions for `astro:before-swap` and `lang` prop presence)

---

## 🧪 Verification Contract
1. `node tests/verify-build.mjs` passes with **exit code 0** across all 80 static routes.
2. Automated static analysis verifies that 100% of sandbox components contain `astro:before-swap` teardown logic and `lang` prop support.
3. Zero TypeScript or build errors in Astro compiler.
