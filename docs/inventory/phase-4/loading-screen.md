---
title: Loading screen
description: Phase 4 inventory of the loading screen, from Sandbox's sandbox-loadscreen, WHIP's whip_loadingscreen and the owner's interactive loading screen brief (real load stages, character pre-selection, world pulse, music).
---

# Loading screen

**Sandbox read:** `sandbox-loadscreen` (its React page and manifest) and the shutdown in `sandbox-base`, read
2026-12-12. **WHIP read:** the `whip_loadingscreen` README (LGPL, behaviour only). **Owner's brief:** the interactive
loading screen brief of 2026-12-11 ([Decisions](/decisions/): "Loading screen stays in Phase 4"), which this page
takes in full. Framework-V has no loading screen.
**OpenV home:** `openv-loadscreen`, which may use the `loadscreen` directive only (invariant 3); everything after the
load is `openv-ui`. Today OpenV uses no loading screen of its own; `openv-core` shuts FiveM's down at spawn.

Every tunable (texts, tips, music tracks, pictures) is a config record edited in the Control Plane (owner,
2026-12-12). Plan values as on [Chat](/inventory/phase-4/chat/).

## Sandbox and WHIP

| Sandbox / WHIP | OpenV | Plan |
| :--- | :--- | :--- |
| Logo and background picture, a progress bar, the stage in progress ("… : IN PROGRESS"), a tip line | OpenV's own design in `openv-ui`'s look | Build |
| Progress from the game's three load stages (before the map, after the map, session), counted from its load events | the real load sequence below | Build |
| Player name and queue priority message passed in at connect | the handover below | Build |
| Stays up until the framework closes it (`loadscreen_manual_shutdown`), so the game's default view never shows in between (WHIP) | same, closed when character select opens | Build |
| Tips and the server changelog, edited in the Control Plane | same (improvement 2) | Build |
| A plain fallback when the browser can't draw the full screen (WHIP: no WebGL 2) | same | Build |
| A browser preview for designing it (WHIP) | a dev-only playback in `vite dev` | Build |

## The owner's brief

| Brief | OpenV | Plan |
| :--- | :--- | :--- |
| **Real progress only**, no fake timers or percentages | every bar and step comes from a real event | Build |
| Layer A, server: connection checkpoints shown while the account, roles and character summaries are resolved, then a handover with the first stage and a `correlationId` | `playerConnecting` deferrals (already in the API ledger) plus `deferrals.handover`, verified first | Build |
| Layer B, the game: its load events (init functions, data files, map load, load progress) show the subsystem or file being loaded, real progress and the time each step took | same, each event verified into the API ledger first | Build |
| Layer C, OpenV: `CORE_RUNTIME_READY`, `SESSION_HYDRATED`, `UI_SHELL_MOUNTED`, `HANDOFF_COMPLETE` sent from the client | same, through `SendLoadingScreenMessage` (verified first) | Build |
| A stepper: completed, active (with live detail and a bar), pending; a small `correlationId` badge for support | same | Build |
| Character cards while loading: name, job and rank, cash and bank, playtime, last district, vehicle and property counts, status; a "New Character Slot" when there are none | same, with only the systems that exist (vehicles from Phase 4, properties from Phase 6) | Build |
| Pick a card to queue it for joining; character select opens with it highlighted, and falls back if it is locked or gone | same; the pick is only a hint, the server still checks ownership and spawn | Build |
| World pulse: server time, weather, players online, staffed departments | same (departments once jobs exist, Phase 5) | Build |
| Music player: play, pause, next track, mute, volume remembered | same; tracks as config (improvement 1) | Build |
| `loadscreen_cursor` and manual shutdown in the manifest; a watchdog so nobody is stuck on a frozen or black screen | same, from `resource.config.ts` | Build |
| Contracts for the handover, stage events and progress | in `packages/contracts` | Build |
| A query failure never hangs a connection | fallback data and a logged `correlationId` | Build |

## Sandbox bugs not carried over

A hard-coded "410" total that the progress bar counted towards (a fake total).

## Improvements (owner decided 2026-12-12)

All approved.

1. **Music.** No music ships in the public repos; owners add their own track links or files in the Control Plane, as
   with Sandbox's sounds ([World](/inventory/phase-4/world/)), and the player starts muted until they press play.
   **Approved.**
2. **Tips and changelog.** Rotating tips edited in the Control Plane. **Approved, with an editable changelog
   (owner):** the loading screen also shows the server's changelog (dated entries written and published in the
   Control Plane), the same record the MOTD/changelog splash on
   [Characters and appearance](/inventory/phase-4/characters-and-appearance/) uses.
3. **Balances on the loading screen.** Cash and bank stay on the character cards, sent only to that player, with a
   server toggle to hide money for owners who don't want it shown on stream. **Approved.**
