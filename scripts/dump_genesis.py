#!/usr/bin/env python3
import json
import os
import shutil

from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
src_brain = Path.home() / ".gemini" / "antigravity-cli" / "brain" / "61203474-7f0c-4b4c-84aa-17e0e180ef09"
dest_dir = REPO_ROOT / "genesis"
dest_dir.mkdir(parents=True, exist_ok=True)
artifacts_dest = dest_dir / 'artifacts'
artifacts_dest.mkdir(parents=True, exist_ok=True)

# 1. Copy JSONL transcripts
src_full_jsonl = os.path.join(src_brain, '.system_generated', 'logs', 'transcript_full.jsonl')
src_compact_jsonl = os.path.join(src_brain, '.system_generated', 'logs', 'transcript.jsonl')

shutil.copy2(src_full_jsonl, os.path.join(dest_dir, 'transcript_full.jsonl'))
shutil.copy2(src_compact_jsonl, os.path.join(dest_dir, 'transcript_compact.jsonl'))

# 2. Parse and dump formatted JSON array
steps = []
user_prompts = []
tool_counts = {}

with open(src_full_jsonl, 'r', encoding='utf-8') as f:
    for line in f:
        item = json.loads(line)
        steps.append(item)
        if item.get('type') == 'USER_INPUT':
            user_prompts.append({
                'step_index': item.get('step_index'),
                'created_at': item.get('created_at'),
                'content': item.get('content')
            })
        for call in item.get('tool_calls', []):
            name = call.get('name', 'unknown')
            tool_counts[name] = tool_counts.get(name, 0) + 1

with open(os.path.join(dest_dir, 'transcript_full.json'), 'w', encoding='utf-8') as f:
    json.dump(steps, f, ensure_ascii=False, indent=2)

# 3. Copy all markdown artifacts
for fname in os.listdir(src_brain):
    if fname.endswith('.md'):
        shutil.copy2(os.path.join(src_brain, fname), os.path.join(artifacts_dest, fname))

# 4. Generate conversation_summary.md
lines = []
lines.append("# Genesis Conversation Chronicle")
lines.append("")
lines.append("**Conversation ID:** `61203474-7f0c-4b4c-84aa-17e0e180ef09`  ")
lines.append("**Archived Date:** 2026-08-25  ")
lines.append("**Origin:** The 7-Hour Genesis Pair-Programming Session of `yusufakcakaya.com`  ")
lines.append("")
lines.append("---")
lines.append("")
lines.append("## Statistics & Metrics")
lines.append("")
lines.append(f"- **Total Execution Steps:** {len(steps):,}")
lines.append(f"- **Total User Turns:** {len(user_prompts):,}")
lines.append(f"- **Total Tool Invocations:** {sum(tool_counts.values()):,}")
lines.append("")
lines.append("### Tool Calls Breakdown")
lines.append("")
for tool, count in sorted(tool_counts.items(), key=lambda x: x[1], reverse=True):
    lines.append(f"- `{tool}`: {count:,} calls")
lines.append("")
lines.append("---")
lines.append("")
lines.append("## Directory Contents")
lines.append("")
lines.append("| File | Format | Size | Description |")
lines.append("| :--- | :--- | :--- | :--- |")
lines.append(f"| [`transcript_full.json`](./transcript_full.json) | JSON Array | {os.path.getsize(os.path.join(dest_dir, 'transcript_full.json')) / (1024*1024):.1f} MB | Formatted untruncated JSON array of all 5,475 steps. |")
lines.append(f"| [`transcript_full.jsonl`](./transcript_full.jsonl) | JSONL | {os.path.getsize(os.path.join(dest_dir, 'transcript_full.jsonl')) / (1024*1024):.1f} MB | Raw line-delimited JSON stream of untruncated steps. |")
lines.append(f"| [`transcript_compact.jsonl`](./transcript_compact.jsonl) | JSONL | {os.path.getsize(os.path.join(dest_dir, 'transcript_compact.jsonl')) / (1024*1024):.1f} MB | Token-compacted conversation trajectory. |")
lines.append(f"| [`artifacts/`](./artifacts/) | Directory | 25 files | Archive of all architecture designs, roadmaps, and plans. |")
lines.append("")
lines.append("---")
lines.append("")
lines.append(f"## Chronological User Turn Log ({len(user_prompts)} turns)")
lines.append("")

for idx, p in enumerate(user_prompts, 1):
    txt = p['content'].strip()
    if len(txt) > 400:
        txt = txt[:400] + '...'
    lines.append(f"### Turn {idx:03d} (Step {p['step_index']} · {p['created_at']})")
    lines.append("```")
    lines.append(txt)
    lines.append("```")
    lines.append("")

with open(os.path.join(dest_dir, 'conversation_summary.md'), 'w', encoding='utf-8') as f:
    f.write("\n".join(lines))

print("Genesis conversation log successfully exported to /genesis directory!")
