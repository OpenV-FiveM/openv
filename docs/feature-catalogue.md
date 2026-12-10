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

| System | Resource | Status |
| :--- | :--- | :--- |
| Server and client SDKs, module template | `@openv/sdk-server`, `@openv/sdk-client` | Planned |
| Characters (create, select, delete, state ids) | `openv-core` | Planned |
| Treasury, tax policy, societies | `openv-gov` | Planned |
| Queue, priority, whitelist, bans | `openv-core` | Planned |
| Keybinds registry | `openv-core` | Planned |

## Phase 3: UI and Control Plane

| System | Resource | Status |
| :--- | :--- | :--- |
| Component kit, focus stack, notifications, progress, dialogs, menus | `openv-ui` | Planned |
| HUD primitives | `openv-ui` | Planned |
| Character select and spawn screens | `openv-ui` | Planned |
| Draft → Publish editor, 3D gizmos, zone and point builders, rollback | `openv-control-plane` | Planned |
| Live monitor and correlation search | `openv-control-plane` | Planned |
| Realtime sidecar (live UI pushes, web side, Discord bot) | separate service | Planned |

## Phase 4: Playable base

| System | Resource | Status |
| :--- | :--- | :--- |
| Character select scene, spawn selection, logout points | `openv-player` | Planned |
| Appearance: creator, clothing, barber, tattoos, surgery, outfits | `openv-player` | Planned |
| HUD: health, armour, needs, voice, vehicle, compass, crosshair | `openv-ui` + `openv-player` | Planned |
| Chat, chat commands, OOC / proximity, templates | `openv-core` | Planned |
| Staff panel: players, kick/ban, spectate, teleport, noclip, reports, logs, world tools | `openv-admin` | Planned |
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
| Dealerships | `openv-vehicles` | Planned |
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
| Jobs, ranks, duty, payroll | `openv-jobs` | Planned |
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
