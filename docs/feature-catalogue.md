---
title: Feature Catalogue
description: Every system the complete OpenV server will ship, which resource owns it, which phase builds it and how far it is.
---

# Feature Catalogue

OpenV is a framework **and** a complete, ready-to-run roleplay server built on it. This page lists every system
that server needs, the OpenV resource that will own it, the phase that builds it and its status. Owners can run the
whole server as shipped, or turn modules off and bring their own.

**Rules**

- Nothing leaves this list without the owner saying so. A system that is cut is marked **Cut**, with the date.
- Every system is designed and written for OpenV: the checklist comes from the owner's previous server and from
  Framework-V, but no code, markup, CSS or look is copied from anything (AGENTS.md §6).
- Before a phase starts, its rows are broken down into a per-module inventory (every feature, command, setting and
  screen), the way Framework-V inventoried each resource before porting it.
- A row is **Done** only when it is built, documented and tested in game by the owner.

Status: **Done** · **In progress** · **Planned** · **Maybe** (owner undecided) · **Ask** (owner decision needed) · **Cut**.

## Phase 1: Core kernel (`openv-core`)

| System | Notes | Status |
| :--- | :--- | :--- |
| Database adapter and migrations | deadlines, circuit breaker, checksums | Done |
| Sessions and identity | one session per connection, account per licence | Done |
| RPC guardrails | validation, rate limits, timed actions | Done |
| Telemetry and logs | four streams, stored log lines, Discord channels, `events` | Done |
| State-bag guard | server-only writes, forged values reverted | Done |
| Ledger and taxes | double-entry, reversals, tax rules | Done |
| Permissions (RBAC) | roles, expiring overrides, risk tiers | Done |
| Config records | draft, publish, rollback | Done |
| Zones | shapes, server checks, client mirror | Done |
| `doctor` | setup diagnostics | Done |
| `support-bundle` | redacted snapshot for maintainers | Done |
| `/bug` | player bug reports with a snapshot; `bugs` for staff | Done |
| Time helpers | durations and UTC cron in `@openv/shared` | Done |
| `openv-devtest` | console/F8 test commands | Done |
| Docs website | built from `docs/` | Done |

## Phase 2: SDKs and foundations

Inventoried 2026-12-10 from `docs/05-roadmap.md`, Framework-V (`packages/core-server`, `packages/core-client`,
`fv-core/src/server/{characters,identity}`) and its sandbox inventories (`docs/sandbox/sandbox-characters.md`,
`sandbox-queue.md`, `sandbox-keybinds.md`). Framework-V is the checklist, not the code: OpenV writes its own.

