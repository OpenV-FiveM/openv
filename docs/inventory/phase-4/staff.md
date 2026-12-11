---
title: Staff tools, anticheat and screenshots
description: Phase 4 inventory of the staff panel's admin tabs, the anticheat and staff screenshots, from Sandbox's sandbox-admin, sandbox-pwnzor and discord-screenshot.
---

# Staff tools, anticheat and screenshots

**Sandbox read:** `sandbox-admin` (every file, starting from Framework-V's inventory `docs/sandbox/sandbox-admin.md`),
`sandbox-pwnzor` (every Lua file, read 2026-12-11) and `[standalone]/discord-screenshot` (MIT, Jaime Filho).
**OpenV home:** `openv-admin` (server rules, actions, anticheat), with its screens as tabs inside the one staff panel
that opens on Home (`openv-control-plane`), and its in-game effects through `openv-ui`.

Exact messages, notification lengths and the limits below come from Sandbox and are carried over at build time.
Plan values as on [Chat](/inventory/phase-4/chat/).

## Already in OpenV's staff panel

| Sandbox | OpenV today | Plan |
| :--- | :--- | :--- |
| Dashboard: players online, uptime, queue, time and weather | Doctor (health of every system) and Players (online players and sessions) | Built; dashboard cards Build (below) |
| Audit logs (staff actions only) | Logs: every stream, plain names, search by correlation id, live | Built |
| Character search (old UI) | Players: search by name, state id or account, offline accounts | Built |
| Permission levels 50 / 75 / 90 / 100 | roles and personal permissions (Roles section) | Built (levels become permission nodes) |
| Staff economy tools | Money section: add, remove, set, undo with a reason; owner notified | Built (player-page shortcut: Later, finance) |
| Kick and ban (console) | `ban`, `unban`, `bans` console commands, ban rules | Built (panel buttons: Build) |

## Staff panel tabs to build (`openv-admin`)

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Dashboard cards (refresh 15 s) and player-count history (every 30 min, last 12) with the history chart drawn | Overview cards and the chart | Build |
| Players table: ID, character, state id, job and grade, health/armour, ping, distance; search, filters (in vehicle, staff), sorts; recent disconnects | added to the existing Players page | Build (job column: Later, duty Phase 5) |
| Player actions: goto, bring, freeze/unfreeze, spectate, set waypoint, eject from vehicle, direct message, kill, heal/revive | buttons on the player's page, each its own checked and audited request | Build (heal/revive: with medical, this phase) |
| Sanctions: warn (formal warning, notification and chat line), kick (confirm), ban 1, 2, 3, 7, 14, 30 days, permanent (staff up to 7 days; longer and permanent for senior staff) | warn, kick and ban on the player page; the ban rules already in `openv-core` | Build |
| Staff can't act on staff of a higher level | | Build (improvement 1) |
| Player tabs: inventory (give, remove, clear), economy (cash and bank), jobs (give, remove) | | Later (inventory and finance this phase; jobs Phase 5) |
| Moderation tab: bans (search, active/expired, unban with confirm) and warnings (search, delete); new ban by state id, server id or licence, 1 hour to permanent | Moderation tab | Build |
| Reports: `/report <reason>`; ids `R-<n>`; staff alerted; claim, reply (live conversation), close; reporter told at each step; the reporter's goto/bring/spectate | Reports tab and `/report` | Build; Build (improvement 2) on `/bug` |
| Live map: every player on a map of San Andreas, refresh 5 s; click for goto, bring, spectate, profile | Live map tab | Build |
| Self tools: god mode, invisibility, infinite stamina, super jump, fast run, fast swim, no ragdoll, player blips, player ID overlay (150 m), teleport to waypoint/coords/location/back, noclip (End) | Self tab and quick toggles; each toggle checked on the server per permission and audited | Build |
| 12 teleport locations (Legion Square, Pillbox, Mission Row, …) | a config record (`admin.locations`), not code | Build |
| Server and world: weather (and freeze), time (and freeze), blackout, area wipe (vehicles, peds, objects; 50/150/500 m or map-wide), broadcast banner (info, warning, alert, emergency, restart) | World tab; weather and time through `openv-world` | Build (weather/time with world sync, this phase) |
| Developer: resources list with start/stop/restart (core resources protected), entity laser and inspector, delete entity, copy coordinates (vec3, vec4, table, json, heading) | Developer tab; protected list `openv-core`, `openv-ui`, `openv-control-plane`, `openv-admin`, `oxmysql` | Build |
| Vehicles: spawner with a catalogue (~95 models), current vehicle repair/clean/refuel/flip/lock/delete/customs, owned vehicle list and actions | Vehicles tab | Later (vehicles, this phase) |
| Translucent panel (65 %) | | Build |
| Settings page: shortcuts card (Sandbox's was out of date) | shortcuts read from the real keybinds | Build |

## Commands and keybinds

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Home: panel; End: noclip; Backspace: leave spectate; unbound: player IDs, repair, repair engine | keybinds registry with Sandbox's ids (Home already opens the panel) | Build (repair binds: Later, vehicles) |
| `/admin`, `/staff`, `/noclip`, `/noclip:dev` and `/staffcam` (camera only), `/noclip:info` | same | Build |
| `/tpm`, `/tp x y z`, `/marker x y`, `/cpcoords [type]` | same | Build |
| `/report <reason>` | same | Build |
| `/setped <model>`, `/zsetped <id> <model>` (not saved) | same | Build |
| `/record`, `/recordstop` (Rockstar editor) | same | Build |
| `/weptest [headshots]` (off on production): damage test against targets at 15–400 m | same; test spot as a config record | Build |
| `/statebaglog` | the state-bag guard already logs refused writes | Build (improvement 3) |
| `/voiptargetlog` | | Later (voice, this phase) |
| `/nuke` (admin, "DO NOT USE"): countdown, explosion effects for everyone | | Not needed (owner dropped it, 2026-12-11) |
| `/cpproperty`, `/property` | | Later (housing, Phase 6) |

## Anticheat (from `sandbox-pwnzor`)

What Sandbox actually runs. Every detection lands in `security_telemetry` (and its Discord webhook, already built).

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Honeypot events: about 240 event names that cheat menus fire (`AdminMenu:giveBank`, …); triggering one bans permanently (admins excepted) | same list as data; same ban | Build |
| Cheat-menu commands: the client checks every minute for commands that menus register; found → permanent ban | same | Build |
| Cheat-menu client events: handlers on known menu events; fired → permanent ban | same | Build |
| Asking twice for the hidden lists above → permanent ban | same | Build |
| Explosions: 11 types (1, 2, 4, 5, 25, 32, 33, 35, 36, 37, 38) always cancelled; after 5, logged with a screenshot | same; types and count as a config record | Build |
| Weapon given to or taken from another player by a client: cancelled | same | Build |
| Blacklisted vehicles (~70 military and special models) refused when created | same; list as a config record | Build |
| Blacklisted peds removed, ped-free zones (Vangelico, Tequi-la-la, Digital Den, Noodle Exchange, Vanilla Unicorn), military plane scenarios off | `openv-world` NPC rules, zones as config records | Build (with world NPCs, this phase) |
| Weapon damage modifier above 1.0 logged (every 60 s) | same | Build |
| FOV above the game's limits while armed (snipers and taser excepted): logged with a screenshot (at most one per 30 s); kick off | same | Build |
| Not widescreen: screen blacked out, "change your resolution to 16:9" countdown, kick after 30 s | same | Build |
| AFK: no movement over 1 m for 24 000 s (6 h 40 min) → "Are You There?" box (type "Yes"), 5 minute countdown, then kick; staff exempt; staff `/toggleafk` turns it off for everyone | same; times as config | Build; Build (improvement 5) |
| Client says it started or stopped a resource: logged; stopping a core resource → permanent ban | same | Build |
| Configured but never run: god mode, noclip, invisibility, health, armour, spectator and weapon checks (with "Base" and "Hospital" overrides) | | Build (improvement 6) |

## Screenshots

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| `discord-screenshot` (MIT): a player's screen as webp, uploaded to the pwnzor Discord webhook with "Screenshot from First Last (SID) \| reason" | a screenshot resource and the existing Discord webhooks | Build (improvement 7) |
| Staff `/screenshot <id>` and automatic shots on explosion and FOV detections | same | Build (after 7) |

## Sandbox bugs not carried over

Report ids restarting at 1000 on every restart; replies reaching whoever later got the reporter's server id; the
Moderation tab's ban form that always failed; the dashboard uptime read from the staff member's game, not the server;
the new-report toast always saying "Player"; unfreeze with no level check; noclip and spectate typos.

## Improvements (owner decided 2026-12-11)

All approved unless marked otherwise.

1. **Rank between staff.** Sandbox stops staff from acting on staff of a higher level. OpenV roles have no order
   today. Proposed: roles get a rank number, and staff can only act on players whose highest rank is at or below
   their own.
2. **`/report` and `/bug`.** OpenV already has `/bug` (saved bug reports). Proposed: keep both. `/report` asks staff
   for help now (claim, reply, close), and `/bug` stays for bugs.
3. **`/statebaglog`.** OpenV's state-bag guard already logs every refused write. Proposed: add the command anyway for
   developers, off on production.
4. **`/nuke`.** Dropped by the owner: not built.
5. **AFK check.** Sandbox's answer is always "Yes". Proposed: a short random code shown in the box, so a macro can't
   answer it.
6. **The checks Sandbox never ran.** Proposed: build server-side god mode, noclip, invisibility and health/armour
   checks. Staff toggles from the Self tab and systems like the hospital register an override, so they are never
   flagged. Detections are logged and screenshotted first; kicking or banning is a setting.
7. **Screenshot resource.** Sandbox used `discord-screenshot` to send to a Discord webhook. Proposed: use an MIT
   screen-capture resource (chosen and checked before building) and send the shot both to Discord and to the
   player's page in the staff panel.
