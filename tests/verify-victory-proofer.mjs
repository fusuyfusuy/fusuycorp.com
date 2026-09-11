import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

console.log("--- VERIFYING VICTORY PROOFER CRYPTOGRAPHIC & UI INVARIANTS ---");

const filePath = path.resolve(
  "src/components/sandboxes/VictoryProoferCanvas.astro",
);
assert.ok(fs.existsSync(filePath), "VictoryProoferCanvas.astro must exist");

const code = fs.readFileSync(filePath, "utf-8");

// 1. Container & Elements
assert.ok(
  code.includes('data-sandbox-container="victory-proofer"'),
  "Must maintain Option A container contract",
);
assert.ok(
  code.includes('id="token-input"'),
  "Must have token input #token-input",
);
assert.ok(
  code.includes('id="btn-verify"'),
  "Must have verify button #btn-verify",
);
assert.ok(
  code.includes('id="btn-autofill"'),
  "Must have autofill button #btn-autofill",
);
assert.ok(
  code.includes('id="btn-clipboard"'),
  "Must have clipboard paste button #btn-clipboard",
);

// 2. No blocking alert() & presence of in-card notice banner
assert.ok(!code.includes("alert("), "Must NEVER call blocking window.alert()");
assert.ok(
  code.includes('id="proofer-notice-banner"'),
  "Must have in-card notice banner #proofer-notice-banner",
);
assert.ok(
  code.includes('id="proofer-notice-msg"'),
  "Must have notice message text holder #proofer-notice-msg",
);
assert.ok(
  code.includes('id="proofer-notice-close"'),
  "Must have notice close button #proofer-notice-close",
);

// 3. Cryptographic Certificate Badge Export
assert.ok(
  code.includes('id="btn-copy-cert"'),
  "Must have copy certificate button #btn-copy-cert",
);
assert.ok(
  code.includes("YUSUF.OS VICTORY CERTIFICATE (SELF-REPORTED)"),
  "Must format victory certificate box, honestly labelled self-reported",
);
assert.ok(
  code.includes("HMAC-SHA256 CHECKSUM VERIFIED"),
  "Certificate must cite HMAC-SHA256 verification",
);
// Regression guards for ADR-005 REVISION: the token is tamper-EVIDENT, not tamper-PROOF.
// The signing key ships in the client bundle, so the UI must never claim authenticity or privilege.
assert.ok(
  !code.includes("KERNEL ROOT"),
  "Certificate must not claim a KERNEL ROOT clearance it cannot grant",
);
assert.ok(
  !code.includes("OFFICIAL VICTORY CERTIFICATE"),
  "Certificate must not claim to be OFFICIAL",
);
assert.ok(
  !/mathematically verified/i.test(code),
  "Success copy must not claim mathematical proof of authenticity",
);
assert.ok(
  code.includes("labels.disclaimer"),
  "Must render the honest scope disclaimer (format + checksum only)",
);

// 4. WebAudio chime & Teardown
assert.ok(
  code.includes("playVictorySound"),
  "Must define WebAudio victory chime synthesizer",
);
assert.ok(
  code.includes("victoryAudioCtx.close()"),
  "Must close AudioContext in cleanup",
);
assert.ok(
  code.includes("cancelAnimationFrame(confettiRafId)"),
  "Must cancel animation frame in cleanup",
);
assert.ok(
  code.includes("astro:before-swap"),
  "Must register astro:before-swap cleanup listener",
);

console.log("✓ All Victory Proofer invariants verified successfully (Exit 0)");
