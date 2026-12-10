import { SITE } from "../../config.ts";
import { SANDBOX_COUNT } from "../../sandboxes/constants.ts";
export type GameState =
  "idle" | "stage1_cipher" | "stage2_interrogation" | "stage3_ast_breach";
import { getTerminalDifficulty } from "./difficulty.ts";

// Obfuscated Internal System Keys & Entropy Derivation
const _0x_s_mask = [
  28, 15, 9, 15, 3, 5, 8, 27, 24, 24, 19, 14, 18, 21, 22, 31, 5, 29, 31, 20, 31,
  9, 19, 9, 5, 104, 106, 104, 108, 5, 9, 27, 22, 14, 5, 99, 98, 110, 105, 99,
  104,
];

export function getSecretSalt(): string {
  let s = "";
  for (let i = 0; i < _0x_s_mask.length; i++) {
    s += String.fromCharCode(_0x_s_mask[i] ^ 0x5a);
  }
  return s;
}

export const SECRET_SALT = getSecretSalt();

export const RABBITHOLE_STORAGE_KEYS = {
  RABBITHOLE_CLEARED: "_sys_k_c9",
  PROC_UNLOCKED: "_sys_p_8f",
  VICTORY_TOKEN: "_sys_vt_7a",
  VFS_DELTA: "_sys_vf_d2",
};

function _fnv32(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

// Pure RFC-compliant SHA-256 implementation (Zero dependencies, browser + node compatible)
function sha256Bytes(msgBytes: Uint8Array): Uint8Array {
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
    0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
    0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
    0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
    0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
    0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];

  const H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c,
    0x1f83d9ab, 0x5be0cd19,
  ];

  const l = msgBytes.length;
  const bitLen = l * 8;

  const padLen = l % 64 < 56 ? 56 - (l % 64) : 120 - (l % 64);
  const totalLen = l + padLen + 8;
  const padded = new Uint8Array(totalLen);
  padded.set(msgBytes, 0);
  padded[l] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(totalLen - 4, bitLen, false);

  const W = new Uint32Array(64);

  for (let i = 0; i < totalLen; i += 64) {
    for (let t = 0; t < 16; t++) {
      W[t] = view.getUint32(i + t * 4, false);
    }
    for (let t = 16; t < 64; t++) {
      const s0 =
        ((W[t - 15] >>> 7) | (W[t - 15] << 25)) ^
        ((W[t - 15] >>> 18) | (W[t - 15] << 14)) ^
        (W[t - 15] >>> 3);
      const s1 =
        ((W[t - 2] >>> 17) | (W[t - 2] << 15)) ^
        ((W[t - 2] >>> 19) | (W[t - 2] << 13)) ^
        (W[t - 2] >>> 10);
      W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
    }

    let a = H[0],
      b = H[1],
      c = H[2],
      d = H[3];
    let e = H[4],
      f = H[5],
      g = H[6],
      h = H[7];

    for (let t = 0; t < 64; t++) {
      const S1 =
        ((e >>> 6) | (e << 26)) ^
        ((e >>> 11) | (e << 21)) ^
        ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[t] + W[t]) | 0;
      const S0 =
        ((a >>> 2) | (a << 30)) ^
        ((a >>> 13) | (a << 19)) ^
        ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }

    H[0] = (H[0] + a) | 0;
    H[1] = (H[1] + b) | 0;
    H[2] = (H[2] + c) | 0;
    H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0;
    H[5] = (H[5] + f) | 0;
    H[6] = (H[6] + g) | 0;
    H[7] = (H[7] + h) | 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) {
    outView.setUint32(i * 4, H[i], false);
  }
  return out;
}

