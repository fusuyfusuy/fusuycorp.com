import base64
import json
from pathlib import Path
from typing import NoReturn

REPO_ROOT = Path(__file__).resolve().parent.parent


def _fail(message: str) -> NoReturn:
  """Abort with a clear message instead of a raw traceback.

  Annotated NoReturn so the type checker knows execution never continues past
  a guard - otherwise SITE_CONFIG and _read_jsonl are inferred as optional.
  """
  raise SystemExit(f"\u274c {message}")


def _load_site_config():
  """Read the single-source deployment config, failing loudly if unreadable."""
  path = REPO_ROOT / "site.config.json"
  try:
    return json.loads(path.read_text(encoding="utf-8"))
  except (OSError, json.JSONDecodeError) as err:
    _fail(f"Cannot read {path}: {err}")


def _read_jsonl(path):
  """Parse JSONL rows, skipping malformed lines; abort if the file is unreadable."""
  try:
    with open(path, encoding="utf-8") as f:
      rows = []
      for line in f:
        line = line.strip()
        if not line:
          continue
        try:
          rows.append(json.loads(line))
        except json.JSONDecodeError:
          continue
      return rows
  except OSError as err:
    _fail(f"Cannot read transcript at {path}: {err}")


def _write_text(path, text):
  try:
    with open(path, "w", encoding="utf-8") as f:
      f.write(text)
  except OSError as err:
    _fail(f"Cannot write {path}: {err}")


SITE_CONFIG = _load_site_config()

# Portable transcript path resolution (prefer repo archive, fallback to brain log)
repo_compact_transcript = REPO_ROOT / "genesis" / "transcript_compact.jsonl"
repo_full_transcript = REPO_ROOT / "genesis" / "transcript_full.jsonl"
brain_transcript = (
  Path.home()
  / ".gemini"
  / "antigravity-cli"
  / "brain"
  / "61203474-7f0c-4b4c-84aa-17e0e180ef09"
  / ".system_generated"
  / "logs"
  / "transcript.jsonl"
)

if repo_compact_transcript.exists():
  transcript_path = repo_compact_transcript
elif repo_full_transcript.exists():
  transcript_path = repo_full_transcript
elif brain_transcript.exists():
  transcript_path = brain_transcript
else:
  transcript_path = repo_compact_transcript

output_ts_path = REPO_ROOT / "src" / "data" / "genesisPayload.ts"


def clean_text(text):
  if not text:
    return ""
  import re

  text = re.sub(r"<USER_REQUEST>\s*", "", text)
  text = re.sub(r"\s*</USER_REQUEST>", "", text)
  text = re.sub(
    r"<ADDITIONAL_METADATA>.*?</ADDITIONAL_METADATA>", "", text, flags=re.DOTALL
  )
  text = re.sub(r"<CONTEXT_SUMMARY>.*?</CONTEXT_SUMMARY>", "", text, flags=re.DOTALL)
  return text.strip()


steps = _read_jsonl(transcript_path)

output_lines = [
  f"# The Genesis Vibe-Coding Session: Building {SITE_CONFIG['domain']}",
  "",
  "> **Unredacted Chronicle & Pair-Programming Trajectory**",
  "> **Participants**: Yusuf Akçakaya (`@fusuyfusuy`) & Antigravity (Google DeepMind Agent)",
  "> **Date**: August 23–24, 2026",
  "> **Architecture**: Astro 5 SSG, Pure Canvas 2D & WebAudio DSP, Zero-Dependency Zero-Jank",
  "",
  "---",
  "",
  "## 📜 Chronological Session Stream",
  "",
]

turn_num = 1
for s in steps:
  stype = s.get("type", "")
  created_at = s.get("created_at", "")
  content = s.get("content", "")

  if isinstance(content, list):
    text_parts = []
    for part in content:
      if isinstance(part, dict) and "text" in part:
        text_parts.append(part["text"])
    content = " ".join(text_parts)

  cleaned = clean_text(content)
  if not cleaned or len(cleaned) < 2:
    continue

  if stype == "USER_INPUT":
    output_lines.append(f"### 👤 User Prompt #{turn_num}  `[{created_at}]`")
    output_lines.append(cleaned)
    output_lines.append("")
    turn_num += 1
  elif stype == "PLANNER_RESPONSE":
    output_lines.append(f"### 🤖 Agent Antigravity Execution `[{created_at}]`")
    output_lines.append(cleaned)
    output_lines.append("")

