# OpenV UI Moodboard

Reference images for the **look and feel** of `openv-ui` (Phase 3). Drop screenshots, mockups or inspiration images
in this folder. They are **gitignored**: they stay on your machine and are never pushed, because they are usually
other people's work and OpenV is a public MIT project. Only this README is committed.

**These images must never be pushed** (owner decision). Three guards enforce it: `.gitignore`, a local pre-commit
hook that refuses staged images, and the `moodboard-private` rule in `pnpm check`, which fails CI if one is ever
tracked.

Optional: add a short `notes.md` next to the images saying what you like about each one ("dark glassy panels",
"thin borders", "big numbers on the HUD"). Notes are committed; images are not.

## Rules for agents and contributors (AGENTS.md §6, docs/03-control-plane-and-ui.md §A.6)

- **Look, never copy.** Take mood only: light and dark balance, surface layering, borders, spacing, typography feel,
  density and hierarchy. Never trace, slice or extract assets; never rebuild a screen pixel for pixel.
- Colours may be sampled only as inspiration for OpenV's own design tokens.
- Everything built must be original and CEF-safe: no `backdrop-filter` (it is broken in FiveM's CEF).
- Nothing here is ever referenced by a manifest, bundled or shipped.
- Not used before Phase 3 (`openv-ui`) unlocks.