export function hmacSha256(keyStr: string, msgStr: string): string {
  const enc = new TextEncoder();
  let keyBytes: Uint8Array = enc.encode(keyStr);
  const msgBytes = enc.encode(msgStr);

  const blockSize = 64;
  if (keyBytes.length > blockSize) {
    keyBytes = sha256Bytes(keyBytes);
  }
  const paddedKey = new Uint8Array(blockSize);
  paddedKey.set(keyBytes);

  const oKeyPad = new Uint8Array(blockSize);
  const iKeyPad = new Uint8Array(blockSize);
  for (let i = 0; i < blockSize; i++) {
    oKeyPad[i] = paddedKey[i] ^ 0x5c;
    iKeyPad[i] = paddedKey[i] ^ 0x36;
  }

  const inner = new Uint8Array(blockSize + msgBytes.length);
  inner.set(iKeyPad, 0);
  inner.set(msgBytes, blockSize);
  const innerHash = sha256Bytes(inner);

  const outer = new Uint8Array(blockSize + 32);
  outer.set(oKeyPad, 0);
  outer.set(innerHash, blockSize);
  const outerHash = sha256Bytes(outer);

  return Array.from(outerHash)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

/**
 * Generate a victory token. The checksum is a tamper-EVIDENT integrity check, not an
 * authenticity proof: the signing key ships inside the client bundle, so anyone can mint
 * a valid token without solving the ARG. See ADR-005 REVISION (2026-09-11).
 */
export function generateVictoryToken(
  timestampSec: number = Math.floor(Date.now() / 1000),
  nonceHex: string | null = null,
): string {
  const tsHex = timestampSec.toString(16).toUpperCase().padStart(8, "0");
  let nonce = nonceHex;
  if (!nonce) {
    if (typeof crypto !== "undefined" && crypto.getRandomValues) {
      const randBytes = new Uint8Array(4);
      crypto.getRandomValues(randBytes);
      nonce = Array.from(randBytes)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase();
    } else {
      nonce = Math.floor(Math.random() * 0xffffffff)
        .toString(16)
        .toUpperCase()
        .padStart(8, "0");
    }
  }
  const payload = `${tsHex}:${nonce}`;
  const hmac = hmacSha256(SECRET_SALT, payload);
  const sig = hmac.slice(0, 8);
  return `RABBITHOLE-${tsHex}-${nonce}-${sig}`;
}

export function verifyVictoryToken(token: string): {
  valid: boolean;
  error?: string;
  timestampSec?: number;
  solveDateLocal?: string;
  solveDateIso?: string;
  nonce?: string;
} {
  if (!token || typeof token !== "string") {
    return { valid: false, error: "Token must be a non-empty string" };
  }

  const parts = token.trim().split("-");
  if (parts.length !== 4 || parts[0] !== "RABBITHOLE") {
    return {
      valid: false,
      error:
        "Malformed token structure. Expected: RABBITHOLE-<TS>-<NONCE>-<SIG>",
    };
  }

  const [_, tsHex, nonceHex, sigHex] = parts;
  if (
    !/^[0-9A-Fa-f]{8}$/.test(tsHex) ||
    !/^[0-9A-Fa-f]{8}$/.test(nonceHex) ||
    !/^[0-9A-Fa-f]{8}$/.test(sigHex)
  ) {
    return { valid: false, error: "Invalid hexadecimal segment formatting" };
  }

  const payload = `${tsHex.toUpperCase()}:${nonceHex.toUpperCase()}`;
  const expectedHmac = hmacSha256(SECRET_SALT, payload);
  const expectedSig = expectedHmac.slice(0, 8);

  if (sigHex.toUpperCase() !== expectedSig) {
    return {
      valid: false,
      error: "Cryptographic signature mismatch. Token is forged or invalid.",
    };
  }

  const timestampSec = parseInt(tsHex, 16);
  const solveDate = new Date(timestampSec * 1000);

  return {
    valid: true,
    timestampSec,
    nonce: "0x" + nonceHex.toUpperCase(),
    solveDateIso: solveDate.toISOString(),
    solveDateLocal: solveDate.toLocaleString("tr-TR", {
      timeZone: "Europe/Istanbul",
    }),
  };
}

export class RabbitholeGame {
  state: GameState = "idle";
  stage2Step = 0;

  getPromptText(lang: "tr" | "en" = "tr"): string {
    const isTr = lang === "tr";
    switch (this.state) {
      case "stage1_cipher":
        return isTr
          ? "🐇 [TAVŞAN DELİĞİ: SEVİYE 1/3] ❯ "
          : "🐇 [RABBITHOLE: LVL 1/3] ❯ ";
      case "stage2_interrogation":
        return isTr
          ? `⚡ [TAVŞAN DELİĞİ: SEVİYE 2/3 (${this.stage2Step}/7)] ❯ `
          : `⚡ [RABBITHOLE: LVL 2/3 (${this.stage2Step}/7)] ❯ `;
      case "stage3_ast_breach":
        return isTr
          ? "🧬 [TAVŞAN DELİĞİ: SEVİYE 3/3] ❯ "
          : "🧬 [RABBITHOLE: LVL 3/3] ❯ ";
      default:
        return "fusuy@workbench:~$ ";
    }
  }

  private triggerGlitch(): void {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("terminal-glitch", { detail: { duration: 600 } }),
      );
    }
  }

  start(lang: "tr" | "en" = "tr"): string {
    this.state = "stage1_cipher";
    this.stage2Step = 0;
    const isTr = lang === "tr";
    const isNew = getTerminalDifficulty() === "new";

    if (isTr) {
      const hintLineTr = isNew
        ? '[ŞİFRELEME: ROT13 | İPUCU: <code class="text-[#ffe600]">rot13 "IVOR PBQVAT"</code> yazın veya çözülen 2 kelimelik ifadeyi girin]'
        : '[ŞİFRELEME: YAKALANAN SEZAR ŞİFRESİ | Çözülen parolayı girin veya ipucu için <code class="text-[#ffe600]">ipucu</code> yazın]';
      return `
<div class="p-4 bg-black border-2 border-[#ff2a85] text-neutral-200 font-mono space-y-3">
  <div class="flex items-center justify-between text-[#ff2a85] font-black border-b border-neutral-800 pb-2">
    <span>🐇 // TAVŞAN DELİĞİ PROTOKOLÜ: ETKİNLEŞTİRİLDİ</span>
    <span class="text-xs bg-[#ff2a85] text-black px-2 py-0.5 font-bold">SEVİYE 1 / 3</span>
  </div>

  <p class="text-xs text-neutral-300">
    Standart kabuk ayrıcalıklarını aştınız ve <strong class="text-white">${SITE.domain}</strong> interaktif bilmece kabuğuna bağlandınız.
  </p>

  <div class="p-3 bg-neutral-900 border border-neutral-700 text-xs font-mono space-y-1.5">
    <div class="text-[#ffe600] font-bold">YAKALANAN ŞİFRELİ VERİ AKIŞI:</div>
    <div class="text-[#00f0ff] tracking-widest text-sm font-black bg-black/60 p-2.5 border border-neutral-800 text-center font-mono">
      "IVOR PBQVAT"
    </div>
    <div class="text-[11px] text-neutral-400">
      ${hintLineTr}
    </div>
  </div>

  <div class="flex items-center justify-between text-xs text-neutral-400 pt-1 border-t border-neutral-800">
    <span>İlerlemek için çözülen parolayı yazın</span>
    <span class="text-neutral-500">[İpuçları için <strong class="text-white">ipucu</strong>, çıkmak için <strong class="text-white">exit</strong> yazın]</span>
  </div>
</div>`;
    }

    const hintLineEn = isNew
      ? '[ENCRYPTION: ROT13 | HINT: Use <code class="text-[#ffe600]">rot13 "IVOR PBQVAT"</code> or type the decoded 2-word phrase]'
      : '[ENCRYPTION: INTERCEPTED CIPHERTEXT | Enter decoded passphrase or type <code class="text-[#ffe600]">hint</code> for clues]';

    return `
<div class="p-4 bg-black border-2 border-[#ff2a85] text-neutral-200 font-mono space-y-3">
  <div class="flex items-center justify-between text-[#ff2a85] font-black border-b border-neutral-800 pb-2">
    <span>🐇 // THE RABBITHOLE PROTOCOL: ACTIVATED</span>
    <span class="text-xs bg-[#ff2a85] text-black px-2 py-0.5 font-bold">LEVEL 1 / 3</span>
  </div>

  <p class="text-xs text-neutral-300">
    You have bypassed standard shell privileges and entered the interactive puzzle shell of <strong class="text-white">${SITE.domain}</strong>.
  </p>

  <div class="p-3 bg-neutral-900 border border-neutral-700 text-xs font-mono space-y-1.5">
    <div class="text-[#ffe600] font-bold">INTERCEPTED CYPHER TRANSMISSION:</div>
    <div class="text-[#00f0ff] tracking-widest text-sm font-black bg-black/60 p-2.5 border border-neutral-800 text-center font-mono">
      "IVOR PBQVAT"
    </div>
    <div class="text-[11px] text-neutral-400">
      ${hintLineEn}
    </div>
  </div>

  <div class="flex items-center justify-between text-xs text-neutral-400 pt-1 border-t border-neutral-800">
    <span>Type decoded passphrase to proceed</span>
    <span class="text-neutral-500">[Type <strong class="text-white">hint</strong> for clues or <strong class="text-white">exit</strong> to quit]</span>
  </div>
</div>`;
  }

  handleInput(
    input: string,
    lang: "tr" | "en" = "tr",
  ): { output: string; completed?: boolean; exit?: boolean; token?: string } {
    const raw = input.trim();
    const lower = raw.toLowerCase();
    const isTr = lang === "tr";
    const isNew = getTerminalDifficulty() === "new";

    // Global escape keywords to return back to standard shell
    if (
      lower === "exit" ||
      lower === "quit" ||
      lower === "back" ||
      lower === "q" ||
      lower === "abort" ||
      lower === "cancel" ||
      lower === "cikis" ||
      lower === "çıkış"
    ) {
      this.state = "idle";
      return {
        output: isTr
          ? '<div class="text-neutral-400 font-mono py-1">// Tavşan deliği bağlantısı kesildi. Unix kabuğuna dönüldü. Komutlar için <strong class="text-white">help</strong> yazın.</div>'
          : '<div class="text-neutral-400 font-mono py-1">// Rabbithole disconnected. Returned to Unix shell. Type <strong class="text-white">help</strong> for commands.</div>',
        exit: true,
      };
    }

    // Contextual Hint System
    const isHintReq =
      lower === "hint" ||
      lower === "ipucu" ||
      lower === "ipucu ver" ||
      lower === "yardim" ||
      lower === "yardım" ||
      lower === "help";
    if (isHintReq) {
      return { output: this.getContextualHint(lang) };
    }

    // LEVEL 1: Cipher Challenge
    if (this.state === "stage1_cipher") {
      if (lower.startsWith("rot13 ") || lower === "rot13") {
        const arg = raw
          .slice(5)
          .trim()
          .replace(/^["']|["']$/g, "");
        const decoded = (arg || "IVOR PBQVAT").replace(/[a-zA-Z]/g, (c) => {
          const base = c <= "Z" ? 65 : 97;
          return String.fromCharCode(
            ((c.charCodeAt(0) - base + 13) % 26) + base,
          );
        });
        const safeDecoded = decoded
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");
        return {
          output: isTr
            ? `<div class="p-2.5 bg-neutral-900 border border-[#00f0ff] font-mono text-xs space-y-1 my-1"><div class="text-[#00f0ff] font-bold">🔓 [ROT13 ÇIKTISI]: <span class="text-[#ffe600] tracking-widest">${safeDecoded}</span></div><div class="text-neutral-400 text-[11px]">Seviye 2'ye geçmek için çözülen parolayı doğrudan girin.</div></div>`
            : `<div class="p-2.5 bg-neutral-900 border border-[#00f0ff] font-mono text-xs space-y-1 my-1"><div class="text-[#00f0ff] font-bold">🔓 [ROT13 OUTPUT]: <span class="text-[#ffe600] tracking-widest">${safeDecoded}</span></div><div class="text-neutral-400 text-[11px]">Enter the decoded passphrase directly to unlock Level 2.</div></div>`,
        };
      }

      const normalized = lower.replace(/[^a-z]/g, "");
      const h = _fnv32(lower.trim());
      const isMatch =
        h === 0xec9bf6e5 ||
        h === 0x7c4d72b ||
        normalized === "vibecoding" ||
        lower.includes("vibe coding") ||
        lower.includes("vibe-coding");
      if (isMatch) {
        this.state = "stage2_interrogation";
        this.stage2Step = 1;
        this.triggerGlitch();
        return { output: this.renderStage2Question(1, lang, true) };
      } else {
        return {
          output: isTr
            ? isNew
              ? `<div class="text-red-400 font-mono text-xs">❌ Şifre uyuşmazlığı. İpucu: "IVOR PBQVAT" ifadesini ROT13 ile çözün (çalıştırın: 'rot13 "IVOR PBQVAT"'). İpuçları için <strong class="text-white">ipucu</strong>, çıkmak için <strong class="text-white">exit</strong> yazın.</div>`
              : `<div class="text-red-400 font-mono text-xs">❌ Şifre uyuşmazlığı. İpuçları için <strong class="text-white">ipucu</strong>, çıkmak için <strong class="text-white">exit</strong> yazın.</div>`
            : isNew
              ? `<div class="text-red-400 font-mono text-xs">❌ Cipher mismatch. Hint: Decode "IVOR PBQVAT" using ROT13 (run: 'rot13 "IVOR PBQVAT"'). Type <strong class="text-white">hint</strong> for clues or <strong class="text-white">exit</strong> to quit.</div>`
              : `<div class="text-red-400 font-mono text-xs">❌ Cipher mismatch. Type <strong class="text-white">hint</strong> for clues or <strong class="text-white">exit</strong> to quit.</div>`,
        };
      }
    }

    // LEVEL 2: 7-Question Interrogation Sequence
    if (this.state === "stage2_interrogation") {
      const step = this.stage2Step;
      const isCorrect = this.checkStage2Answer(step, lower);

      if (isCorrect) {
        if (step < 7) {
          this.stage2Step = step + 1;
          this.triggerGlitch();
          return { output: this.renderStage2Question(step + 1, lang, false) };
        } else {
          // All 7 questions cleared -> advance to Level 3 AST Breach
          this.state = "stage3_ast_breach";
          this.triggerGlitch();
          return { output: this.renderStage3Intro(lang) };
        }
      } else {
        return {
          output: isTr
            ? `<div class="text-red-400 font-mono text-xs">❌ Agent-7 cevabınızı reddetti. İpuçları için <strong class="text-white">ipucu</strong>, çıkmak için <strong class="text-white">exit</strong> yazın.</div>`
            : `<div class="text-red-400 font-mono text-xs">❌ Agent-7 rejects that answer. Type <strong class="text-white">hint</strong> for clues or <strong class="text-white">exit</strong> to quit.</div>`,
        };
      }
    }

    // LEVEL 3: AST Patch
    if (this.state === "stage3_ast_breach") {
      const h = _fnv32(lower.trim());
      const normH = _fnv32(lower.replace(/[\s_-]/g, ""));
      const isMatch =
        h === 0x99357622 ||
        h === 0x82f3780b ||
        h === 0xe1883798 ||
        h === 0xe79a663d ||
        normH === 0x99357622 ||
        normH === 0xe1883798 ||
        lower.includes("zero_jank") ||
        lower.includes("zero jank") ||
        lower.includes("zerojank");
      if (isMatch) {
        this.state = "idle";
        const token = generateVictoryToken();

        if (typeof localStorage !== "undefined") {
          localStorage.setItem(
            RABBITHOLE_STORAGE_KEYS.RABBITHOLE_CLEARED,
            "true",
          );
          localStorage.setItem(RABBITHOLE_STORAGE_KEYS.VICTORY_TOKEN, token);
        }
        this.triggerGlitch();

        return {
          output: this.renderVictoryBanner(lang, token),
          completed: true,
          token,
        };
      } else {
        return {
          output: isTr
            ? isNew
              ? `<div class="text-red-400 font-mono text-xs">❌ Yama sözdizimi reddedildi. Deneyin: <strong>patch ZERO_JANK</strong> veya ipucu için <strong class="text-white">ipucu</strong> yazın.</div>`
              : `<div class="text-red-400 font-mono text-xs">❌ Yama sözdizimi reddedildi. İpuçları için <strong class="text-white">ipucu</strong> yazın.</div>`
            : isNew
              ? `<div class="text-red-400 font-mono text-xs">❌ Patch syntax rejected. Try: <strong>patch ZERO_JANK</strong> or type <strong class="text-white">hint</strong> for clues.</div>`
              : `<div class="text-red-400 font-mono text-xs">❌ Patch syntax rejected. Type <strong class="text-white">hint</strong> for clues.</div>`,
        };
      }
    }

    // Default fallback
    this.state = "idle";
    return {
      output:
        '<div class="text-neutral-400 font-mono">// Returned to Unix shell.</div>',
      exit: true,
    };
  }

  private checkStage2Answer(step: number, lower: string): boolean {
    const trimmed = lower.trim();
    switch (step) {
      case 1: // Q1: Philosophy & Code Minimalism -> [B]
        return (
          trimmed === "b" ||
          lower.includes("zero") ||
          lower.includes("toybox") ||
          lower.includes("oyuncak")
        );
      case 2: // Q2: Search Engine Stack (Bountools) -> [B]
        return (
          trimmed === "b" ||
          lower.includes("fastapi") ||
          lower.includes("meili") ||
          lower.includes("redis")
        );
      case 3: // Q3: Cypherpunk Manifesto (Eric Hughes) -> [B]
        return (
          trimmed === "b" ||
          lower.includes("code") ||
          lower.includes("kod") ||
          lower.includes("crypto") ||
          lower.includes("kripto")
        );
      case 4: // Q4: Unix Philosophy (McIlroy & Ritchie) -> [B]
        return (
          trimmed === "b" ||
          lower.includes("one thing") ||
          lower.includes("tek bir") ||
          lower.includes("stream") ||
          lower.includes("akis")
        );
      case 5: // Q5: Canvas & WebAudio DSP Zero-Jank -> [B]
        return (
          trimmed === "b" ||
          lower.includes("typedarray") ||
          lower.includes("float32array") ||
          lower.includes("gc") ||
          lower.includes("canvas")
        );
      case 6: // Q6: Hacker Ethics (Eric S. Raymond) -> [B]
        return (
          trimmed === "b" ||
          lower.includes("wheel") ||
          lower.includes("tekerlek") ||
          lower.includes("share") ||
          lower.includes("paylas")
        );
      case 7: // Q7: The Builder's Mindset & Joy of Learning -> [A]
        return (
          trimmed === "a" ||
          lower.includes("curiosity") ||
          lower.includes("merak") ||
          lower.includes("tinker") ||
          lower.includes("kurcala") ||
          lower.includes("learn") ||
          lower.includes("ogren") ||
          lower.includes("build") ||
          lower.includes("insa")
        );
      default:
        return false;
    }
  }

  private getContextualHint(lang: "tr" | "en"): string {
    const isTr = lang === "tr";
    if (this.state === "stage1_cipher") {
      return isTr
        ? `<div class="p-3 bg-neutral-900 border border-[#ffe600] font-mono text-xs space-y-1 text-neutral-300 my-1"><div class="text-[#ffe600] font-bold">💡 [SEVİYE 1 İPUCU]:</div><div>Sezar ROT13 algoritması harfleri 13 basamak kaydırır. Terminalde <code class="text-[#00f0ff]">rot13 "IVOR PBQVAT"</code> yazarak doğrudan çözebilirsiniz.</div></div>`
        : `<div class="p-3 bg-neutral-900 border border-[#ffe600] font-mono text-xs space-y-1 text-neutral-300 my-1"><div class="text-[#ffe600] font-bold">💡 [LEVEL 1 HINT]:</div><div>ROT13 shifts alphabetic characters by 13 positions. Use terminal command: <code class="text-[#00f0ff]">rot13 "IVOR PBQVAT"</code> to decode immediately.</div></div>`;
    }

    if (this.state === "stage2_interrogation") {
      const step = this.stage2Step;
      const hintsTr: Record<number, string> = {
        1: `İpucu: /home/fusuy/manifesto.md dosyasını inceleyin. Aşırı framework kalabalığına karşı sıfır-takılma (zero-jank) felsefesi savunulur. (Doğru seçenek: B)`,
        2: `İpucu: /home/fusuy/projects/bountools.txt dosyasını okuyun. Bountools hızlı arama motoru FastAPI ve Meilisearch ile çalışır. (Doğru seçenek: B)`,
        3: `İpucu: 1993 Cypherpunk Manifestosu "Cypherpunks write code" (Cypherpunk'lar kod yazar) şiarını taşır. (Doğru seçenek: B)`,
        4: `İpucu: Unix Felsefesi'nin temeli "Tek bir işi yapan ve onu harika yapan küçük programlar" kuralıdır. (Doğru seçenek: B)`,
        5: `İpucu: /home/fusuy/projects/fusuy.txt dosyasını inceleyin. 60 FPS akıcılık saf TypedArray (Float32Array) ve Canvas2D/WebGL ile sağlanır. (Doğru seçenek: B)`,
        6: `İpucu: Eric S. Raymond'ın "Nasıl Hacker Olunur" rehberi tekerleği tekrar icat etmeyi beyin israfı sayar. (Doğru seçenek: B)`,
        7: `İpucu: En kalıcı öğrenme; merakla kurcalamak, korkusuzca denemek ve önemsediğin şeyleri inşa etmekle başlar. (Doğru seçenek: A)`,
      };
      const hintsEn: Record<number, string> = {
        1: `Hint: Inspect /home/fusuy/manifesto.md. The core rule prioritizes zero-jank and treating browser as a responsive toybox. (Correct: B)`,
        2: `Hint: Read /home/fusuy/projects/bountools.txt. Bountools search engine is powered by FastAPI and Meilisearch. (Correct: B)`,
        3: `Hint: Eric Hughes wrote: "Cypherpunks write code. We know that someone has to write software to defend privacy." (Correct: B)`,
        4: `Hint: Doug McIlroy established: "Write programs that do one thing and do it well. Write programs to work together." (Correct: B)`,
        5: `Hint: Inspect /home/fusuy/projects/fusuy.txt. 60 FPS performance is achieved via raw Float32Array TypedArrays and zero garbage collection. (Correct: B)`,
        6: `Hint: In ESR's hacker manifesto, re-inventing the wheel and solving already-solved problems is the ultimate waste. (Correct: B)`,
        7: `Hint: The most authentic growth comes from playful curiosity, tinkering, and building what matters to you. (Correct: A)`,
      };

      const msg = isTr
        ? hintsTr[step] || "Seçeneklerden birini girin: A, B veya C"
        : hintsEn[step] || "Type A, B, or C";
      return `<div class="p-3 bg-neutral-900 border border-[#ffe600] font-mono text-xs space-y-1 text-neutral-300 my-1"><div class="text-[#ffe600] font-bold">💡 [SEVİYE 2 (${step}/7) İPUCU]:</div><div>${msg}</div></div>`;
    }

    if (this.state === "stage3_ast_breach") {
      return isTr
        ? `<div class="p-3 bg-neutral-900 border border-[#ffe600] font-mono text-xs space-y-1 text-neutral-300 my-1"><div class="text-[#ffe600] font-bold">💡 [SEVİYE 3 İPUCU]:</div><div>Bozuk güvenlik jetonunu düzeltmek için doğrudan <code class="text-[#ffe600]">patch ZERO_JANK</code> veya <code class="text-[#ffe600]">ZERO_JANK</code> yazın.</div></div>`
        : `<div class="p-3 bg-neutral-900 border border-[#ffe600] font-mono text-xs space-y-1 text-neutral-300 my-1"><div class="text-[#ffe600] font-bold">💡 [LEVEL 3 HINT]:</div><div>To patch the corrupted AST security token, type <code class="text-[#ffe600]">patch ZERO_JANK</code> or simply <code class="text-[#ffe600]">ZERO_JANK</code>.</div></div>`;
    }

    return '<div class="text-neutral-400 font-mono text-xs">// No active hint available.</div>';
  }

  private renderStage2Question(
    step: number,
    lang: "tr" | "en",
    isInitial: boolean,
  ): string {
    const isTr = lang === "tr";

    const questionsTr: Array<{ title: string; q: string; opts: string[] }> = [
      {
        title: "SORU 1 (Felsefe & Kod Sadeliği)",
        q: "Arayüz kalabalığı ve hantal framework kodlarına karşı temel direktif nedir?",
        opts: [
          "[A] Tek bir buton için 50 NPM paketi yüklemek",
          "[B] Sıfır takılma (zero-jank), yazmadan önce kod silmek ve tarayıcıyı interaktif bir oyuncak kutusu olarak görmek",
          "[C] Mor gradyanlı sıkıcı SaaS panelleri yapmak",
        ],
      },
      {
        title: "SORU 2 (Arama Motoru Mimarisi)",
        q: "Akademik arama motoru Bountools'u çalıştıran çekirdek teknoloji yığını nedir?",
        opts: [
          "[A] Apache üzerinde 80 eklentili WordPress",
          "[B] FastAPI, Meilisearch tam metin indeksleme, Redis önbelleği ve Postgres",
          "[C] FrontPage 98 ile üretilmiş statik HTML",
        ],
      },
      {
        title: "SORU 3 (Cypherpunk Kökenleri)",
        q: "Eric Hughes'un 1993 Cypherpunk Manifestosu'na göre dijital gizlilik nasıl savunulur?",
        opts: [
          "[A] Hükümetlerden ve kurumlardan izin isteyerek",
          "[B] Cypherpunk'lar kod yazar ve açık kriptografi inşa eder",
          "[C] Kapalı kaynaklı kurumsal antivirüsler kurarak",
        ],
      },
      {
        title: "SORU 4 (Unix Felsefesi)",
        q: "McIlroy & Ritchie tarafından kurulan Unix Felsefesi'nin temel kuralı nedir?",
        opts: [
          "[A] Akla gelebilecek her özelliği barındıran monolitik programlar yapmak",
          "[B] Tek bir işi yapan ve onu harika yapan, metin akışlarıyla birleşen programlar yazmak",
          "[C] İkili (binary) tescilli protokollere ve gizli arka plan servislerine bağımlı olmak",
        ],
      },
      {
        title: "SORU 5 (Canvas & WebAudio DSP Zero-Jank)",
        q: `Bu tezgâhtaki ${SANDBOX_COUNT} kum havuzu simülasyonu nasıl takılmasız 60 FPS performans sağlar?`,
        opts: [
          "[A] Her 16 milisaniyede bir çalışan ağır React DOM güncellemeleriyle",
          "[B] Ham TypedArray'ler (Float32Array), saf Canvas2D/WebGL döngüleri ve sıcak karelerde sıfır çöp toplama (GC)",
          "[C] Flash eklentilerini WebAssembly ile taklit ederek",
        ],
      },
      {
        title: "SORU 6 (Hacker Etiği)",
        q: "Eric S. Raymond'ın 'Nasıl Hacker Olunur' rehberine göre insan zekasının en büyük israfı nedir?",
        opts: [
          "[A] Markdown formatında dokümantasyon yazmak",
          "[B] Tekerleği yeniden icat etmek ve çözülmüş bir problemi paylaşmak yerine sıfırdan tekrar çözmek",
          "[C] Kod editörlerinde monospace yazı tipi kullanmak",
        ],
      },
      {
        title: "SORU 7 (Öğrenme Yolculuğu ve Merak Zihniyeti)",
        q: "Yeni teknolojileri keşfeden ve yazılıma adım atan bir meraklı için en güçlendirici öğrenme yaklaşımı nedir?",
        opts: [
          "[A] Hata yapmaktan korkmadan kurcalamak, oyunsu bir merakla denemek ve önemsediğin projeleri inşa ederek öğrenmek",
          "[B] Her şeyi kusursuz ezberlemeden tek satır bile kod yazmaya cesaret edememek",
          "[C] Kendi hayallerini üretmek yerine sadece katı ve sıkıcı kalıplara hapsolmak",
        ],
      },
    ];

    const questionsEn: Array<{ title: string; q: string; opts: string[] }> = [
      {
        title: "QUESTION 1 (Philosophy & Code Minimalism)",
        q: "What is the primary directive regarding UI clutter and bulky framework code?",
        opts: [
          "[A] Import 50 NPM packages to render a single button",
          "[B] Zero jank, delete code before writing, and treat the browser as an interactive toybox",
          "[C] Build gray SaaS dashboards with purple linear gradients",
        ],
      },
      {
        title: "QUESTION 2 (Search Engine Architecture)",
        q: "What is the core backend stack powering the academic search engine Bountools?",
        opts: [
          "[A] WordPress with 80 plugins on Apache",
          "[B] FastAPI, Meilisearch full-text indexing, Redis cache, and Postgres",
          "[C] Static HTML generated via FrontPage 98",
        ],
      },
      {
        title: "QUESTION 3 (Cypherpunk Origins)",
        q: "According to Eric Hughes in the 1993 Cypherpunk Manifesto, how is digital privacy defended?",
        opts: [
          "[A] Asking governments and institutions for permission",
          "[B] Cypherpunks write code and deploy open cryptography",
          "[C] Installing closed-source proprietary antivirus suites",
        ],
      },
      {
        title: "QUESTION 4 (The Unix Philosophy)",
        q: "What is the foundational invariant of the Unix Philosophy established by McIlroy & Ritchie?",
        opts: [
          "[A] Build monolithic programs containing every conceivable feature",
          "[B] Write programs that do one thing and do it well, composing through text streams",
          "[C] Rely on binary protocols and hidden background daemons",
        ],
      },
      {
        title: "QUESTION 5 (Canvas & WebAudio DSP Zero-Jank)",
        q: `How do the ${SANDBOX_COUNT} sandbox simulations in this workbench achieve stutter-free 60 FPS performance?`,
        opts: [
          "[A] Heavy React DOM reconciliation cycles every 16ms",
          "[B] Raw TypedArrays (Float32Array), pure Canvas2D/WebGL loops, and zero GC allocations in hot frames",
          "[C] Emulating Flash applets in WebAssembly",
        ],
      },
      {
        title: "QUESTION 6 (Hacker Ethics)",
        q: "In Eric S. Raymond's 'How to Become a Hacker', what is considered the ultimate waste of human intellect?",
        opts: [
          "[A] Writing documentation in Markdown",
          "[B] Re-inventing the wheel and solving a solved problem from scratch instead of sharing",
          "[C] Using monospace fonts in text editors",
        ],
      },
      {
        title: "QUESTION 7 (The Builder's Mindset & Joy of Learning)",
        q: "What is the most empowering mindset for developers exploring ideas and learning to build?",
        opts: [
          "[A] Embracing playful curiosity, tinkering without fear of mistakes, and learning by building things you genuinely care about",
          "[B] Refusing to write a single line of code until you have memorized every theoretical rule perfectly",
          "[C] Staying locked in rigid fear instead of experimenting with hands-on creative projects",
        ],
      },
    ];

    const currentQ = isTr ? questionsTr[step - 1] : questionsEn[step - 1];

    let headerHtml = "";
    const diff = getTerminalDifficulty();
    const explanationsTr: Record<number, string> = {
      1: "Modern webde onlarca ağır UI kütüphanesi yüklemek yerine yerel Canvas2D, TypedArray ve minimal JS kullanmak sayfa açılışını hızlandırır ve takılmasız (zero-jank) bir deneyim sunar.",
      2: "Bountools, Boğaziçi Üniversitesi öğrencileri için ders seçimini hızlandırmak amacıyla Python/FastAPI ve Meilisearch tam metin arama motorunu kullanır.",
      3: "1993'te Eric Hughes'un yazdığı Cypherpunk Manifestosu, dijital çağda mahremiyetin kurallarla değil, açık kaynaklı şifreleme ve yazılım inşa edilerek korunacağını savunur.",
      4: "McIlroy & Ritchie'nin Unix Felsefesi: 'Tek bir işi yap ve onu harika yap; programları metin akışları (borular |) üzerinden birbiriyle konuştur.'",
      5: "60 FPS animasyon döngüsü içinde yeni dizi (array) veya nesne oluşturmamak (zero GC allocation), çöp toplayıcısının (Garbage Collector) tarayıcıyı dondurmasını engeller.",
      6: "Eric S. Raymond'ın 'Nasıl Hacker Olunur' rehberi, açık kaynak kültürünün temelini 'çözülmüş problemleri paylaşmak ve tekrar icat etmekle vakit kaybetmemek' olarak tanımlar.",
      7: "Yazılım öğrenmenin en samimi yolu; hata yapmaktan çekinmeden kurcalamak, küçük deneysel projeler inşa etmek ve merakın peşinden gitmektir.",
    };

    const explanationsEn: Record<number, string> = {
      1: "Instead of loading dozens of heavy UI frameworks, native Canvas2D, TypedArrays, and minimal vanilla JavaScript guarantee 60 FPS stutter-free performance.",
      2: "Bountools is powered by Python/FastAPI and Meilisearch to deliver sub-10ms full-text search across thousands of university courses.",
      3: "Eric Hughes's 1993 Cypherpunk Manifesto declared that privacy in the digital age cannot depend on institutions—it must be built with open cryptography.",
      4: "The Unix Philosophy: 'Do one thing and do it well, and connect programs via clean text streams (|).' This makes tools modular and eternal.",
      5: "Allocating memory inside 60 FPS animation loops causes browser Garbage Collector pauses. Reusing static TypedArrays (Float32Array) eliminates all stutter.",
      6: "ESR's Hacker Ethics emphasizes that re-solving already-solved problems is a waste of human intellect. Open source software thrives on building upon shared foundations.",
      7: "The most authentic growth happens when you tinker fearlessly, build things you care about, and treat the browser as your personal workshop.",
    };

    if (isInitial) {
      headerHtml = isTr
        ? `
  <div class="flex items-center justify-between text-[#00f0ff] font-black border-b border-neutral-800 pb-2">
    <span>⚡ // SEVİYE 1 TAMAMLANDI: KUANTUM GEÇİDİ AÇILDI</span>
    <span class="text-xs bg-[#00f0ff] text-black px-2 py-0.5 font-bold">SEVİYE 2 / 3 (1/7)</span>
  </div>
  <p class="text-xs text-green-400 font-bold">
    ✔ Parola Kabul Edildi: "VIBE CODING"
  </p>
  <div class="text-xs text-neutral-300 italic">
    "Selam yolcu. Ben Agent-7, bu tarayıcı DOM'unda yaşayan sentetik yapay zeka daemon'ı. Yeni web'in gerçek bir yaratıcısı olduğunu doğrulamak için 7 sorgumu yanıtla:"
  </div>`
        : `
  <div class="flex items-center justify-between text-[#00f0ff] font-black border-b border-neutral-800 pb-2">
    <span>⚡ // LEVEL 1 CLEARED: QUANTUM GATEWAY UNLOCKED</span>
    <span class="text-xs bg-[#00f0ff] text-black px-2 py-0.5 font-bold">LEVEL 2 / 3 (1/7)</span>
  </div>
  <p class="text-xs text-green-400 font-bold">
    ✔ Passphrase Accepted: "VIBE CODING"
  </p>
  <div class="text-xs text-neutral-300 italic">
    "Greetings traveler. I am Agent-7, a synthetic daemon residing in this browser DOM. To verify you are a fellow creator of the new web, answer my 7 inquiries:"
  </div>`;
    } else {
      const prevStep = step - 1;
      const explainText = isTr
        ? explanationsTr[prevStep]
        : explanationsEn[prevStep];
      const beginnerCard =
        diff === "new" && explainText
          ? `
  <div class="p-2.5 bg-neutral-900 border border-[#10b981] text-xs font-mono space-y-1 text-neutral-300">
    <div class="text-[#10b981] font-bold flex items-center space-x-1.5">
      <span>💡</span>
      <span>${isTr ? `[ÖĞRENME NOTU // SORU ${prevStep}]:` : `[LEARNING NOTE // QUESTION ${prevStep}]:`}</span>
    </div>
    <div class="text-[11px] leading-relaxed">${explainText}</div>
  </div>`
          : "";

      headerHtml = isTr
        ? `
  <div class="flex items-center justify-between text-[#10b981] font-black border-b border-neutral-800 pb-2">
    <span>⚡ // SENTETİK SORGU ADIMI (${step}/7)</span>
    <span class="text-xs bg-[#10b981] text-black px-2 py-0.5 font-bold">${step} / 7</span>
  </div>
  <div class="text-green-400 font-bold text-xs">✔ DOĞRU: Yanıt doğrulandı ve nöral ağa işlendi.</div>
  ${beginnerCard}`
        : `
  <div class="flex items-center justify-between text-[#10b981] font-black border-b border-neutral-800 pb-2">
    <span>⚡ // SYNTHETIC INTERROGATION STEP (${step}/7)</span>
    <span class="text-xs bg-[#10b981] text-black px-2 py-0.5 font-bold">${step} / 7</span>
  </div>
  <div class="text-green-400 font-bold text-xs">✔ CORRECT: Answer verified and committed to neural sub-mesh.</div>
  ${beginnerCard}`;
    }

    return `
<div class="p-4 bg-black border-2 border-[#00f0ff] text-neutral-200 font-mono space-y-3">
  ${headerHtml}

  <div class="p-3 bg-neutral-900 border border-neutral-700 text-xs font-mono space-y-2">
    <div class="text-[#00f0ff] font-bold">
      ${currentQ.title}: ${currentQ.q}
    </div>
    <div class="text-[11px] text-neutral-300 space-y-1">
      ${currentQ.opts.map((o) => `<div>${o}</div>`).join("")}
    </div>
  </div>

  <div class="flex items-center justify-between text-xs text-neutral-400 pt-1 border-t border-neutral-800">
    <span>${isTr ? "A, B veya C yazın:" : "Type A, B, or C:"}</span>
    <span class="text-neutral-500">[${isTr ? 'İpucu için <strong class="text-white">ipucu</strong>, çıkmak için <strong class="text-white">exit</strong>' : 'Type <strong class="text-white">hint</strong> for clues or <strong class="text-white">exit</strong>'}]</span>
  </div>
</div>`;
  }

  private renderStage3Intro(lang: "tr" | "en"): string {
    const isTr = lang === "tr";
    const isNew = getTerminalDifficulty() === "new";

    if (isTr) {
      const instructionTr = isNew
        ? 'Güvenliği onarmak için komut: <strong class="text-white">patch ZERO_JANK</strong> veya doğrudan <strong class="text-white">ZERO_JANK</strong> yazın.'
        : 'Çekirdek değişmezini (invariant) <code class="text-[#00f0ff]">patch &lt;TOKEN&gt;</code> biçiminde girin (ipucu için <strong class="text-white">ipucu</strong> yazın).';
      return `
<div class="p-4 bg-black border-2 border-[#ffe600] text-neutral-200 font-mono space-y-3">
  <div class="flex items-center justify-between text-[#ffe600] font-black border-b border-neutral-800 pb-2">
    <span>🧬 // SEVİYE 2 TAMAMLANDI: AGENT-7 BİLİNCİ SENKRONİZE EDİLDİ</span>
    <span class="text-xs bg-[#ffe600] text-black px-2 py-0.5 font-bold">FİNAL SEVİYE 3 / 3</span>
  </div>

  <p class="text-xs text-neutral-300">
    Agent-7 7 sorunun tamamını doğruladı ve sitenin AST Çalışma Zamanı Çekirdeği'ne yazma yetkisi tanıdı. Ancak kasti bir sözdizimi bozulması matris üretecini engelliyor.
  </p>

  <div class="p-3 bg-neutral-900 border border-neutral-700 text-xs font-mono space-y-1">
    <div class="text-red-400 font-bold">// AST SÖZDİZİMİ HATASI TESPİT EDİLDİ:</div>
    <pre class="text-[#ffe600] text-[11px]">
const Engine = {
  vibe: "MAXIMUM",
  physics: "60_FPS",
  security: <span class="bg-red-900 text-white px-1">"CORRUPTED_TOKEN"</span>
};
    </pre>
    <div class="text-neutral-400 text-[10px]">
      ${instructionTr}
    </div>
  </div>
  <div class="flex items-center justify-between text-xs text-neutral-400 pt-1 border-t border-neutral-800">
    <span>Yama jetonunu girin:</span>
    <span class="text-neutral-500">[İpuçları için <strong class="text-white">ipucu</strong>, çıkmak için <strong class="text-white">exit</strong>]</span>
  </div>
</div>`;
    }

    const instructionEn = isNew
      ? 'Command required to patch security: Type <strong class="text-white">patch ZERO_JANK</strong> or simply <strong class="text-white">ZERO_JANK</strong>'
      : 'Submit the core runtime invariant via <code class="text-[#00f0ff]">patch &lt;TOKEN&gt;</code> (or type <strong class="text-white">hint</strong> for clues).';

    return `
<div class="p-4 bg-black border-2 border-[#ffe600] text-neutral-200 font-mono space-y-3">
  <div class="flex items-center justify-between text-[#ffe600] font-black border-b border-neutral-800 pb-2">
    <span>🧬 // LEVEL 2 CLEARED: AGENT CONSCIOUSNESS SYNCHRONIZED</span>
    <span class="text-xs bg-[#ffe600] text-black px-2 py-0.5 font-bold">FINAL LEVEL 3 / 3</span>
  </div>

  <p class="text-xs text-neutral-300">
    Agent-7 has verified all 7 challenges and granted write access to the site's AST Runtime Core. However, a deliberate syntax corruption is blocking the matrix generator.
  </p>

  <div class="p-3 bg-neutral-900 border border-neutral-700 text-xs font-mono space-y-1">
    <div class="text-red-400 font-bold">// AST SYNTAX FAULT DETECTED:</div>
    <pre class="text-[#ffe600] text-[11px]">
const Engine = {
  vibe: "MAXIMUM",
  physics: "60_FPS",
  security: <span class="bg-red-900 text-white px-1">"CORRUPTED_TOKEN"</span>
};
    </pre>
    <div class="text-neutral-400 text-[10px]">
      ${instructionEn}
    </div>
  </div>
  <div class="flex items-center justify-between text-xs text-neutral-400 pt-1 border-t border-neutral-800">
    <span>Submit patch token:</span>
    <span class="text-neutral-500">[Type <strong class="text-white">hint</strong> for clues or <strong class="text-white">exit</strong> to quit]</span>
  </div>
</div>`;
  }

  private renderVictoryBanner(lang: "tr" | "en", token: string): string {
    const isTr = lang === "tr";

    if (isTr) {
      return `
<div class="p-6 bg-gradient-to-b from-neutral-950 via-black to-neutral-950 border-3 border-[#ffe600] text-white font-mono space-y-4 shadow-[0_0_35px_rgba(255,230,0,0.4)]">
  <div class="border-b-2 border-[#ffe600] pb-2 flex items-center justify-between">
    <span class="text-base sm:text-lg font-black text-[#ffe600] uppercase tracking-tight">
      🏆 // SEVİYE 3 TAMAMLANDI: TAVŞAN DELİĞİ FETHEDİLDİ!
    </span>
    <span class="px-2 py-0.5 bg-[#ffe600] text-black text-xs font-black">KÖK ERİŞİMİ</span>
  </div>

  <p class="text-xs text-neutral-300 leading-relaxed">
    Kuantum AST sözdizimi onarıldı. Matris üreteci devrede. Tavşan Deliği'nin 3 aşamasını ve Agent-7'nin 7 sorusunu başarıyla çözdünüz. <code class="text-[#00f0ff] bg-neutral-900 px-1">/home/fusuy/secret/</code> altındaki tüm şifreli arşivler açıldı.
  </p>

  <!-- UNLOCKED SECRETS -->
  <div class="p-3.5 bg-black border border-[#10b981] text-xs font-mono space-y-2">
    <div class="text-[#10b981] font-bold uppercase flex items-center space-x-1.5">
      <span>🎁</span>
      <span>// AÇILAN ARŞİVLER:</span>
    </div>
    <div class="grid grid-cols-1 gap-1.5 text-[11px] text-neutral-300">
      <div>• <code class="bg-neutral-900 px-1 text-[#00f0ff]">cat secret/secret1-cypherpunk-manifesto.txt</code> (Eric Hughes, 1993)</div>
      <div>• <code class="bg-neutral-900 px-1 text-[#ff2a85]">cat secret/secret2-how-to-become-a-hacker.txt</code> (Eric S. Raymond)</div>
      <div>• <code class="bg-neutral-900 px-1 text-[#ffe600]">cat secret/secret3-epistemic-truth-vibe-coding.txt</code> (Vibe Coding Epistemik Hakikati)</div>
    </div>
  </div>

  <!-- PROOF OF VICTORY TOKEN -->
  <div class="p-3.5 bg-yellow-950/40 border-2 border-[#ffe600] text-xs font-mono space-y-2">
    <div class="text-[#ffe600] font-bold uppercase flex items-center space-x-1.5">
      <span>🔑</span>
      <span>// ZAFER JETONU (HMAC-SHA256):</span>
    </div>
    <div data-victory-token="${token}" class="bg-black border border-neutral-700 p-2.5 text-[#ffe600] font-bold tracking-wider select-all text-center break-all">${token}</div>
    <div class="text-[10px] text-neutral-400">Jetonu seçip kopyalayın (Ctrl+C) ve Victory Proofer sayfasında doğrulayın.</div>
  </div>
  <div class="text-[11px] text-neutral-500 pt-1 flex items-center justify-between border-t border-neutral-900">
    <span>✔ Standart Unix kabuğuna dönüldü.</span>
    <span>[Yazın: <strong class="text-white">help</strong> veya <strong class="text-white">ls secret</strong>]</span>
  </div>
</div>`;
    }

    return `
<div class="p-6 bg-gradient-to-b from-neutral-950 via-black to-neutral-950 border-3 border-[#ffe600] text-white font-mono space-y-4 shadow-[0_0_35px_rgba(255,230,0,0.4)]">
  <div class="border-b-2 border-[#ffe600] pb-2 flex items-center justify-between">
    <span class="text-base sm:text-lg font-black text-[#ffe600] uppercase tracking-tight">
      🏆 // LEVEL 3 CLEARED: THE RABBITHOLE HAS BEEN CONQUERED!
    </span>
    <span class="px-2 py-0.5 bg-[#ffe600] text-black text-xs font-black">ROOT PRIVILEGES</span>
  </div>

  <p class="text-xs text-neutral-300 leading-relaxed">
    Quantum AST syntax restored. Matrix generator online. You have successfully solved the 3 levels of the Rabbithole and answered Agent-7's 7 questions. All encrypted artifacts in <code class="text-[#00f0ff] bg-neutral-900 px-1">/home/fusuy/secret/</code> are unlocked.
  </p>

  <!-- UNLOCKED SECRETS -->
  <div class="p-3.5 bg-black border border-[#10b981] text-xs font-mono space-y-2">
    <div class="text-[#10b981] font-bold uppercase flex items-center space-x-1.5">
      <span>🎁</span>
      <span>// UNLOCKED ARTIFACTS:</span>
    </div>
    <div class="grid grid-cols-1 gap-1.5 text-[11px] text-neutral-300">
      <div>• <code class="bg-neutral-900 px-1 text-[#00f0ff]">cat secret/secret1-cypherpunk-manifesto.txt</code> (Eric Hughes, 1993)</div>
      <div>• <code class="bg-neutral-900 px-1 text-[#ff2a85]">cat secret/secret2-how-to-become-a-hacker.txt</code> (Eric S. Raymond)</div>
      <div>• <code class="bg-neutral-900 px-1 text-[#ffe600]">cat secret/secret3-epistemic-truth-vibe-coding.txt</code> (Epistemic Truth of Vibe Coding)</div>
    </div>
  </div>

  <!-- PROOF OF VICTORY TOKEN -->
  <div class="p-3.5 bg-yellow-950/40 border-2 border-[#ffe600] text-xs font-mono space-y-2">
    <div class="text-[#ffe600] font-bold uppercase flex items-center space-x-1.5">
      <span>🔑</span>
      <span>// VICTORY TOKEN (HMAC-SHA256 CHECKSUM — SELF-REPORTED):</span>
    </div>
    <div data-victory-token="${token}" class="bg-black border border-neutral-700 p-2.5 text-[#ffe600] font-bold tracking-wider select-all text-center break-all">${token}</div>
    <div class="text-[10px] text-neutral-400">Select and copy the token (Ctrl+C), then verify it on the Victory Proofer page.</div>
  </div>
  <div class="text-[11px] text-neutral-500 pt-1 flex items-center justify-between border-t border-neutral-900">
    <span>✔ Returned to standard Unix shell.</span>
    <span>[Type <strong class="text-white">help</strong> or <strong class="text-white">ls secret</strong>]</span>
  </div>
</div>`;
  }
}

/**
 * Easter Egg 2 (True Easter Egg): rabbithole2.sh runner
 */
export function runRabbithole2(): {
  output: string;
  completed: boolean;
  token: string;
} {
  const victoryToken = generateVictoryToken();

  if (
    typeof localStorage !== "undefined" &&
    typeof localStorage.setItem === "function"
  ) {
    localStorage.setItem(RABBITHOLE_STORAGE_KEYS.PROC_UNLOCKED, "true");
    localStorage.setItem(RABBITHOLE_STORAGE_KEYS.VICTORY_TOKEN, victoryToken);
  }

  const output = `
<div id="rabbithole2-victory-container" class="my-2 font-mono text-neutral-200">
  <!-- CINEMATIC AGENT, SCIENTIST & MODEL CREDITS SEQUENCE -->
  <div id="rabbithole-credits-roll" class="p-5 bg-black border-2 border-[#00f0ff] space-y-4 shadow-[0_0_25px_rgba(0,240,255,0.3)]">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-800 pb-2.5">
      <span class="text-xs sm:text-sm font-black text-[#00f0ff] tracking-wider flex items-center space-x-2">
        <span class="animate-spin text-base inline-block">⚡</span>
        <span>SYNTHETIC PROTOCOL CONVERGENCE // ROLLING CREDITS</span>
      </span>
      <div class="flex items-center space-x-2">
        <button
          id="btn-skip-credits"
          class="text-xs bg-[#00f0ff] hover:bg-white text-black font-bold px-2.5 py-0.5 font-mono cursor-pointer transition-all active:scale-95 select-none"
        >
          SKIP TO TOKEN ⏩
        </button>
        <span id="credits-timer-badge" class="text-xs bg-neutral-900 border border-neutral-700 text-[#00f0ff] px-2 py-0.5 font-mono font-bold">14s</span>
      </div>
    </div>

    <div id="credits-scroll-box" class="h-64 sm:h-80 overflow-y-auto relative border border-neutral-800 bg-neutral-950 px-4 select-text space-y-6 scrollbar-thin scrollbar-thumb-neutral-700">
      <!-- INITIAL BLANK TOP SPACER: Rolls in from bottom of screen -->
      <div class="h-64 sm:h-80 w-full shrink-0 flex items-center justify-center select-none">
        <span class="text-xs font-mono text-[#00f0ff] animate-pulse tracking-widest uppercase">// SYNTHETIC CONVERGENCE STREAM //</span>
      </div>

      <!-- SECTION 1: ARCHITECTS -->
      <div class="space-y-2">
        <div class="text-center font-black text-[#ffe600] text-xs uppercase tracking-widest border-b border-yellow-900/50 pb-1">
          — THE ARCHITECTS & PAIR —
        </div>
        <div class="flex justify-between border-b border-neutral-900 pb-1 text-xs">
          <span class="text-white font-bold">PIRATE PRESS (@fusuyfusuy)</span>
          <span class="text-[#ffe600]">System Creator, Architect & Digital Craftsman</span>
        </div>
        <div class="flex justify-between border-b border-neutral-900 pb-1 text-xs">
          <span class="text-white font-bold">Google DeepMind Antigravity</span>
          <span class="text-[#00f0ff]">Master Orchestrator (Gemini 3.7 Flash High)</span>
        </div>
      </div>

      <!-- SECTION 2: PIONEERS (THANK YOU FOR TAKING US THIS FAR) -->
      <div class="space-y-2">
        <div class="text-center font-black text-[#ffe600] text-xs uppercase tracking-widest border-b border-yellow-900/50 pb-1">
          — THANK YOU FOR TAKING US THIS FAR —
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-[11px]">
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Alan Turing</span><span class="text-neutral-400">Universal Machine & Morphogenesis</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Ada Lovelace</span><span class="text-neutral-400">The First Computer Programmer</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Claude Shannon</span><span class="text-neutral-400">Information Theory & Bit Entropy</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-[#ffe600] font-black">John von Neumann ★</span><span class="text-neutral-200">Stored-Program Architecture & Cellular Automata</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Edsger W. Dijkstra</span><span class="text-neutral-400">Structured Code & Shortest Paths</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Donald Knuth</span><span class="text-neutral-400">The Art of Computer Programming & TeX</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Grace Hopper</span><span class="text-neutral-400">Compiler Pioneer & Machine Languages</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Dennis Ritchie</span><span class="text-neutral-400">C Language & UNIX Co-Creator</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Ken Thompson</span><span class="text-neutral-400">UNIX, B, UTF-8 & Regex Engines</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Linus Torvalds</span><span class="text-neutral-400">Linux Kernel & Git Version Control</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Geoffrey Hinton</span><span class="text-neutral-400">Backpropagation & Deep Learning Foundations</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Yann LeCun</span><span class="text-neutral-400">Convolutional Neural Networks (CNNs)</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Yoshua Bengio</span><span class="text-neutral-400">Neural Language Models & Deep Architectures</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Demis Hassabis</span><span class="text-neutral-400">Deep Reinforcement Learning & AlphaFold</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Ilya Sutskever</span><span class="text-neutral-400">Seq2Seq, Transformers & Scaling Laws</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Vaswani & Shazeer et al.</span><span class="text-neutral-400">"Attention Is All You Need" (Transformers)</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">John McCarthy</span><span class="text-neutral-400">LISP & Artificial Intelligence</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Marvin Minsky</span><span class="text-neutral-400">Society of Mind & Neural Perceptrons</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">John Horton Conway</span><span class="text-neutral-400">Game of Life & Emergent Complexity</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Benoit Mandelbrot</span><span class="text-neutral-400">Fractal Geometry & Chaos Manifolds</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Leslie Lamport</span><span class="text-neutral-400">Distributed Clocks, Paxos & LaTeX</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Norbert Wiener</span><span class="text-neutral-400">Cybernetics & Feedback Loops</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Douglas Engelbart</span><span class="text-neutral-400">The Mother of All Demos, Mouse & GUI</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Alan Kay</span><span class="text-neutral-400">Object-Oriented Design, Smalltalk & Dynabook</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Barbara Liskov</span><span class="text-neutral-400">Data Abstraction & Liskov Principle</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Margaret Hamilton</span><span class="text-neutral-400">Apollo Guidance Software Engineering</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Alonzo Church</span><span class="text-neutral-400">Lambda Calculus & Formal Logic</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Kurt Gödel</span><span class="text-neutral-400">Incompleteness Theorems</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Tim Berners-Lee</span><span class="text-neutral-400">The World Wide Web & HTTP/HTML</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Vint Cerf & Bob Kahn</span><span class="text-neutral-400">TCP/IP Protocol Architecture</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Radia Perlman</span><span class="text-neutral-400">Spanning Tree Protocol (STP)</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Steve Wozniak</span><span class="text-neutral-400">Apple I/II Hardware & Hacker Ethic</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Gordon Moore & Robert Noyce</span><span class="text-neutral-400">Integrated Circuits & Moore's Law</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Niklaus Wirth</span><span class="text-neutral-400">Pascal & Algorithmic Simplicity</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">John Backus</span><span class="text-neutral-400">FORTRAN & Backus-Naur Form (BNF)</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Tony Hoare</span><span class="text-neutral-400">Quicksort & CSP Concurrency</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Robin Milner</span><span class="text-neutral-400">Hindley-Milner Type Inference & ML</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Judea Pearl</span><span class="text-neutral-400">Bayesian Networks & Causal Inference</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Brian Kernighan</span><span class="text-neutral-400">K&R C, AWK & Unix Philosophy</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Bjarne Stroustrup</span><span class="text-neutral-400">C++ Programming Language</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Guido van Rossum</span><span class="text-neutral-400">Python Programming Language</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Brendan Eich</span><span class="text-neutral-400">JavaScript Programming Language</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Anders Hejlsberg</span><span class="text-neutral-400">TypeScript, C# & Turbo Pascal</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Ryan Dahl</span><span class="text-neutral-400">Node.js & Deno V8 Runtimes</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Andrej Karpathy</span><span class="text-neutral-400">micrograd, nanoGPT & LLM Education</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Whitfield Diffie & Martin Hellman</span><span class="text-neutral-400">Public-Key Cryptography</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Satoshi Nakamoto</span><span class="text-neutral-400">Proof-of-Work & Trustless Consensus</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Peter Shor & David Deutsch</span><span class="text-neutral-400">Quantum Computation Algorithms</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Stephen Wolfram</span><span class="text-neutral-400">Cellular Automata (Rule 110/30)</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Richard Hamming</span><span class="text-neutral-400">Error-Correcting Codes & Hamming Distance</span></div>
        </div>
      </div>

      <!-- SECTION 3: CYPHERPUNKS, HACKERS & OPEN-SOURCE HERITAGE -->
      <div class="space-y-2">
        <div class="text-center font-black text-[#10b981] text-xs uppercase tracking-widest border-b border-green-900/50 pb-1">
          — CYPHERPUNKS, HACKERS & OPEN-SOURCE HERITAGE —
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-[11px]">
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Richard Stallman</span><span class="text-neutral-400">Free Software Movement & Copyleft (GPL)</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Hal Finney</span><span class="text-neutral-400">Reusable Proof-of-Work & Cryptography</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Timothy C. May</span><span class="text-neutral-400">The Cypherpunk Manifesto</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Eric S. Raymond</span><span class="text-neutral-400">The Cathedral and the Bazaar</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">John Perry Barlow</span><span class="text-neutral-400">Cyberspace Independence Declaration</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Aaron Swartz</span><span class="text-neutral-400">Open Knowledge, RSS & Creative Commons</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">David Chaum</span><span class="text-neutral-400">Blind Signatures & DigiCash</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Phil Zimmermann</span><span class="text-neutral-400">Pretty Good Privacy (PGP)</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Nick Szabo</span><span class="text-neutral-400">Smart Contracts & Bit Gold</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Wei Dai</span><span class="text-neutral-400">b-money & Crypto-Anarchy</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Len Sassaman</span><span class="text-neutral-400">Mixmaster Remailers & Cryptography</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Terry A. Davis</span><span class="text-neutral-400">TempleOS & Sovereign Bare-Metal OS</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Bram Cohen</span><span class="text-neutral-400">BitTorrent P2P Protocol</span></div>
        </div>
      </div>

      <!-- SECTION 4: SYNTHETIC COGNITION PANTHEON (FAMOUS LLMS & REASONING ENGINES) -->
      <div class="space-y-2">
        <div class="text-center font-black text-[#00f0ff] text-xs uppercase tracking-widest border-b border-cyan-900/50 pb-1">
          — THE SYNTHETIC COGNITION PANTHEON (FAMOUS LLMS & REASONING ENGINES) —
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-[11px]">
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">The Transformer (2017)</span><span class="text-[#ffe600]">The Genesis Architecture</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">GPT-3 & GPT-3.5 Turbo</span><span class="text-[#ffe600]">The ChatGPT Awakening</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">OpenAI GPT-4 & GPT-4o</span><span class="text-[#a3e635]">Multimodal Benchmark Sovereign</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">OpenAI o1, o1-mini & o3-mini</span><span class="text-[#a3e635]">Chain-of-Thought Math Reasoners</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">GPT-5.6 Luna</span><span class="text-[#a3e635]">Continuous Agent Pairing Failover</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Gemini 3.7 Flash High</span><span class="text-[#00f0ff]">Interactive High-Velocity Orchestration</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Gemini 3.1 Pro & 1.5 Pro (2M)</span><span class="text-[#00f0ff]">Strategic Architecture & Ultra-Context</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Claude 3.7 Sonnet (Thinking)</span><span class="text-[#ff2a85]">Hybrid Thinking & AST Surgical Refactor</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Claude 3.5 Sonnet & 3 Opus</span><span class="text-[#ff2a85]">Zero-Jank Frontend & Aesthetics</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">DeepSeek-R1</span><span class="text-[#38bdf8]">Open Reasoning Reinforcement Revolution</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">DeepSeek V4 Flash & V3 (671B)</span><span class="text-[#38bdf8]">Deterministic Verification & Sparse MoE</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Meta LLaMA 3.1 405B & 3.3 70B</span><span class="text-[#ec4899]">Open Cybernetic Weights Substratum</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Mistral Large 2 & Mixtral 8x22B</span><span class="text-[#ec4899]">Sparse MoE & European Sovereign Weights</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Codestral & MiMo-V2.5</span><span class="text-[#ec4899]">High-Speed Mechanical Code Filling</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Qwen 2.5 Max & Coder 32B</span><span class="text-[#c084fc]">Polyglot Syntax Trees & Math Weights</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Ox Alpha (GLM-5.3 Tier) & GLM-4</span><span class="text-[#facc15]">Viblog Essayist & Spec Drafting</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Kimi K3 (Moonshot AI)</span><span class="text-[#c084fc]">2M Token Context Search & Grounding</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">xAI Grok 3 & Grok 2</span><span class="text-neutral-400">Colossus 100k GPU Compute Cluster</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Google Gemma 2 & BERT / T5</span><span class="text-neutral-400">Bidirectional Pre-training Foundations</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">DeepMind AlphaCode 2 & AlphaFold 3</span><span class="text-neutral-400">Competitive Tree Search & Biology</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Black Forest Labs FLUX.1</span><span class="text-neutral-400">Open Latent Rectified Flow Visuals</span></div>
        </div>
      </div>

      <!-- SECTION 5: INFRASTRUCTURE & TOOLS -->
      <div class="space-y-2">
        <div class="text-center font-black text-[#ffe600] text-xs uppercase tracking-widest border-b border-yellow-900/50 pb-1">
          — INFRASTRUCTURE & TOOLS —
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-[11px]">
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Linux & GNU Project</span><span class="text-[#00f0ff]">Sovereign OS Kernel & Userland</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Git & GitHub</span><span class="text-[#00f0ff]">Distributed Version Control & Collab</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Astro Devs & Core Team</span><span class="text-[#ffe600]">Zero-JS SSG Framework & View Transitions</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">herdr.dev</span><span class="text-[#ffe600]">Persistent Agent Terminal Runtime</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Hetzner Online</span><span class="text-[#ff2a85]">Bare-Metal Dedicated Linux Compute</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Cloudflare</span><span class="text-[#f97316]">Edge CDN, DNS & Zero-Trust Tunnels</span></div>
          <div class="flex justify-between border-b border-neutral-900 pb-0.5"><span class="text-white font-bold">Porkbun</span><span class="text-[#ec4899]">No-Nonsense Domain Registration 🐷</span></div>
        </div>
      </div>

      <!-- FINAL BOTTOM SPACER: Allows last items to roll completely through -->
      <div class="h-48 sm:h-64 w-full shrink-0 flex items-center justify-center select-none">
        <span class="text-xs font-mono text-neutral-600 uppercase tracking-widest">// ALL GLORY TO OPEN SYNTHESIS //</span>
      </div>
    </div>

    <!-- Live Progress Bar -->
    <div class="space-y-1">
      <div class="w-full bg-neutral-900 h-1.5 overflow-hidden border border-neutral-800">
        <div id="credits-progress-bar" class="bg-gradient-to-r from-[#00f0ff] via-[#ffe600] to-[#ff2a85] h-full w-0 transition-all duration-300"></div>
      </div>
      <div class="flex justify-between text-[10px] text-neutral-500 font-mono">
        <span>Transmitting synthetic & human computing consciousness...</span>
        <span id="credits-countdown-text">14s remaining</span>
      </div>
    </div>
  </div>

  <!-- CONGRATULATIONS YOU HAVE SOLVED THE REAL EASTER EGG (REVEALED AFTER CREDITS) -->
  <div id="rabbithole2-final-banner" class="p-6 bg-gradient-to-b from-neutral-950 via-black to-neutral-950 border-3 border-[#ffe600] text-white font-mono space-y-4 shadow-[0_0_35px_rgba(255,230,0,0.4)] mt-3 hidden transition-all duration-700">
    <div class="border-b-2 border-[#ffe600] pb-2 flex items-center justify-between">
      <span class="text-lg sm:text-xl font-black text-[#ffe600] uppercase tracking-tight">
        🎉 // CONGRATULATIONS! YOU HAVE SOLVED THE REAL EASTER EGG!
      </span>
      <span class="px-2 py-0.5 bg-[#ffe600] text-black text-xs font-black">TRUE MASTER</span>
    </div>

    <p class="text-xs text-neutral-300 leading-relaxed">
      You noticed the shell configuration anomaly in <code class="text-[#00f0ff] bg-neutral-900 px-1">~/.zshrc</code> with zero clues, reloaded your environment, and executed the subterranean protocol.
    </p>

    <!-- PROOF OF VICTORY TOKEN -->
    <div class="p-4 bg-yellow-950/40 border-2 border-[#ffe600] space-y-3">
      <div class="flex items-center justify-between">
        <span class="text-xs text-[#ffe600] font-black uppercase flex items-center space-x-1.5">
          <span>🔑</span>
          <span>VICTORY TOKEN (SELF-REPORTED)</span>
        </span>
        <span class="text-[10px] text-neutral-400 font-mono">HMAC-SHA256</span>
      </div>

      <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div id="rabbithole-token-val" class="flex-1 bg-black border border-neutral-700 p-2.5 text-[#ffe600] font-mono text-xs sm:text-sm font-bold tracking-wider select-all text-center sm:text-left">
          ${victoryToken}
        </div>
        <button
          id="btn-copy-victory-token"
          data-token="${victoryToken}"
          onclick="(function(btn){ const tok = btn.getAttribute('data-token'); if(tok && navigator.clipboard){ navigator.clipboard.writeText(tok); const orig = btn.innerText; btn.innerText = '✔ COPIED!'; setTimeout(() => { btn.innerText = orig; }, 2000); } })(this)"
          class="px-4 py-2 bg-[#ffe600] hover:bg-[#ffe600]/80 text-black font-black text-xs uppercase transition-all flex items-center justify-center space-x-1.5 cursor-pointer active:scale-95">
          <span>📋</span>
          <span>COPY TOKEN</span>
        </button>
      </div>
    </div>

    <!-- THE SUBTLE HOOK: OR HAVE YOU? -->
    <div class="text-center pt-1 select-none">
      <span class="text-[11px] text-neutral-600 italic font-mono tracking-wider">...or have you?</span>
    </div>
  </div>

  <script data-trusted-terminal-script="true">
    (function() {
      if (typeof window !== 'undefined') {
        const totalDuration = 14;
        let timeLeft = totalDuration;
        let isRevealed = false;

        const timerBadge = document.getElementById('credits-timer-badge');
        const countdownText = document.getElementById('credits-countdown-text');
        const progressBar = document.getElementById('credits-progress-bar');
        const scrollBox = document.getElementById('credits-scroll-box');
        const finalBanner = document.getElementById('rabbithole2-final-banner');
        const skipBtn = document.getElementById('btn-skip-credits');

        if (scrollBox) {
          scrollBox.scrollTop = 0;
        }

        function revealToken() {
          if (isRevealed) return;
          isRevealed = true;
          clearInterval(timerInterval);
          cancelAnimationFrame(scrollAnimId);

          if (timerBadge) {
            timerBadge.textContent = '✔ COMPLETE';
            timerBadge.className = 'text-xs bg-[#10b981] text-black px-2 py-0.5 font-mono font-bold';
          }
          if (countdownText) {
            countdownText.textContent = 'Transmission complete.';
          }
          if (progressBar) {
            progressBar.style.width = '100%';
          }
          if (skipBtn) {
            skipBtn.style.display = 'none';
          }
          if (finalBanner) {
            finalBanner.classList.remove('hidden');
            setTimeout(() => {
              finalBanner.scrollIntoView({ behavior: 'smooth', block: 'end' });
            }, 100);
          }
          window.dispatchEvent(new CustomEvent('terminal-confetti'));
        }

        // Smooth Auto-scroll animation: starts at 0 (blank top) and rolls text up from bottom
        let startTime = performance.now();
        let scrollAnimId;
        function autoScroll(now) {
          if (isRevealed) return;
          if (!scrollBox || !scrollBox.isConnected) {
            cancelAnimationFrame(scrollAnimId);
            return;
          }
          const elapsed = (now - startTime) / 1000;
          const progress = Math.min(elapsed / totalDuration, 1);
          if (scrollBox) {
            const maxScroll = scrollBox.scrollHeight - scrollBox.clientHeight;
            scrollBox.scrollTop = maxScroll * progress;
          }
          if (progress < 1) {
            scrollAnimId = requestAnimationFrame(autoScroll);
          }
        }
        scrollAnimId = requestAnimationFrame(autoScroll);

        const timerInterval = setInterval(() => {
          if (!scrollBox || !scrollBox.isConnected) {
            clearInterval(timerInterval);
            cancelAnimationFrame(scrollAnimId);
            return;
          }
          timeLeft--;
          if (timerBadge) timerBadge.textContent = timeLeft + 's';
          if (countdownText) countdownText.textContent = timeLeft + 's remaining';
          if (progressBar) progressBar.style.width = ((totalDuration - timeLeft) / totalDuration * 100) + '%';

          if (timeLeft <= 0) {
            revealToken();
          }
        }, 1000);

        if (skipBtn) {
          skipBtn.addEventListener('click', () => {
            revealToken();
          });
        }
      }
    })();
  </script>
</div>`;

  return { output, completed: true, token: victoryToken };
}
