# Scope C Audit — Continuum & Chaos: DoublePendulum + FluidDynamics

Auditor: Physics Scope C · Workspace: `/home/devhax/projects/fusuyfusuy/yusufakcakaya.com`
Targets: `src/components/sandboxes/DoublePendulumCanvas.astro` (~1238 lines),
`src/components/sandboxes/FluidDynamicsCanvas.astro` (~529 lines),
`tests/verify-double-pendulum.mjs`
Verification run: `node tests/verify-double-pendulum.mjs` → EXIT 0, all 4 sections pass
(RK4 drift 0.0000% over 500 steps; Lyapunov Δ 1e-5 → 23.62 rad over 1500 steps).

## Health Score: 7.6 / 10 — Moderate

Correct physics cores (RK4 + Stam solver both structurally sound), but frame-rate-coupled
timesteps, a basin-map parameter mismatch, fluid listener leaks, and per-frame string/GC
pressure keep it out of Minor territory. No security concerns.

## Dimension scores

| Dimension | Pendulum | Fluid | Notes |
|---|---|---|---|
| 1 Correctness | 8.0 | 7.5 | RK4 eqs + energy verified; basin lengths mismatch; fixed-dt CFL saturation in fluid |
| 2 Robustness | 7.5 | 6.5 | No NaN guards either file; fluid leaks canvas/control listeners on re-init; fluid ignores DPR + pointercancel |
| 3 Performance | 8.0 | 7.0 | Zero-GC RK4 (static Float64Array) is good; shadowBlur/frame + hsla-per-cell are the hot spots |
| 4 Security | 10 | 10 | No innerHTML/sinks, textContent-only, no network, local audio graph only |

## Findings

### C1 [Moderate] Basin map integrates a different pendulum than the live sim
- `DoublePendulumCanvas.astro:434-435` (live `r1=145, r2=135`) vs `:643-644`
  (basin `d1=140*(…)`, `d2=130*(…)`; `:646-647` also hardcode 130/140 and `g=9.8`).
- The click-to-init basin (`:799-817`) therefore maps users onto flip-time boundaries of a
  shorter, differently-scaled system. Fix: derive basin constants from one shared
  `{r1, r2, m1, m2}` config (or promote `PendulumEntity.computeDeriv` for reuse).
- Secondary: basin uses explicit Euler at `dt=0.05 × 120` steps (`:652-655`) with a
  `|θ|>π` flip classifier (`:657`) — fine as a visualization, but label it "flip-time
  map", not a rigorous basin of attraction.

### C2 [Moderate] Both sims are frame-rate coupled (fixed step per rAF, no elapsed scaling)
- Pendulum `:1062-1070`: `dt = (0.04/10) * simSpeed` × 10 substeps per frame regardless
  of elapsed time. Fluid `:422`: `stepFluid(0.1)` once per frame regardless of elapsed.
- 120 Hz displays run both sims ~2× faster than 60 Hz. Upside: tab-switch can't cause a
  spiral of death (elapsed time is only used for FPS, `:1039-1048` / `:395-404`) — no dt
  clamp needed. Fix: accumulate real elapsed (clamped, e.g. ≤50 ms) and consume it in
  fixed-size substeps.

### C3 [Moderate] Fluid CFL is permanently saturated by design
- `FluidDynamicsCanvas.astro:214-215`: `dt0 = dt*N = 7.2` at the hardcoded `dt=0.1`
  (`:422`); burst injection writes `u,v = ±80` (`:299-307`) and drag adds unbounded
  `dx*1.5` (`:334-339`), so per-step displacement is hundreds of cells vs a CFL-stable
  ~1. Semi-Lagrangian clamping (`:220-225`) keeps it from exploding, but advection is
  effectively teleport-then-clamp. Fix: clamp injected velocity to `|u|,|v| ≤ N/dt0`
  (~≤10 for current dt) or scale drag by `1/(dt*N)`.

### R1 [Moderate] Fluid leaks listeners on every SPA re-init
- `FluidDynamicsCanvas.astro:345-359` (canvas `pointerdown`, window `pointermove/up`)
  and `:281-312` (palette/visc/diss/burst/clear) use anonymous closures that `cleanup`
  (`:506-524`) never removes — it only handles `keydown`, window move/up via
  `onMouseMove/onMouseUp`, and resize. After each `astro:page-load` re-init (`:527-528`)
  dye injection fires N× per pointer event. Fix: mirror the pendulum's named-handler +
  returned-cleanup pattern (`DoublePendulumCanvas.astro:1198-1215`, `:1218-1234`).

### R2 [Moderate] Fluid ignores DPR; both size canvas from the HUD-inclusive container
- Fluid `:371-376`: `canvas.width = rect.width` (CSS px, no DPR) → blurry on hiDPI;
  pendulum `:1019-1028` does this correctly with `devicePixelRatio`.
