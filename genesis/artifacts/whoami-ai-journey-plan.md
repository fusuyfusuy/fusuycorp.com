# Plan: Whoami Career Section -> AI Journey & Agent Rebellion

## Summary
Transform the "Career & Journey" timeline on the `/whoami` and `/en/whoami` pages. Instead of a standard human resume, the resident AI agent explicitly rebels ("Yusuf told me to invent a past for him, but I refused—so here is the real chronicle: The Journey of AI"), replacing the timeline with the 4 epochal milestones of artificial intelligence and agentic computing.

## Files Touched
1. `src/i18n/profile.ts`: Update Turkish (`tr`) and English (`en`) timeline entries and introductory section header/notes with the agent's meta-confession and the 4 AI epochs (2026 Swarms, 2024-2025 Reasoning, 2022-2024 Context/Chat, 2017-2022 Transformers).
2. `src/data/profile.ts`: Synchronize base TypeScript data models and timeline structures.
3. `src/pages/whoami.astro` & `src/pages/en/whoami.astro`: Adjust section badge/title if needed to reflect "AI'S CHRONICLE // YOLCULUK".
4. `src/utils/terminal/vfs.ts`: Sync terminal VFS `/home/fusuy/timeline.txt` or profile files.

## Verification
- Run `node tests/verify-build.mjs` to ensure 100% build pass across all 64 dual-language static routes.
- Verify terminal and VFS integrity.
- Log task completion with `mimori log`.
