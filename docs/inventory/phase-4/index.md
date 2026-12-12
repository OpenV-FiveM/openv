---
title: Phase 4 inventory
description: Every Phase 4 catalogue row broken down into features, commands, settings and screens, from the owner's previous server, before anything is built.
---

# Phase 4 inventory

Roadmap deliverable 1: before any Phase 4 building, every row of the [Feature Catalogue](/feature-catalogue/) §Phase 4
is broken down here into its features, commands, settings, screens and limits. Each page reads how the owner's
previous server (Sandbox) does it, says where it goes in OpenV, and lists the improvements the owner decides on
(Sandbox is the baseline, not the ceiling: `docs/decisions.md`, 2026-12-11). What waits on a later system is marked
**Later** and moves to the [Sandbox parity list](/sandbox-parity/) when the system is built.

## Rows and pages

| Catalogue row | Page | Inventory |
| :--- | :--- | :--- |
| Chat, chat commands, OOC / proximity, templates | [Chat and commands](/inventory/phase-4/chat/) | Written |
| Staff panel; anticheat; screenshots for staff | [Staff tools](/inventory/phase-4/staff/) | Written |
| Character select scene, spawn selection, logout points | [Characters and appearance](/inventory/phase-4/characters-and-appearance/) | Written |
| Appearance: creator, clothing, barber, tattoos, surgery, outfits | [Characters and appearance](/inventory/phase-4/characters-and-appearance/) | Written |
| HUD; pause menu and player settings | [HUD and player settings](/inventory/phase-4/hud-and-settings/) | Written |
| Inventory; crafting | [Inventory and crafting](/inventory/phase-4/inventory/) | Written |
| Cash and bank accounts, wallet, ATMs, banks, transfers; billing, invoices, loans; crypto | [Finance and shops](/inventory/phase-4/finance/) | Written |
| Shops and markets | [Finance and shops](/inventory/phase-4/finance/) | Written |
| Vehicles; garages and impound; fuel (dealerships moved to Phase 5) | [Vehicles](/inventory/phase-4/vehicles/) | Written |
| Needs and status; medical | [Needs and medical](/inventory/phase-4/needs-and-medical/) | Written |
| Weapons; animations, emotes, walk styles, props; interaction and targeting | [Weapons, animations and interaction](/inventory/phase-4/weapons-animations-interaction/) | Written |
| Doors and locks; time and weather; blips, interiors, objects, NPCs, locations; sounds | [World](/inventory/phase-4/world/) | Written |
| Voice | [Voice](/inventory/phase-4/voice/) | Written |
| Loading screen | [Loading screen](/inventory/phase-4/loading-screen/) | Written |

## Decisions waiting on the owner

Each page ends with its own numbered list. Answered decisions go into `docs/decisions.md` and the page is updated.

- [Chat](/inventory/phase-4/chat/#improvements-owner-decided-2026-12-11): all 3 approved.
- [Staff tools](/inventory/phase-4/staff/#improvements-owner-decided-2026-12-11): 6 approved, `/nuke` dropped.
- [Characters and appearance](/inventory/phase-4/characters-and-appearance/#improvements-owner-decided-2026-12-11): all 4 approved.
- [HUD and player settings](/inventory/phase-4/hud-and-settings/#improvements-owner-decided-2026-12-11): all 3 approved; cortex-pause is the full reference for OpenV's own pause menu.
- [Inventory and crafting](/inventory/phase-4/inventory/#improvements-owner-decided-2026-12-11): 4 approved (cash is a `money` item backed by the ledger); item pictures left for now.
- [Finance and shops](/inventory/phase-4/finance/#improvements-owner-decided-2026-12-11): all 5 approved.
- [Vehicles](/inventory/phase-4/vehicles/#improvements-owner-decided-2026-12-11): all decided: own minigames, battery and chargers for electric cars; dealerships moved to Phase 5 with NoPixel 4.0-style ordering.
- [Needs and medical](/inventory/phase-4/needs-and-medical/#improvements-owner-decided-2026-12-12): all 3 approved.
- [Weapons, animations and interaction](/inventory/phase-4/weapons-animations-interaction/#improvements-owner-decided-2026-12-12): all approved; Sandbox's emotes come across as game facts only.
- [World](/inventory/phase-4/world/#improvements-owner-decided-2026-12-12): weather ported from Framework-V; own interior loader with all of Bob74's settings; Sandbox's sounds on the owner's server only; doors seeded per system.
- [Voice](/inventory/phase-4/voice/#improvements-owner-decided-2026-12-12): all approved; NPC voice lines logged for later.
- [Loading screen](/inventory/phase-4/loading-screen/#improvements-owner-decided-2026-12-12): all approved, with an editable changelog.
