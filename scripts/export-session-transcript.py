import json
import os
import re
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

output_md_path = REPO_ROOT / "genesis" / "genesis-session-transcript.md"


def clean_text(text):
    if not text:
        return ""
    # Strip internal prompt wrapper tags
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

    # Format user vs agent turns
    if stype == "USER_INPUT":
        output_lines.append(f"### 👤 User Prompt #{turn_num}  `[{created_at}]`")
        output_lines.append(f"```text\n{cleaned}\n```\n")
        turn_num += 1
    elif stype == "PLANNER_RESPONSE":
        # Check if contains tool action or direct text
        summary = s.get("toolSummary", "")
        if summary:
            output_lines.append(f"**🛠️ Agent Action**: *{summary}*\n")
        elif len(cleaned) > 20 and not cleaned.startswith("{"):
            output_lines.append(f"#### 🤖 Agent Response\n\n{cleaned}\n")

output_lines.append("")
output_lines.append("---")
output_lines.append("")
output_lines.append("## 🏆 Proof of Easter Egg Conquest")
output_lines.append(
    "If you are reading this transcript file from inside the terminal VFS `/home/fusuy/secret/genesis_transcript.md` or downloaded it after conquering the Rabbithole ARG, you have successfully reverse-engineered the shell configuration bug and proven your hacker curiosity."
)
output_lines.append("")
output_lines.append("Send your cryptographic token to **hey@fusuycorp.com**.")

_write_text(output_md_path, "\n".join(output_lines))

print(
    f"✓ Successfully exported session transcript to {output_md_path} ({os.path.getsize(output_md_path) / 1024:.1f} KB)"
)