| System | Notes | Resource | Status |
| :--- | :--- | :--- | :--- |
| Kernel exports | one typed export surface on `openv-core` that every SDK call goes through; per-resource teardown | `openv-core` | Done |
| Server SDK | RPC and events, ledger, permissions, zones, config records, telemetry, state, routing buckets, module database (own tables and migrations) | `@openv/sdk-server` | Done |
| Client SDK | RPC and events, zones, state, keybinds, the local character | `@openv/sdk-client` | Done |
| Hooks | named hooks modules join with priorities (`characters:created`, `characters:spawnOverride`, …); a failing handler is logged and skipped | `openv-core` + SDK | Done |
| Scheduler | cron and interval jobs with pause, resume and skip, on the shared UTC cron | SDK | Done |
| Module template | `pnpm new <name> --group modules`: SDK only, no kernel imports (enforced by `pnpm check`) | tooling | Done |
| Sample module | built only on the SDK; proves the exit criterion in game | `[modules]` | Done |
| Characters: store | `ov_characters`: names, date of birth, gender, state id (never reused), position, health, armour, metadata; soft delete | `openv-core` | Done |
| Characters: rules | per-account limit (config, staff node for more), name and age validation, play/logout, periodic and drop saves | `openv-core` | Done |
| Characters: spawn | last location, default spawn points as config records, `characters:spawnPoints` / `spawnOverride` hooks (jail, ICU later) | `openv-core` | Done |
| Characters: staff commands | list, logout a player, logout all | `openv-core` | Done |
| Characters: AFK at selection | warn, then kick; staff exempt; on/off as config | `openv-core` | Done |
| Connect queue | priority (crash grace, temporary, role priority, capped), saved position, live position text, held slots, close for restart | `openv-core` | Done |
| Whitelist | a permission node to join, on/off as config | `openv-core` | Done |
| Bans | by identifier and hardware token, temporary or permanent, revoke, checked on connect | `openv-core` | Done |
| Keybinds registry | rebindable key mappings, only while a character is loaded, disable/enable, key name for prompts | `openv-core` client + SDK | Done |
| Government and treasury | government principal and treasury accounts (the kernel's `government:state` treasury; government jobs pay from it) | `openv-gov` | Done |
| Tax policy | rates and rules as the kernel's `economy.taxRules` records (Sandbox had no taxes, so `openv-gov` adds no wrapper) | `openv-gov` | Done |
| Jobs (societies) | Sandbox's jobs: Government or Company, workplaces, grades with level and permission flags, several per character; company accounts, government jobs on the treasury (what waits on later systems: `sandbox-parity.md`) | `openv-gov` | Done |
| Guides | create a module, using the ledger, declaring permissions, config records, testing | `docs/guides/modules/` | Done |
| SDK reference | generated from the SDK packages and checked by `docs:check` | `docs/reference/generated/` | Done |

Not in Phase 2 (later rows): appearance and the selection scene (Phase 4), phone numbers (`openv-phone`, Phase 6),
starter items (inventory, Phase 4), jail and ICU spawns (Phase 5), reputation (later).

## Phase 3: UI and Control Plane

Inventoried 2026-12-11 from `docs/03-control-plane-and-ui.md`, `docs/05-roadmap.md`, Sandbox's `sandbox-hud`,
`sandbox-menu` and `sandbox-characters` (through Framework-V's `docs/sandbox/sandbox-hud.md` and
`sandbox-characters.md`) and the layout of Framework-V's `fv-ui`. Screens for systems of later phases (vehicle HUD,
status bars, interaction menu, targeting, death screen, …) come with those systems.

