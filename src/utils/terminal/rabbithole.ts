export type GameState = 'idle' | 'stage1_cipher' | 'stage2_interrogation' | 'stage3_ast_breach';

// Obfuscated Internal System Keys & Entropy Derivation
const _0x_s_mask = [
  28, 15, 9, 15, 3, 5, 8, 27, 24, 24, 19, 14, 18, 21, 22, 31, 5, 29, 31, 20, 31, 9, 19, 9, 5,
  104, 106, 104, 108, 5, 9, 27, 22, 14, 5, 99, 98, 110, 105, 99, 104
];

export function getSecretSalt(): string {
  let s = '';
  for (let i = 0; i < _0x_s_mask.length; i++) {
    s += String.fromCharCode(_0x_s_mask[i] ^ 0x5A);
  }
  return s;
}

export const SECRET_SALT = getSecretSalt();

export const STORAGE_KEYS = {
  RABBITHOLE_CLEARED: '_sys_k_c9',
  PROC_UNLOCKED: '_sys_p_8f',
  VICTORY_TOKEN: '_sys_vt_7a',
  VFS_DELTA: '_sys_vf_d2'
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
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  let H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ];

  const l = msgBytes.length;
  const bitLen = l * 8;

  const padLen = (l % 64 < 56) ? (56 - (l % 64)) : (120 - (l % 64));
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
      const s0 = ((W[t-15] >>> 7) | (W[t-15] << 25)) ^ ((W[t-15] >>> 18) | (W[t-15] << 14)) ^ (W[t-15] >>> 3);
      const s1 = ((W[t-2] >>> 17) | (W[t-2] << 15)) ^ ((W[t-2] >>> 19) | (W[t-2] << 13)) ^ (W[t-2] >>> 10);
      W[t] = (W[t-16] + s0 + W[t-7] + s1) | 0;
    }

    let a = H[0], b = H[1], c = H[2], d = H[3];
    let e = H[4], f = H[5], g = H[6], h = H[7];

    for (let t = 0; t < 64; t++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ ((~e) & g);
      const temp1 = (h + S1 + ch + K[t] + W[t]) | 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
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

  return Array.from(outerHash).map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}

/**
 * Generate cryptographic Proof-of-Victory Token
 */
export function generateVictoryToken(timestampSec: number = Math.floor(Date.now() / 1000), nonceHex: string | null = null): string {
  const tsHex = timestampSec.toString(16).toUpperCase().padStart(8, '0');
  let nonce = nonceHex;
  if (!nonce) {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const randBytes = new Uint8Array(4);
      crypto.getRandomValues(randBytes);
      nonce = Array.from(randBytes).map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    } else {
      nonce = Math.floor(Math.random() * 0xFFFFFFFF).toString(16).toUpperCase().padStart(8, '0');
    }
  }
  const payload = `${tsHex}:${nonce}`;
  const hmac = hmacSha256(SECRET_SALT, payload);
  const sig = hmac.slice(0, 8);
  return `RABBITHOLE-${tsHex}-${nonce}-${sig}`;
}

export function verifyVictoryToken(token: string): { valid: boolean; error?: string; timestampSec?: number; solveDateLocal?: string; solveDateIso?: string } {
  if (!token || typeof token !== 'string') {
    return { valid: false, error: 'Token must be a non-empty string' };
  }

  const parts = token.trim().split('-');
  if (parts.length !== 4 || parts[0] !== 'RABBITHOLE') {
    return { valid: false, error: 'Malformed token structure. Expected: RABBITHOLE-<TS>-<NONCE>-<SIG>' };
  }

  const [_, tsHex, nonceHex, sigHex] = parts;
  if (!/^[0-9A-Fa-f]{8}$/.test(tsHex) || !/^[0-9A-Fa-f]{8}$/.test(nonceHex) || !/^[0-9A-Fa-f]{8}$/.test(sigHex)) {
    return { valid: false, error: 'Invalid hexadecimal segment formatting' };
  }

  const payload = `${tsHex.toUpperCase()}:${nonceHex.toUpperCase()}`;
  const expectedHmac = hmacSha256(SECRET_SALT, payload);
  const expectedSig = expectedHmac.slice(0, 8);

  if (sigHex.toUpperCase() !== expectedSig) {
    return { valid: false, error: 'Cryptographic signature mismatch. Token is forged or invalid.' };
  }

  const timestampSec = parseInt(tsHex, 16);
  const solveDate = new Date(timestampSec * 1000);

  return {
    valid: true,
    timestampSec,
    solveDateIso: solveDate.toISOString(),
    solveDateLocal: solveDate.toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' })
  };
}