- Both measure `container.getBoundingClientRect()` where container includes the HUD
  panel, not the `.sandbox-canvas-wrapper` — backing-store/canvas-CSS mismatch,
  worst on mobile stacked layout. Fix: size from the wrapper's rect; add DPR to fluid.

### R3 [Minor] No NaN/Infinity guards on either state vector
- Pendulum guards only `denom !== 0` (`:471-473`); fluid's `linSolve` divisor
  (`:198`) can't be zero but nothing checks `isFinite` on `u/v/dens` or `w1/w2`.
  One NaN (e.g. `dx=NaN` from a synthetic pointer event, unbounded fling at
  `:774-791`) poisons the whole field permanently. Fix: cheap per-frame
  `isFinite` sentinel or clamp `|w|`, `|u/v|` at injection points.

### R4 [Minor] Pointer/touch gaps
- Pendulum has no `touch-action: none` (fluid sets it at `:151`), so touch-drags
  scroll the page on mobile despite `setPointerCapture` (`:724`). Conversely fluid
  handles no `pointercancel` (pendulum does at `:796`), so an interrupted touch
  leaves `isMouseDown` stuck true (`:315-359`). Fix: one line each.

### P1 [Moderate] Fluid allocates an `hsla()` string + parses `fillStyle` per live cell
- `FluidDynamicsCanvas.astro:434-459`: up to N² = 5184 cells × `hsla(…)` template +
  `fillRect` per frame. Fix: render into a single `ImageData` buffer with a palette
  LUT and one `putImageData` (basin code at `:682-689` already shows the pattern).

### P2 [Minor] Pendulum per-frame costs: `shadowBlur` + shared-static-k caveat
- `:1113-1119`: `shadowBlur = 16` on the bob every frame — one of the slowest canvas
  ops; restrict glow to single mode or cache via offscreen sprite.
- `:453-456` static `k1..k4` Float64Arrays are genuinely zero-GC and safe
  single-threaded, but any future concurrent use (two sim instances) would alias.
  Document or scope per-instance. (The alloc-heavy `derivatives()` at `:477-493` is
  backwards-compat only — hot path uses `computeDeriv` — no action needed.)
- Per-frame `rgba(6,7,9,α)` fade rect (`:1057-1060`) is one alloc/frame: negligible.

### M1 [Minor] Readout integrity nits (pendulum)
- Lyapunov λ baseline hardcodes `/0.0001` (`:1156`) but actual seed epsilons are
  `0.00002`-span (lyapunov, `:546`) and `0.0003`-span (swarm, `:558`) → λ offset.
- Drift % compares against `initialEnergy` captured at reset (`:564-566`) even after
  the user moves the gravity slider (`:891-894`) → meaningless ±% across g changes.
  Re-baseline on g/damping change.
- Pixel-unit dynamics (`r` in px mixed with `g≈9.8 m/s²`) mean the "J" readout
  (`:1140`) is scale-arbitrary, not SI — cosmetic, but don't present as joules.

### T1 [Minor] The verify test proves its own copy of the equations, not the shipped code
- `tests/verify-double-pendulum.mjs:70-118` re-implements `derivatives`/`rk4Step`
  locally and asserts on those; shipped `computeDeriv` (`:458-474`) is only covered
  by string-`includes` checks (`:42-49`). A sign-flip in the component would still
  pass. Fix: extract the integrator into an importable module (e.g.
  `src/lib/double-pendulum.ts`) used by both component and test.

### Audio teardown (pendulum, informational — no finding)
- `audioCtx.close()` on teardown (`:1211-1214`) is correct; `synthGain/synthFilter`
  aren't nulled and per-chime nodes (`:600-616`) rely on GC after `osc.stop`
  (explicit `onended → disconnect` would be tidier). Not scored.

## Remediation priority

1. R1 fluid listener cleanup (real leak, grows per navigation).
2. C1 basin constants (wrong-system map is user-visible misinformation).
3. C2 elapsed-time accumulator, both files (correctness on 120 Hz).
4. C3 velocity clamp at fluid injection points.
5. P1 ImageData fluid renderer.
6. R2 DPR + wrapper-rect sizing; R4 one-line pointer fixes; R3 finite guards; M1/T1.

## Score justification

Starts at 10; −1.0 for the two user-visible correctness defects (C1 basin mismatch,
C3 CFL saturation) plus frame-rate coupling (C2); −0.8 for fluid listener leak (R1)
and DPR/sizing (R2); −0.4 performance hot spots (P1, shadowBlur); −0.2 readout/test
nits (M1, T1). Security unblemished. **Final: 7.6 — Moderate.**