| System | Notes | Resource | Status |
| :--- | :--- | :--- | :--- |
| NUI host | the only `ui_page`, one document and bundle; Chromium version recorded in the API ledger; build fails if any other resource declares `ui_page` or calls the focus natives | `openv-ui` (built and enforced; the Chromium version is still to be recorded in the API ledger) | In progress |
| Page bridge | typed push/request maps between client and page, every request answers, pushes queued until the page is ready | `openv-ui` | Done |
| View registry | views declared in contracts (owner, focus, keep game input, layer), opened and closed through the client SDK (`Ui.open`, `Ui.close`) | `openv-ui` + SDK | Done |
| Focus stack | one place calls the focus natives; game input kept only if every focusing view asks; Escape closes the top closable view | `openv-ui` | Done |
| Cleanup | a stopping resource's views close; `openv-ui` stopping releases focus first; logout closes all non-system views; a reset (Sandbox `/uir`) closes everything | `openv-ui` | Done |
| Design tokens and component kit | one token file (colour, radius, spacing, type scale), buttons, inputs, lists, sheets; CEF-safe rules (no `backdrop-filter`), rem scale from the game resolution, reduced motion, bundled fonts with licences | `openv-ui` | Done |
| Dev preview | the page in a browser with mock data, over a `design/ui-backdrops/` image loaded from the owner's disk (never bundled) | `openv-ui` | Done |
| Notifications | Sandbox: success, warn, error, info, standard, custom (icon, style), duration (2.5 s default), persistent by id with remove, clear all; client and server | `openv-ui` + SDK | Done |
| Progress | Sandbox: label, duration, cancelable (on the cancel key release), not while dead, disarm, control disables, animation or scenario, props; start and tick callbacks; fail, cancel, finish; server-started progress checked against the server's clock | `openv-ui` + SDK | Done |
| Confirm dialog | Sandbox: title, description, yes/no labels, with sounds | `openv-ui` + SDK | Done |
| Input dialog | Sandbox: text, number, multiline, select fields (in-page select, never native) | `openv-ui` + SDK | Done |
| List menu | Sandbox: items with submenus, back and close | `openv-ui` + SDK | Done |
| Settings menu | Sandbox `sandbox-menu`: button, advanced button, slider, ticker, checkbox, colour picker, colour list, input, number, select, text, submenu; live item updates | `openv-ui` + SDK | Done |
| Light and dark themes | every colour a token; a light palette beside the dark default; switched by the player in game once player settings exist | `openv-ui` (both palettes built; the in-game switch waits on player settings, Phase 4) | In progress |
| Action prompts | Sandbox: show/hide by id with the key name from the keybinds registry, all hidden on logout | `openv-ui` + SDK | Done |
| Info overlay | Sandbox: title and description panel, show/close | `openv-ui` + SDK | Done |
| Character select, create, spawn screens | over the Phase 2 character service: list, create (names, date of birth, gender, rules from `characters.rules`), delete, play, spawn picker from `characters.spawnPoints`, AFK warning; the 3D selection scene and the bus stop spawn screen are built (2026-12-12); peds wear appearance once it is built | `openv-ui` (finished with appearance in Phase 4) | In progress |
| Control Plane shell | sections hidden unless the viewer holds their node; server re-checks every request | `openv-control-plane` | Done |
| Config editor | every registered namespace: forms generated from the schema, Draft → Validate → Diff → Publish → Rollback, change sets, history | `openv-control-plane` | Done |
| 3D builders | translate/rotate gizmos, polygon and box/sphere zones, points with heading, snap to ground, published vs draft ghosts, cursor/fly toggle with key hints; zones live for all players on publish | `openv-control-plane` (zone and point builders built; entity placements and routes come with the first Phase 4 system that needs them) | In progress |
| Overview, players and sessions, roles and overrides, taxes, ledger explorer | the console's `doctor`, `sessions`, `role`/`perm`, tax rules and `ledger` as screens | `openv-control-plane` | Done |
| Live monitor and correlation search | `security_telemetry` live, all four streams by `correlationId` | `openv-control-plane` | Done |
| Owner guides for the Control Plane | `docs/guides/owners/` | docs | Planned |
| Realtime sidecar (live UI pushes, web side, Discord bot) | optional; design written and signed off before any code ([design](/06-realtime-sidecar/), signed off 2026-12-11) | separate service (live pushes built; the web side and bot later) | In progress |

## Phase 4: Playable base

| System | Resource | Status |
| :--- | :--- | :--- |
| Character select scene, spawn selection, logout points | `openv-player` (select scene with config-driven scenes and places, and the bus stop spawn screen: built and tested 2026-12-12; logout points come with interaction; peds wear appearance once it is built) | In progress |
| Appearance: creator, clothing, barber, tattoos, surgery, outfits | `openv-player` | Planned |
| HUD: health, armour, needs, voice, vehicle, compass, crosshair | `openv-ui` + `openv-player` (status HUD built and tested 2026-12-12, its look to be redone at polish: health, armour, statuses and buffs other systems add, the busy check, F11; location, compass and minimap built and tested 2026-12-12, look also to be redone at polish; state ids on U, the zoom and `/uir` built and tested 2026-12-14 in `openv-player`; needs, voice, vehicle and the other layouts follow) | In progress |
| Pause menu and player settings: OpenV's own pause menu built from cortex-pause's ideas (pages, map with places and routes, staff-edited news/rules/guides, keybind editor), HUD options, light / dark theme (see decisions, 2026-12-11) | `openv-ui` | Planned |
| Chat, chat commands, OOC / proximity, templates | `openv-core` | Planned |
| Staff panel: players, kick/ban, spectate, teleport, noclip, reports, logs, world tools (tabs and player-page actions inside the one Home staff panel) | `openv-admin` | Planned |
| Anticheat (god mode, noclip, invisibility, weapons, explosions, honeypots, AFK) | `openv-admin` | Planned |
| Screenshots for staff | `openv-admin` | Planned |
| Inventory: items, stashes, drops, containers, weights, durability | `openv-inventory` | Planned |
| Crafting | `openv-inventory` | Planned |
| Cash and bank accounts, wallet, ATMs, banks, transfers | `openv-finance` | Planned |
| Billing, invoices, loans | `openv-finance` | Planned |
| Crypto | `openv-finance` | Planned |
| Shops and markets | `openv-finance` + `openv-inventory` | Planned |
| Vehicles: ownership, plates, keys, locks | `openv-vehicles` | Planned |
| Garages and impound | `openv-vehicles` | Planned |
| Fuel | `openv-vehicles` | Planned |
| Needs and status: hunger, thirst, stress, buffs | `openv-player` | Planned |
| Medical: damage, limbs, bleeding, death, revive, hospital | `openv-player` | Planned |
| Weapons: damage modifiers, attachments, serials | `openv-player` | Planned |
| Animations, emotes, walk styles, props | `openv-player` | Planned |
| Interaction and targeting (look-at interactions) | `openv-player` | Planned |
| Doors and locks | `openv-world` | Planned |
| Time and weather sync, island regions | `openv-world` | Planned |
| Blips, interiors (IPLs), world objects, NPCs, locations | `openv-world` | Planned |
| Sounds (3D audio) | `openv-world` | Planned |
| Voice: proximity, radio, phone calls, megaphone, speakers | `openv-voice` + a LiveKit media server (see decisions) | Planned |
| Loading screen | `openv-loadscreen` | Planned |