export class RabbitholeGame {
  state: GameState = 'idle';
  stage2Step = 0;

  getPromptText(): string {
    switch (this.state) {
      case 'stage1_cipher':
        return '🐇 [RABBITHOLE: LVL 1/3] ❯ ';
      case 'stage2_interrogation':
        return `⚡ [RABBITHOLE: LVL 2/3 (${this.stage2Step}/2)] ❯ `;
      case 'stage3_ast_breach':
        return '🧬 [RABBITHOLE: LVL 3/3] ❯ ';
      default:
        return 'fusuy@workbench:~$ ';
    }
  }

  start(): string {
    this.state = 'stage1_cipher';
    this.stage2Step = 0;
    return `
<div class="p-4 bg-black border-2 border-[#ff2a85] text-neutral-200 font-mono space-y-3">
  <div class="flex items-center justify-between text-[#ff2a85] font-black border-b border-neutral-800 pb-2">
    <span>🐇 // THE RABBITHOLE PROTOCOL: ACTIVATED</span>
    <span class="text-xs bg-[#ff2a85] text-black px-2 py-0.5 font-bold">LEVEL 1 / 3</span>
  </div>

  <p class="text-xs text-neutral-300">
    You have bypassed standard shell privileges and entered the interactive puzzle shell of <strong class="text-white">yusufakcakaya.com</strong>.
  </p>

  <div class="p-3 bg-neutral-900 border border-neutral-700 text-xs font-mono space-y-1.5">
    <div class="text-[#ffe600] font-bold">INTERCEPTED CYPHER TRANSMISSION:</div>
    <div class="text-[#00f0ff] tracking-widest text-sm font-black bg-black/60 p-2.5 border border-neutral-800 text-center font-mono">
      "IVOR PBQVAT"
    </div>
    <div class="text-[11px] text-neutral-400">
      [ENCRYPTION: ROT13 | HINT: Use <code class="text-[#ffe600]">rot13 "IVOR PBQVAT"</code> or type the decoded 2-word phrase]
    </div>
  </div>

  <div class="flex items-center justify-between text-xs text-neutral-400 pt-1 border-t border-neutral-800">
    <span>Type decoded passphrase to proceed</span>
    <span class="text-neutral-500">[Type <strong class="text-white">hint</strong> for clues or <strong class="text-white">exit</strong> to quit]</span>
  </div>
</div>`;
  }

