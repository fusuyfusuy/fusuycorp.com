import json
import re
import os
from datetime import datetime
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent

# Portable transcript path resolution (prefer repo archive, fallback to brain log)
repo_compact_transcript = REPO_ROOT / "genesis" / "transcript_compact.jsonl"
repo_full_transcript = REPO_ROOT / "genesis" / "transcript_full.jsonl"
brain_transcript = Path.home() / ".gemini" / "antigravity-cli" / "brain" / "61203474-7f0c-4b4c-84aa-17e0e180ef09" / ".system_generated" / "logs" / "transcript.jsonl"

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
    text = re.sub(r'<USER_REQUEST>\s*', '', text)
    text = re.sub(r'\s*</USER_REQUEST>', '', text)
    text = re.sub(r'<ADDITIONAL_METADATA>.*?</ADDITIONAL_METADATA>', '', text, flags=re.DOTALL)
    text = re.sub(r'<CONTEXT_SUMMARY>.*?</CONTEXT_SUMMARY>', '', text, flags=re.DOTALL)
    return text.strip()

steps = []
with open(transcript_path, "r", encoding="utf-8") as f:
    for line in f:
        line = line.strip()
        if not line:
            continue
        try:
            steps.append(json.loads(line))
        except Exception:
            pass

output_lines = [
    "# The Genesis Vibe-Coding Session: Building yusufakcakaya.com",
    "",
    "> **Unredacted Chronicle & Pair-Programming Trajectory**",
    "> **Participants**: Yusuf Akçakaya (`@fusuyfusuy`) & Antigravity (Google DeepMind Agent)",
    "> **Date**: August 23–24, 2026",
    "> **Architecture**: Astro 5 SSG, Pure Canvas 2D & WebAudio DSP, Zero-Dependency Zero-Jank",
    "",
    "---",
    "",
    "## 📜 Chronological Session Stream",
    ""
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
output_lines.append("If you are reading this transcript file from inside the terminal VFS `/home/fusuy/secret/genesis_transcript.md` or downloaded it after conquering the Rabbithole ARG, you have successfully reverse-engineered the shell configuration bug and proven your hacker curiosity.")
output_lines.append("")
output_lines.append("Send your cryptographic token to **heysen@yusufakcakaya.com**.")

with open(output_md_path, "w", encoding="utf-8") as f:
    f.write("\n".join(output_lines))

print(f"✓ Successfully exported session transcript to {output_md_path} ({os.path.getsize(output_md_path) / 1024:.1f} KB)")
