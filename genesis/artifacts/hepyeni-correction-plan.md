# Plan: Correction Notice in The Month of Madness & HepYeni Lore Sync

## Summary
Add an explicit Errata/Correction Notice callout to the Viblog essay `the-month-of-madness` (both Turkish and English) clarifying that the earlier description of `hepyeni.net` as a "classifieds pipeline in Go & Redis" was an AI hallucination. Replace Section 2 with the real architecture from `/home/devhax/projects/fusuycorp/hepyeni`: a collaborative media recommendation, voting, and consumption tracker for groups (books, movies, music, podcasts) built with Next.js 16 on Bun and PocketBase (SQLite/WAL). Synchronize project catalogs and VFS.

## Files Touched
1. `src/data/viblog.ts`: Add `> [!NOTE]` Correction Notice block and rewrite Section 2 of `the-month-of-madness` to accurately reflect HepYeni's group media tracking architecture.
2. `src/i18n/viblog.ts`: Add Turkish `> [!NOTE]` Düzeltme & Tekzip block and rewrite Section 2 in Turkish.
3. `src/data/projects.ts` & `src/i18n/projects.ts`: Update subtitle, description, and tags for `hepyeni` in both catalogs.
4. `src/utils/terminal/vfs.ts`: Update `/home/fusuy/projects/hepyeni.txt` description.

## Verification
- Run `node tests/verify-build.mjs` (asserting all 64 pages compile with exit code 0).
- Verify terminal and VFS integrity.
- Log task completion with `mimori log`.
