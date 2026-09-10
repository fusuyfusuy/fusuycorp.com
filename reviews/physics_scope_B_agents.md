# Physics Scope B Audit: Agents & Deformables (BoidsCanvas + SoftbodyJellyCanvas)

- Targets: `src/components/sandboxes/BoidsCanvas.astro` (1628 lines), `src/components/sandboxes/SoftbodyJellyCanvas.astro` (554 lines), `tests/verify-boids.mjs` (747 lines)
- Method: direct read of both components in full + `tests/verify-boids.mjs`; regex probes for `isFinite` / `NaN` / `devicePixelRatio` / `pointercancel` / `parseInt|parseFloat`; ran repo suite `node tests/verify-boids.mjs` → all 7 sections pass (exit 0).
- Rubric: Critical <7 · Moderate 7–8.4 · Minor 8.5–9.4 · Exemplary 9.5–10.

## Scores

| Target | Correctness | Robustness | Performance | Security | Mean |
|---|---|---|---|---|---|
| BoidsCanvas | 9.0 (Minor) | 7.5 (Moderate) | 8.7 (Minor) | 9.8 (Exemplary) | 8.8 |
| SoftbodyJellyCanvas | 8.0 (Moderate) | 7.3 (Moderate) | 8.5 (Minor) | 9.8 (Exemplary) | 8.4 |
| **Scope B Health** | | | | | **8.6 (Minor)** |

## 1. Correctness

### BoidsCanvas — 9.0 (Minor)
- Reynolds steering is textbook-correct (`BoidsCanvas.astro:781-836`): separation normalized then `maxSpeed`-scaled and truncated to `maxForce*1.5`; alignment/cohesion truncated to `maxForce`; combined as `w_s·F_sep + w_a·F_ali + w_c·F_coh` (`:835-836`), matching the vault LaTeX formula the test pins.
- Spatial hash grid guarantee holds: `CELL_SIZE = 60 ≥ perceptionRadius = 55.0` (`:441`), 3×3 neighborhood search (`:605-607`, `:668-778`); repo test §F proves any in-radius pair is ≤1 cell apart.
- STARFLAG topological k=7 insertion sort for `starlings` (`:609-665`) matches ground-truth top-7 in test §D, including sparse (<7) and duplicate-distance edge cases. Coherence index `|ΣV|/Σ|V|` (`:966-978`) verified for sync (=1.0) and opposing (=0.0) flocks.
- Species logic (hawk hunt §G, abyssal drag/flare §H, multibiome §I) and 100-step × 6-regime longevity sim (test §7) all pass.
- Deductions: integration is semi-implicit Euler with **no dt normalization** (`:904-964`; one step per rAF) so sim speed scales with refresh rate; thermal wind calls `Date.now()` **per boid per frame** (`:853`) — non-deterministic and wasteful (see F3).

### SoftbodyJellyCanvas — 8.0 (Moderate)
- Verlet integration is correct: `(x − oldX)·damping + gravity`, gravity pre-divided by `subSteps` (`:180-195`, `:414-420`); spring projection splits correction ½/½, respects `pinned`, guards exact-zero `dist` (`:213-232`); 6 substeps × full spring set is adequate stiffness iteration for the small lattices (16-pt blob = 48 springs, 24-pt mega blob = 72).
- **Dead controls (correctness gap):** frontmatter labels advertise `pressure`, `damping`, `clear`, `dropJelly` (`:13-17`, `:23-27`) but the HUD wires only stiffness + gravity sliders (`:86-103`) — there is **no pressure/area-preservation force and no damping control** in the sim (`damping = 0.992` hard-coded, `:164`). Cross-brace springs (`:265-268`) substitute structurally, but anything asserting a pressure slider will fail.
- Frame-rate dependence: no dt clamp — `render(now)` ignores `dtMs` except for the FPS counter (`:399-408`), so 120 Hz displays run the sim ~2× faster. Stiffness slider max 0.9 applied once per substep × 6 iterations has no analyzed stability bound.

## 2. Robustness

### BoidsCanvas — 7.5 (Moderate)
- **F1 — unclamped slider parsing, zero NaN guards.** `countSlider` uses raw `parseInt` (`:1444-1451`): a `NaN` value makes `boidCount = NaN`, `initFlock(NaN)` runs zero iterations, and both sim and render loops go blank while the ticker displays "NaN" — with no recovery path. `sep/ali/coh/speed` use raw `parseFloat` (`:1453-1475`): `NaN` weights poison `accX/accY` irreversibly (no `isFinite` check anywhere in the file — probe-confirmed). Div-by-zero is guarded (`mag > 0`, `d > 0`, `dist > 0`), but NaN ingress is not.
- **F2 — no DPR handling** (`resize`, `:550-556`): `canvas.width = rect.width` in CSS px → blurry on HiDPI; zero-size container yields a degenerate grid (only `Math.max(1, …)` prevents a crash).
- **F3 — incomplete teardown** (`:1607-1623`): removes `resize`/`keydown`/`mouseup` only. Canvas `mousemove/mousedown/mouseleave/touch*`, all slider/mode/regime/preset/button listeners, and the container `sandbox:plus-toggle` listener (`:1289-1291`) are never removed — re-`initBoids()` on the same DOM (Astro `page-load` double-fire, HMR) stacks duplicates.
- Touch is single-touch only (`touches[0]`, `:1377-1415`); mouse uses legacy mouse events rather than Pointer Events, so pen/pointer edge cases differ. Audio is well-capped (`MAX_VOICES = 6`, `:472`), created on user gesture, closed on teardown (`:1615-1621`).