## Phase 5: Services and jobs

| System | Resource | Status |
| :--- | :--- | :--- |
| Duty and payroll (on top of `openv-gov` jobs; see [Sandbox Parity Log](/sandbox-parity/)) | `openv-jobs` | Planned |
| Dealerships: staffed sales, NoPixel 4.0-style vehicle ordering (Mosley's and the other dealers), stock, test drives, loans, buyback, rentals (moved from Phase 4 by the owner, 2026-12-11) | `openv-vehicles` | Planned |
| Police: cuffs, escort, search, seize, radar, speed gun, armoury | `openv-gov` | Planned |
| Evidence, CCTV, mugshots | `openv-gov` | Planned |
| Fines, tickets, jail, community service | `openv-gov` | Planned |
| MDT: records, warrants, reports | `openv-gov` | Planned |
| Licences (driving, weapons, business) | `openv-gov` | Planned |
| EMS and hospital jobs | `openv-gov` | Planned |
| Dispatch and 911 / 311 calls | `openv-gov` | Planned |
| Mechanic, customs, fitment, handling, liveries, tow | `openv-vehicles` | Planned |
| Businesses: ownership, employees, stock, registers | `openv-jobs` | Planned |
| Restaurants | `openv-jobs` | Planned |
| Civilian jobs: labour, delivery, taxi, fishing | `openv-jobs` | Planned |
| Reputation | `openv-jobs` | Planned |
| Activity queues (waitlists for jobs and heists) | `openv-jobs` | Planned |

## Phase 6: The living city

| System | Resource | Status |
| :--- | :--- | :--- |
| Phone: calls, messages, contacts, camera, photos, social and news apps, bank app | `openv-phone` | Planned |
| Laptop and tablet apps | `openv-phone` | Planned |
| Apartments, properties, housing interiors, furniture | `openv-housing` | Planned |
| Drugs and weed growing | `openv-crime` | Planned |
| Robberies and heists (with a heist builder), lasers | `openv-crime` | Planned |
| Petty crime and kill zones | `openv-crime` | Planned |
| Gangs and territories | `openv-crime` | Planned |
| Casino and minigames | `openv-world` | Planned |
| VIP and loot boxes | `openv-finance` | Maybe |
| Trains | `openv-world` | Planned |
| Billboards, DJ booths, scenes, notepads | `openv-world` | Planned |
| Website and account linking | separate service | Planned |
| Discord member lookup | separate service | Planned |

## Cut

Cut from Framework-V by the owner on 2026-12-09 and carried over: arcade, `gubber`, Christmas event, zone creator
(OpenV's Control Plane zone builder replaces it), the resource boilerplate, an old businesses backup. Escrowed paid
scripts from the previous server are ignored. Streamed asset packs (clothing, maps, props, vehicles) are out of scope
(owner, 2026-12-10).
