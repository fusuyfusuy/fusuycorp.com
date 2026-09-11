#!/usr/bin/env python3
"""One-off archival dump of the original Genesis pair-programming session.

Not wired into `npm test` or any build step - run manually when re-archiving.
Reads a machine-local Antigravity brain directory, so the guards below exist to
turn "path missing on this machine" into one clear message instead of a raw
traceback.
"""

import json
import os
import shutil
import sys
from pathlib import Path
from typing import NoReturn

REPO_ROOT = Path(__file__).resolve().parent.parent
src_brain = (
    Path.home()
    / ".gemini"
    / "antigravity-cli"
    / "brain"
    / "61203474-7f0c-4b4c-84aa-17e0e180ef09"
)
dest_dir = REPO_ROOT / "genesis"
artifacts_dest = dest_dir / "artifacts"

src_full_jsonl = src_brain / ".system_generated" / "logs" / "transcript_full.jsonl"
src_compact_jsonl = src_brain / ".system_generated" / "logs" / "transcript.jsonl"


def fail(message: str) -> NoReturn:
    """Abort with a clear message. NoReturn lets the type checker see that
    control never continues past a guard."""
    print(f"❌ {message}", file=sys.stderr)
    raise SystemExit(1)


def load_site_config() -> dict:
    """Read the single-source deployment config, failing loudly if absent."""
    path = REPO_ROOT / "site.config.json"
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as err:
        fail(f"Cannot read {path}: {err}")


def read_jsonl(path):
    """Return parsed JSONL rows, skipping any malformed line."""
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
        fail(f"Cannot read transcript at {path}: {err}")


def write_text(path, text):
    try:
        with open(path, "w", encoding="utf-8") as f:
            f.write(text)
    except OSError as err:
        fail(f"Cannot write {path}: {err}")


def main() -> None:
    site_config = load_site_config()

    if not src_full_jsonl.exists():
        fail(
            f"Genesis transcript not found at {src_full_jsonl}.\n"
            "   This script archives a session from the original machine; "
            "the genesis/ directory is already committed, so it normally "
            "does not need re-running."
        )

    dest_dir.mkdir(parents=True, exist_ok=True)
    artifacts_dest.mkdir(parents=True, exist_ok=True)

    # 1. Copy raw JSONL transcripts
    try:
        shutil.copy2(src_full_jsonl, dest_dir / "transcript_full.jsonl")
        shutil.copy2(src_compact_jsonl, dest_dir / "transcript_compact.jsonl")
    except OSError as err:
        fail(f"Cannot copy transcripts into {dest_dir}: {err}")

    # 2. Parse and dump formatted JSON array
    steps = read_jsonl(src_full_jsonl)
    user_prompts = []
    tool_counts = {}

    for item in steps:
        if item.get("type") == "USER_INPUT":
            user_prompts.append(
                {
                    "step_index": item.get("step_index"),
                    "created_at": item.get("created_at"),
                    "content": item.get("content"),
                }
            )
        for call in item.get("tool_calls", []):
            name = call.get("name", "unknown")
            tool_counts[name] = tool_counts.get(name, 0) + 1

    try:
        with open(dest_dir / "transcript_full.json", "w", encoding="utf-8") as f:
            json.dump(steps, f, ensure_ascii=False, indent=2)
    except OSError as err:
        fail(f"Cannot write transcript_full.json: {err}")

    # 3. Copy markdown artifacts
    try:
        artifact_names = os.listdir(src_brain)
    except OSError as err:
        fail(f"Cannot list brain directory {src_brain}: {err}")

    for fname in artifact_names:
        if fname.endswith(".md"):
            try:
                shutil.copy2(src_brain / fname, artifacts_dest / fname)
            except OSError as err:
                fail(f"Cannot copy artifact {fname}: {err}")

    # 4. Generate conversation_summary.md
    def size_mb(path):
        return os.path.getsize(path) / (1024 * 1024)

    lines = [
        "# Genesis Conversation Chronicle",
        "",
        "**Conversation ID:** `61203474-7f0c-4b4c-84aa-17e0e180ef09`  ",
        "**Archived Date:** 2026-08-25  ",
        f"**Origin:** The 7-Hour Genesis Pair-Programming Session of `{site_config['domain']}`  ",
        "",
        "---",
        "",
        "## Statistics & Metrics",
        "",
        f"- **Total Execution Steps:** {len(steps):,}",
        f"- **Total User Turns:** {len(user_prompts):,}",
        f"- **Total Tool Invocations:** {sum(tool_counts.values()):,}",
        "",
        "### Tool Calls Breakdown",
        "",
    ]
    for tool, count in sorted(tool_counts.items(), key=lambda x: x[1], reverse=True):
        lines.append(f"- `{tool}`: {count:,} calls")
    lines += [
        "",
        "---",
        "",
        "## Directory Contents",
        "",
        "| File | Format | Size | Description |",
        "| :--- | :--- | :--- | :--- |",
        f"| [`transcript_full.json`](./transcript_full.json) | JSON Array | {size_mb(dest_dir / 'transcript_full.json'):.1f} MB | Formatted untruncated JSON array of all {len(steps):,} steps. |",
        f"| [`transcript_full.jsonl`](./transcript_full.jsonl) | JSONL | {size_mb(dest_dir / 'transcript_full.jsonl'):.1f} MB | Raw line-delimited JSON stream of untruncated steps. |",
        f"| [`transcript_compact.jsonl`](./transcript_compact.jsonl) | JSONL | {size_mb(dest_dir / 'transcript_compact.jsonl'):.1f} MB | Token-compacted conversation trajectory. |",
        f"| [`artifacts/`](./artifacts/) | Directory | {len([n for n in artifact_names if n.endswith('.md')])} files | Archive of all architecture designs, roadmaps, and plans. |",
        "",
        "---",
        "",
        f"## Chronological User Turn Log ({len(user_prompts)} turns)",
        "",
    ]

    for idx, prompt in enumerate(user_prompts, 1):
        txt = (prompt["content"] or "").strip()
        if len(txt) > 400:
            txt = txt[:400] + "..."
        lines += [
            f"### Turn {idx:03d} (Step {prompt['step_index']} · {prompt['created_at']})",
            "```",
            txt,
            "```",
            "",
        ]

    write_text(dest_dir / "conversation_summary.md", "\n".join(lines))
    print("Genesis conversation log successfully exported to /genesis directory!")


if __name__ == "__main__":
    main()