  handleInput(input: string): { output: string; completed?: boolean; exit?: boolean; token?: string } {
    const raw = input.trim();
    const lower = raw.toLowerCase();

    // Global escape keywords to return back to standard shell
    if (
      lower === 'exit' ||
      lower === 'quit' ||
      lower === 'back' ||
      lower === 'q' ||
      lower === 'abort' ||
      lower === 'cancel' ||
      lower === 'clear'
    ) {
      this.state = 'idle';
      return {
        output: '<div class="text-neutral-400 font-mono py-1">// Rabbithole disconnected. Returned to Unix shell. Type <strong class="text-white">help</strong> for commands.</div>',
        exit: true
      };
    }

    // LEVEL 1: Cipher Challenge
    if (this.state === 'stage1_cipher') {
      const h = _fnv32(lower.trim());
      const isMatch = h === 0xec9bf6e5 || h === 0x7c4d72b || _fnv32(lower.replace(/[^a-z]/g, '')) === 0x7c4d72b;
      if (isMatch) {
        this.state = 'stage2_interrogation';
        this.stage2Step = 1;
        return {
          output: `
<div class="p-4 bg-black border-2 border-[#00f0ff] text-neutral-200 font-mono space-y-3">
  <div class="flex items-center justify-between text-[#00f0ff] font-black border-b border-neutral-800 pb-2">
    <span>⚡ // LEVEL 1 CLEARED: QUANTUM GATEWAY UNLOCKED</span>
    <span class="text-xs bg-[#00f0ff] text-black px-2 py-0.5 font-bold">LEVEL 2 / 3</span>
  </div>

  <p class="text-xs text-green-400 font-bold">
    ✔ Passphrase Accepted: "VIBE CODING"
  </p>

  <div class="p-3 bg-neutral-900 border border-neutral-700 text-xs font-mono space-y-2">
    <div class="text-[#ffe600] font-bold">ENTITY TRANSMISSION DETECTED:</div>
    <p class="text-neutral-300 italic">
      "Greetings traveler. I am Agent-7, a synthetic daemon residing in this browser DOM. To verify you are a fellow creator of the new web, answer my challenge:"
    </p>
    <div class="text-[#00f0ff] font-bold pt-2">
      QUESTION 1: What is the primary directive regarding UI clutter and bulky framework code?
    </div>
    <div class="text-[11px] text-neutral-300 space-y-1">
      <div>[A] Import 50 NPM packages to render a single button</div>
      <div>[B] Zero jank, delete code before writing, and treat the browser as an interactive toybox</div>
      <div>[C] Build gray SaaS dashboards with purple linear gradients</div>
    </div>
  </div>
  <div class="flex items-center justify-between text-xs text-neutral-400 pt-1 border-t border-neutral-800">
    <span>Type A, B, or C:</span>
    <span class="text-neutral-500">[Type <strong class="text-white">back</strong> to return to shell]</span>
  </div>
</div>`
        };
      } else {
        return {
          output: `<div class="text-red-400 font-mono text-xs">❌ Cipher mismatch. Hint: Decode "IVOR PBQVAT" using ROT13 (run 'rot13 "IVOR PBQVAT"'). Type <strong class="text-white">exit</strong> to quit.</div>`
        };
      }
    }

    // LEVEL 2: Interrogation
    if (this.state === 'stage2_interrogation') {
      if (this.stage2Step === 1) {
        const h = _fnv32(lower.trim());
        const isMatch = lower === 'b' || h === 0x82f3780b || h === 0x99357622 || lower.includes('zero') || lower.includes('toybox');
        if (isMatch) {
          this.stage2Step = 2;
          return {
            output: `
<div class="p-4 bg-black border-2 border-[#10b981] text-neutral-200 font-mono space-y-3">
  <div class="text-green-400 font-bold">✔ CORRECT: High velocity, zero-jank philosophy confirmed.</div>

  <div class="p-3 bg-neutral-900 border border-neutral-700 text-xs font-mono space-y-2">
    <div class="text-[#00f0ff] font-bold">QUESTION 2: What is the core stack powering the academic search engine Bountools?</div>
    <div class="text-[11px] text-neutral-300 space-y-1">
      <div>[A] WordPress with 80 plugins on Apache</div>
      <div>[B] FastAPI, Meilisearch full-text indexing, Redis cache, and Postgres</div>
      <div>[C] Static HTML generated via Microsoft FrontPage 98</div>
    </div>
  </div>
  <div class="flex items-center justify-between text-xs text-neutral-400 pt-1 border-t border-neutral-800">
    <span>Type A, B, or C:</span>
    <span class="text-neutral-500">[Type <strong class="text-white">back</strong> to return to shell]</span>
  </div>
</div>`
          };
        } else {
          return { output: `<div class="text-red-400 font-mono">❌ Agent-7 rejects that answer. Think about the manifesto in /home/fusuy/manifesto.md. (Type <strong class="text-white">back</strong> to exit)</div>` };
        }
      }

      if (this.stage2Step === 2) {
        const isMatch = lower === 'b' || lower.includes('fastapi') || lower.includes('meili');
        if (isMatch) {
          this.state = 'stage3_ast_breach';
          return {
            output: `
<div class="p-4 bg-black border-2 border-[#ffe600] text-neutral-200 font-mono space-y-3">
  <div class="flex items-center justify-between text-[#ffe600] font-black border-b border-neutral-800 pb-2">
    <span>🧬 // LEVEL 2 CLEARED: AGENT CONSCIOUSNESS SYNCHRONIZED</span>
    <span class="text-xs bg-[#ffe600] text-black px-2 py-0.5 font-bold">FINAL LEVEL 3 / 3</span>
  </div>

  <p class="text-xs text-neutral-300">
    Agent-7 has granted you write access to the site's AST Runtime Core. However, a deliberate syntax corruption is blocking the matrix generator.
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
      Command required to patch security: Type <strong class="text-white">patch ZERO_JANK</strong> or simply <strong class="text-white">ZERO_JANK</strong>
    </div>
  </div>
  <div class="flex items-center justify-between text-xs text-neutral-400 pt-1 border-t border-neutral-800">
    <span>Submit patch token:</span>
    <span class="text-neutral-500">[Type <strong class="text-white">back</strong> to return to shell]</span>
  </div>
</div>`
          };
        } else {
          return { output: `<div class="text-red-400 font-mono">❌ Incorrect answer. Check /home/fusuy/projects/bountools.txt. (Type <strong class="text-white">back</strong> to exit)</div>` };
        }
      }
    }

    // LEVEL 3: AST Patch
    if (this.state === 'stage3_ast_breach') {
      const h = _fnv32(lower.trim());
      const normH = _fnv32(lower.replace(/[\s_-]/g, ''));
      const isMatch = h === 0x99357622 || h === 0x82f3780b || h === 0xe1883798 || h === 0xe79a663d || normH === 0x99357622 || normH === 0xe1883798 || lower.includes('zero');
      if (isMatch) {
        // Reset state back to idle so normal shell resumes immediately
        this.state = 'idle';

        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(STORAGE_KEYS.RABBITHOLE_CLEARED, 'true');
        }

        return {
          output: `
<div class="p-6 bg-gradient-to-b from-neutral-950 via-black to-neutral-950 border-3 border-[#ffe600] text-white font-mono space-y-4 shadow-[0_0_35px_rgba(255,230,0,0.4)]">
  <div class="border-b-2 border-[#ffe600] pb-2 flex items-center justify-between">
    <span class="text-base sm:text-lg font-black text-[#ffe600] uppercase tracking-tight">
      🏆 // LEVEL 3 CLEARED: THE RABBITHOLE HAS BEEN CONQUERED!
    </span>
    <span class="px-2 py-0.5 bg-[#ffe600] text-black text-xs font-black">ROOT PRIVILEGES</span>
  </div>

  <p class="text-xs text-neutral-300 leading-relaxed">
    Quantum AST syntax restored. Matrix generator online. You have successfully solved the 3 questions of the Rabbithole and unlocked all encrypted artifacts in <code class="text-[#00f0ff] bg-neutral-900 px-1">/home/fusuy/secret/</code>.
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
      <div>• <code class="bg-neutral-900 px-1 text-[#ffe600]">cat secret/secret3-epistemic-truth-vibe-coding.txt</code> (Epistemic Truth)</div>
    </div>
  </div>

  <div class="text-[11px] text-neutral-500 pt-1 flex items-center justify-between border-t border-neutral-900">
    <span>✔ Returned to standard Unix shell.</span>
    <span>[Type <strong class="text-white">help</strong> or <strong class="text-white">ls secret</strong>]</span>
  </div>
</div>`,
          completed: true
        };
      } else {
        return {
          output: `<div class="text-red-400 font-mono">❌ Patch syntax rejected. Try: <strong>patch ZERO_JANK</strong> or type <strong class="text-white">exit</strong> to quit.</div>`
        };
      }
    }