### SoftbodyJellyCanvas — 7.3 (Moderate)
- Same F1 pattern: `parseFloat` without `isFinite`/clamp (`:315-323`) — `NaN` stiffness makes every `solve()` factor `NaN` and the lattice never recovers. `Point.update` has no `isFinite` guard.
- Same F2: `resize` (`:383-389`) ignores `devicePixelRatio`; bodies stranded offscreen after a shrink rely on gradual boundary-clamp recovery.
- **Missing `pointercancel`** (probe-confirmed absent): drag uses `pointerdown` + window `pointermove`/`pointerup` (`:342-380`); a touch interruption leaves `draggedPoint` stuck, tethering a node to a stale cursor. Single-touch only (one `draggedPoint`).
- Teardown (`:532-548`) removes `keydown`/`pointerdown/move/up`/`resize` but not spawn-button, slider, kick/reset, or HUD toggle/header listeners (`:306-334`, `:512-520`) — same re-init duplication, smaller blast radius than Boids.
- No audio surface → no `audioCtx` risk. `spawnShape` falls through silently on unknown `data-shape` (safe default, arguably silent).

## 3. Performance

### BoidsCanvas — 8.7 (Minor)
- Exemplary base: SoA `Float32Array`/`Uint8Array` buffers preallocated to `MAX_BOIDS = 800` (`:418-430`), preallocated grid + shared k=7 scratch buffers, distSq-compare-before-sqrt (`:679-682`), zero heap allocation in the hot loop (test asserts no `new Vector(`, no thermal array alloc).
- Costs: obstacle repulsion is **O(N·M)** with a `Math.hypot` per pair (`:839-849`) — 600 boids × 150 capped obstacles ≈ 90k hypot/frame worst case; `Date.now()` per boid per frame in thermal (`:853`); per-boid template-string alloc for the abyssal halo (`:1086`); `save/translate/rotate/restore` per boid (fine ≤600, but the dominant cost); count-slider `input` fires full `initFlock` respawn per tick while dragging (`:1444-1451`).

### SoftbodyJellyCanvas — 8.5 (Minor)
- Scale makes everything cheap (~5 bodies × ≤25 pts, ≤~250 springs, 6 substeps ≈ <2k solves/frame). Class-instance Points/Springs instead of TypedArrays is the wrong shape for a deformables engine but immaterial here.
- Nit-level allocs: `forEach` closure chains ×3 per substep ×6 (`:415-420`), per-body `b.color + '44'` string concat (`:450`), full-grid background strokes (~w/40 + h/40 paths, `:429-434`) — all negligible, flagged only so they are not cargo-culted into a larger engine.

## 4. Security — 9.8 / 9.8 (Exemplary, both)
- No `innerHTML`, no `eval`, no URL/query parsing, no persistence. Boids writes via `textContent` only; jelly assigns `className` from constants and matches `data-shape` against fixed strings. Only `any`-cast is `e.detail?.active` coerced with `Boolean()` (`:1289-1291`) — no injection surface. Nothing to remediate.

## Remediations (ordered by severity)
1. **Clamp + finite-guard every slider** (F1, both files): `const v = parseFloat(...); if (!Number.isFinite(v)) return; v = Math.min(max, Math.max(min, v));` at `BoidsCanvas.astro:1444-1475`, `SoftbodyJellyCanvas.astro:315-323`; add a per-frame `isFinite` sentinel that respawns a boid / re-pins a node instead of propagating NaN.
2. **DPR-aware resize** (F2): scale `canvas.width/height` by `devicePixelRatio` (cap 2) + `ctx.setTransform(dpr,0,0,dpr,0,0)` at `BoidsCanvas.astro:550-556`, `SoftbodyJellyCanvas.astro:383-389`.
3. **Complete teardown** (F3): track all listeners (or use `AbortController` per init) covering canvas mouse/touch, sliders, mode/regime/preset buttons, `sandbox:plus-toggle`, HUD/key handlers; symmetric fix at `BoidsCanvas.astro:1607-1623`, `SoftbodyJellyCanvas.astro:532-548`.
4. **Deterministic, cheaper stepping** (Boids): hoist one `now` per frame out of `applySteeringForces` (`:853`); normalize by dt (fixed-step accumulator); replace per-pair `Math.hypot` in obstacle loop (`:839-849`) with distSq compare + sqrt-on-hit; debounce `initFlock` on count-slider drag.
5. **Jelly contract fix + drag hardening**: either implement the advertised pressure force + damping slider or delete the dead `pressure/damping/clear/dropJelly` labels (`:13-27`); handle `pointercancel` alongside `pointerup` (`:377-380`); clamp `gravity/subSteps` effect or add a dt clamp so 120 Hz ≠ 2× speed.
