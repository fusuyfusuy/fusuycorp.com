import type { CommandDef } from "../types.ts";
import { escapeHtml } from "../ansi.ts";
import { formatFingerprint, sha256SyncHex } from "../../punk/sha256.ts";
import {
  PUNK_BYTEBEAT_PRESETS,
  encodeFormulaHash,
  mutateBytebeatFormula,
} from "../../punk/bytebeat-core.ts";

export const punkCommands: CommandDef[] = [
  {
    name: "verify",
    aliases: ["sha256"],
    description: "Compute a local-only SHA-256 stamp (0 bytes sent) on a VFS file or text",
    man: {
      name: "verify - local cryptographic SHA-256 digest & zero-upload receipt",
      synopsis: "verify [file_or_text]",
      desc: "Runs local FIPS 180-4 SHA-256 directly on your device with zero network I/O. Defaults to ~/.manifesto if no target is given.",
      examples: ["verify", "verify /etc/truth", "verify 'trust math not servers'"],
    },
    execute: (args, ctx) => {
      const isTr = ctx.vfs.lang === "tr";
      let targetLabel = "~/.manifesto";
      let payload = "";

      if (ctx.stdinText && args.length === 0) {
        targetLabel = "<stdin>";
        payload = ctx.stdinText;
      } else if (args.length > 0) {
        const joined = args.join(" ");
        const node = ctx.vfs.getNode(joined);
        if (node && node.type === "file") {
          targetLabel = joined;
          payload = node.content || "";
        } else {
          targetLabel = "<inline>";
          payload = joined;
        }
      } else {
        const node = ctx.vfs.getNode("/home/fusuy/.manifesto");
        payload = node?.content || "TRUST MATH NOT SERVERS";
      }

      const hex = sha256SyncHex(payload);
      const fp = formatFingerprint(hex);
      const webCryptoReady =
        typeof globalThis !== "undefined" && Boolean(globalThis.crypto?.subtle);
      const engineLabel = webCryptoReady
        ? "PURE-TS (WEBCRYPTO READY)"
        : "PURE-TS (OFFLINE/NO-TLS)";
      const byteLen = new TextEncoder().encode(payload).length;

      const html = `
<div class="p-3 bg-black border-2 border-[#d7ff00] text-neutral-200 font-mono text-xs space-y-1.5 my-1 select-text">
  <div class="flex items-center justify-between border-b border-neutral-800 pb-1">
    <span class="font-black text-[#d7ff00]">[VERIFY // SHA-256 LOCAL STAMP]</span>
    <span class="text-[10px] px-1.5 py-0.5 bg-[#d7ff00] text-black font-black">0 BYTES SENT</span>
  </div>
  <div><span class="text-neutral-500">${isTr ? "HEDEF:" : "TARGET:"}</span> <span class="text-[#00f0ff]">${escapeHtml(targetLabel)}</span> (${byteLen} bytes)</div>
  <div><span class="text-neutral-500">${isTr ? "PARMAK İZİ:" : "FINGERPRINT:"}</span> <span class="text-white font-bold">${escapeHtml(fp)}</span></div>
  <div class="break-all text-[11px] text-neutral-400">SHA256: ${escapeHtml(hex)}</div>
  <div class="text-[10px] text-neutral-500 pt-1 border-t border-neutral-900">
    ENGINE: ${engineLabel} // ${isTr ? "Uçak modunu aç. Tekrar çalıştır. Aynı sonuç." : "Turn on airplane mode. Run it again. Same digest."}
  </div>
</div>`;

      return {
        html,
        rawText: `SHA256(${targetLabel}) = ${hex}\nFINGERPRINT: ${fp}\nNETWORK: 0 BYTES SENT`,
        exitCode: 0,
      };
    },
  },
  {
    name: "remix",
    description: "Mutate a 1-line Bytebeat noise formula and generate a forkable #bb= link",
    man: {
      name: "remix - mutate a 1-line bytebeat synthesis formula",
      synopsis: "remix [formula]",
      desc: "Perturbs an integer or bitwise operator in a Bytebeat formula, syncs it with the home BootlegDeck if mounted, and prints a forkable #bb= launch command.",
      examples: ["remix", "remix 't*((t>>12|t>>8)&63&t>>4)'"],
    },
    execute: (args, ctx) => {
      const isTr = ctx.vfs.lang === "tr";
      const seed =
        args.length > 0
          ? args.join(" ")
          : PUNK_BYTEBEAT_PRESETS[
              Math.floor(Math.random() * PUNK_BYTEBEAT_PRESETS.length)
            ].formula;
      const mutated = mutateBytebeatFormula(seed);
      const hash = encodeFormulaHash(mutated);
      const labPath = `${isTr ? "/sandboxes/bytebeat" : "/en/sandboxes/bytebeat"}${hash}`;

      if (typeof document !== "undefined") {
        const deckInput = document.getElementById(
          "deck-formula-input"
        ) as HTMLInputElement | null;
        if (deckInput) {
          deckInput.value = mutated;
          deckInput.dispatchEvent(new Event("input", { bubbles: true }));
        }
      }

      const html = `
<div class="p-3 bg-black border-2 border-[#00f0ff] text-neutral-200 font-mono text-xs space-y-2 my-1 select-text">
  <div class="flex items-center justify-between border-b border-neutral-800 pb-1">
    <span class="font-black text-[#00f0ff]">[REMIX // 1-LINE BYTEBEAT MUTATION]</span>
    <span class="text-[10px] text-neutral-400">8kHz 8-BIT</span>
  </div>
  <div class="p-2 bg-neutral-950 border border-neutral-800 text-[#d7ff00] font-bold break-all">
    ${escapeHtml(mutated)}
  </div>
  <div class="flex flex-wrap items-center gap-2 pt-0.5">
    <button type="button" class="term-chip px-2 py-1 bg-[#d7ff00] text-black font-black text-[11px] cursor-pointer" data-command="goto ${escapeHtml(labPath)}">
      [&gt;] ${isTr ? "BYTEBEAT LAB'DA AÇ" : "LAUNCH IN BYTEBEAT LAB"}
    </button>
    <button type="button" class="term-chip px-2 py-1 bg-neutral-900 border border-[#00f0ff] text-[#00f0ff] font-bold text-[11px] cursor-pointer" data-command="remix">
      [~] ${isTr ? "TEKRAR BOZ" : "MUTATE AGAIN"}
    </button>
  </div>
</div>`;

      return {
        html,
        rawText: `FORMULA: ${mutated}\nLAUNCH: goto ${labPath}`,
        exitCode: 0,
      };
    },
  },
  {
    name: "invert",
    aliases: ["xerox"],
    description: "Toggle XEROX_NEG newsprint/carbon-toner palette token swap",
    man: {
      name: "invert / xerox - toggle zine negative print polarity",
      synopsis: "invert",
      desc: "Dispatches punk:toggle-invert to swap newsprint/carbon CSS custom properties without breaking fixed overlays or WebGL/Canvas sandboxes.",
      examples: ["invert", "xerox"],
    },
    execute: (_, ctx) => {
      const isTr = ctx.vfs.lang === "tr";
      let nextMode = "neg";
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("punk:toggle-invert"));
        nextMode =
          document.documentElement.dataset.zineMode === "neg"
            ? "XEROX_NEG"
            : "NEWSPRINT";
      }
      const msg = isTr
        ? `[XEROX] Baskı polaritesi değiştirildi -> ${nextMode}`
        : `[XEROX] Print polarity toggled -> ${nextMode}`;
      return {
        html: `<div class="text-[#d7ff00] font-mono text-xs font-bold">${escapeHtml(msg)}</div>`,
        rawText: msg,
        exitCode: 0,
      };
    },
  },
];
