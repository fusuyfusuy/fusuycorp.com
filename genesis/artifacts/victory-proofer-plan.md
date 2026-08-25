# Implementation Plan: Victory Proofer Sandbox (`/sandboxes/victory-proofer`)

## 🎯 Goal Description
Build a dedicated interactive sandbox game called **"Victory Proofer"** (`/sandboxes/victory-proofer` and `/en/sandboxes/victory-proofer`).
The page features an ultra-minimal, high-aesthetic cryptographic proof-of-victory input field. When any valid victory token (`RABBITHOLE-<TS>-<NONCE>-<SIG>`) is pasted, the page cryptographically verifies the HMAC-SHA256 signature, calculates the exact timestamp of victory, fires celebratory particle confetti, renders an authenticated Proof-of-Victory Certificate, and congratulates the user.

---

## 🏛️ Architecture & User Flow

```mermaid
graph TD
    A[User navigates to /sandboxes/victory-proofer] --> B[Minimalist Cyberpunk Input Vault]
    B --> C{Token in localStorage?}
    C -->|Yes| D[Show ⚡ Auto-Fill Stored Token Button]
    C -->|No| E[Waiting for User Input]
    E --> F[User Pastes Token & Clicks VERIFY / Hits Enter]
    D --> F
    F --> G{HMAC-SHA256 Signature Valid?}
    G -->|Valid| H[🎉 Confetti Explosion + WebAudio Victory Chime]
    H --> I[📜 Render Authenticated Proof-of-Victory Certificate]
    I --> J[Display Local Time, UTC Timestamp, Nonce, Clearance Level]
    G -->|Invalid| K[❌ Show Cryptographic Mismatch / Format Error]
```

---

## 🛠️ Proposed Changes

### 1. New Sandbox Component: `VictoryProoferCanvas.astro`
- **File**: `[NEW] src/components/sandboxes/VictoryProoferCanvas.astro`
- **Features**:
  - **Single Central Interaction**: Clean, high-contrast monospace input box with glowing borders.
  - **Auto-Paste / Auto-Fill**: Detects `yusuf_victory_token` in `localStorage` or clipboard.
  - **Instant Live Verification**: Real-time validation as the user types or pastes.
  - **Cryptographic Engine**: Reuses the deterministic HMAC-SHA256 validator (`verifyVictoryToken`) in `src/utils/terminal/rabbithole.ts`.
  - **Celebration Layer**: Built-in 2D canvas confetti & quantum particle burst.
  - **Certificate Component**: Renders a brutalist cryptographic certificate with timestamp, local time, nonce, and verification badge.

### 2. Dual-Language Sandbox Pages
- **File**: `[NEW] src/pages/sandboxes/victory-proofer.astro` (Turkish)
- **File**: `[NEW] src/pages/en/sandboxes/victory-proofer.astro` (English)
- Includes breadcrumbs, metadata, and seamless bilingual navigation.

### 3. Project Catalog & Educational Data Registration
- **File**: `[MODIFY] src/data/projects.ts` & `src/i18n/projects.ts`
  - Add `victory-proofer` entry to `projects` list under category `sandbox`.
- **File**: `[MODIFY] src/data/sandboxResources.ts` & `src/i18n/sandboxResources.ts`
  - Add educational theory regarding HMAC-SHA256, proof-of-work/proof-of-victory cryptographic tokens, and nonces.

---

## 🧪 Verification Plan

### Automated Verification
- Update `tests/verify-build.mjs` to assert:
  1. `/sandboxes/victory-proofer/index.html` and `/en/sandboxes/victory-proofer/index.html` static HTML generated.
  2. Input field, cryptographic validator, and auto-fill mechanics tested.
  3. Valid tokens from `rabbithole2.sh` authenticate and produce valid certificates.
  4. Invalid tokens are rejected with proper status codes.
  5. Full SSG static site build succeeds across all 80 routes with exit code 0.

### Manual Verification
- Navigate to `http://localhost:4321/sandboxes/victory-proofer`.
- Click `[ ⚡ Auto-Fill Stored Token ]` or paste `RABBITHOLE-...`.
- Verify instant confetti explosion, audio chime, and certificate rendering.
