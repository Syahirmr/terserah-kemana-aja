# AGENTS.md — Execution Rules (Vario Rush)

- **Source of Truth**: Always read `GAME_SPEC.md` and `STATE.md` before coding.
- **No Bloat Scans**: Never scan `node_modules/`, `dist/`, or lockfiles.
- **Modular Only**: Keep files separated across `src/config`, `src/state`, `src/input`, `src/physics`, `src/entities`, `src/renderer`, `src/audio`, `src/ui`.
- **Playable-First**: Follow current phase strictly (do NOT add Phase 4 shaders/audio during Phase 3A Greybox).
- **Verification Gate**: Before reporting done, run `npx tsc --noEmit`, `npm run build`, open in browser at 9:16 mobile viewport (390x844), verify 0 uncaught console/runtime errors, and test `MENU -> PLAYING -> GAMEOVER -> RESTART`.
- **Fail-Fast**: Max 2 retries on the same error; stop and report root cause.
- **Permissions**: Auto-execute code, procedural assets, local browser tests. ASK before deleting master assets, global installs, or `git push`.