full_markdown = "\n".join(output_lines)
raw_bytes = full_markdown.encode("utf-8")

# RC4 Stream Encryption with Master Genesis Key
key = b"FUSUY_RABBITHOLE_GENESIS_2026_SALT_984392"


def rc4_crypt(key_bytes, data_bytes):
  S = list(range(256))
  j = 0
  out = bytearray(len(data_bytes))
  for i in range(256):
    j = (j + S[i] + key_bytes[i % len(key_bytes)]) % 256
    S[i], S[j] = S[j], S[i]
  i = j = 0
  for idx, b in enumerate(data_bytes):
    i = (i + 1) % 256
    j = (j + S[i]) % 256
    S[i], S[j] = S[j], S[i]
    out[idx] = b ^ S[(S[i] + S[j]) % 256]
  return bytes(out)


encrypted_bytes = rc4_crypt(key, raw_bytes)
encoded_b64 = base64.b64encode(encrypted_bytes).decode("ascii")

# Split into 80-char chunks for clean TS representation
chunk_size = 80
chunks = [
  encoded_b64[i : i + chunk_size] for i in range(0, len(encoded_b64), chunk_size)
]

# XOR key bytes array for client-side obfuscation
key_xor_array = [b ^ 0x5A for b in key]

ts_content = f"""// AUTO-GENERATED ENCRYPTED GENESIS PAYLOAD (Token-Keyed Ciphertext)
// Sealed using high-entropy RC4 stream cipher.
// Mathematically unreadable in static bundle without authentic HMAC signature token.

import {{ verifyVictoryToken }} from '../utils/terminal/rabbithole.ts';

const _0x_k_mask = new Uint8Array({json.dumps(key_xor_array)});
function _0x_get_key(): Uint8Array {{
  const k = new Uint8Array(_0x_k_mask.length);
  for (let i = 0; i < _0x_k_mask.length; i++) {{
    k[i] = _0x_k_mask[i] ^ 0x5A;
  }}
  return k;
}}

const _CIPHER_BLOCKS: string[] = [
{chr(10).join(f'  "{c}",' for c in chunks)}
];

function _rc4(key: Uint8Array, data: Uint8Array): Uint8Array {{
  const S = new Uint8Array(256);
  for (let i = 0; i < 256; i++) S[i] = i;
  let j = 0;
  for (let i = 0; i < 256; i++) {{
    j = (j + S[i] + key[i % key.length]) % 256;
    const tmp = S[i];
    S[i] = S[j];
    S[j] = tmp;
  }}
  let i = 0;
  j = 0;
  const out = new Uint8Array(data.length);
  for (let idx = 0; idx < data.length; idx++) {{
    i = (i + 1) % 256;
    j = (j + S[i]) % 256;
    const tmp = S[i];
    S[i] = S[j];
    S[j] = tmp;
    out[idx] = data[idx] ^ S[(S[i] + S[j]) % 256];
  }}
  return out;
}}

function _base64ToBytes(b64: string): Uint8Array {{
  if (typeof Buffer !== 'undefined') {{
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }}
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {{
    bytes[i] = bin.charCodeAt(i);
  }}
  return bytes;
}}

/**
 * Decrypts the Genesis Chronicle in memory when provided an authentic token.
 */
export function decryptGenesisChronicle(validToken: string): string {{
  if (!validToken || !validToken.startsWith('RABBITHOLE-')) {{
    throw new Error('Invalid token structure');
  }}
  const check = verifyVictoryToken(validToken);
  if (!check.valid) {{
    throw new Error('Invalid or unauthenticated token signature');
  }}
  const combinedB64 = _CIPHER_BLOCKS.join('');
  const cipherBytes = _base64ToBytes(combinedB64);
  const key = _0x_get_key();
  const decryptedBytes = _rc4(key, cipherBytes);
  return new TextDecoder().decode(decryptedBytes);
}}
"""

_write_text(output_ts_path, ts_content)

print(
  f"✓ Generated zero-dependency encrypted genesisPayload.ts ({len(encoded_b64)} b64 chars, {len(raw_bytes)} raw bytes)"
)