    // Default fallback
    this.state = 'idle';
    return { output: '<div class="text-neutral-400 font-mono">// Returned to Unix shell.</div>', exit: true };
  }
}

/**
 * Easter Egg 2 (True Easter Egg): rabbithole2.sh runner
 */
export function runRabbithole2(): { output: string; completed: boolean; token: string } {
  const victoryToken = generateVictoryToken();

  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.PROC_UNLOCKED, 'true');
    localStorage.setItem(STORAGE_KEYS.VICTORY_TOKEN, victoryToken);
  }

  const output = `
<div id="rabbithole2-victory-container" class="my-2 font-mono text-neutral-200">
  <!-- 15-SECOND CINEMATIC AGENT, SCIENTIST & MODEL CREDITS SEQUENCE -->
  <div id="rabbithole-credits-roll" class="p-5 bg-black border-2 border-[#00f0ff] space-y-4 shadow-[0_0_25px_rgba(0,240,255,0.3)]">
    <div class="flex items-center justify-between border-b border-neutral-800 pb-2.5">
      <span class="text-sm font-black text-[#00f0ff] tracking-wider flex items-center space-x-2">
        <span class="animate-spin text-base inline-block">⚡</span>
        <span>SYNTHETIC PROTOCOL CONVERGENCE // ROLLING CREDITS</span>
      </span>
      <span id="credits-timer-badge" class="text-xs bg-[#00f0ff] text-black px-2 py-0.5 font-mono font-bold">15s</span>
    </div>

    <div class="h-64 sm:h-80 overflow-y-auto relative border border-neutral-800 bg-neutral-950 p-4 select-text space-y-6 scrollbar-thin scrollbar-thumb-neutral-700">
      <!-- SECTION 1: ARCHITECTS -->
      <div class="space-y-2">
        <div class="text-center font-black text-[#ffe600] text-xs uppercase tracking-widest border-b border-yellow-900/50 pb-1">
          — THE ARCHITECTS & PAIR —
        </div>
        <div class="flex justify-between border-b border-neutral-900 pb-1 text-xs">
          <span class="text-white font-bold">Yusuf Akçakaya (@fusuyfusuy)</span>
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
    </div>

    <!-- Live Progress Bar -->
    <div class="space-y-1">
      <div class="w-full bg-neutral-900 h-1.5 overflow-hidden border border-neutral-800">
        <div id="credits-progress-bar" class="bg-gradient-to-r from-[#00f0ff] via-[#ffe600] to-[#ff2a85] h-full w-0 transition-all duration-1000"></div>
      </div>
      <div class="flex justify-between text-[10px] text-neutral-500 font-mono">
        <span>Transmitting synthetic & human computing consciousness...</span>
        <span id="credits-countdown-text">15s remaining</span>
      </div>
    </div>
  </div>

  <!-- CONGRATULATIONS YOU HAVE SOLVED THE REAL EASTER EGG -->
  <div id="rabbithole2-final-banner" class="p-6 bg-gradient-to-b from-neutral-950 via-black to-neutral-950 border-3 border-[#ffe600] text-white font-mono space-y-4 shadow-[0_0_35px_rgba(255,230,0,0.4)] mt-3">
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
          <span>PROOF-OF-VICTORY TOKEN</span>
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

  <script>
    (function() {
      if (typeof window !== 'undefined') {
        const timerBadge = document.getElementById('credits-timer-badge');
        const countdownText = document.getElementById('credits-countdown-text');
        const progressBar = document.getElementById('credits-progress-bar');
        let timeLeft = 15;

        const interval = setInterval(() => {
          timeLeft--;
          if (timerBadge) timerBadge.textContent = timeLeft + 's';
          if (countdownText) countdownText.textContent = timeLeft + 's remaining';
          if (progressBar) progressBar.style.width = ((15 - timeLeft) / 15 * 100) + '%';

          if (timeLeft <= 0) {
            clearInterval(interval);
            window.dispatchEvent(new CustomEvent('terminal-confetti'));
          }
        }, 1000);

        setTimeout(() => {
          window.dispatchEvent(new CustomEvent('terminal-confetti'));
        }, 15000);
      }
    })();
  </script>
</div>`;

  return { output, completed: true, token: victoryToken };
}
