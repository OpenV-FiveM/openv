---
title: Chat and commands
description: Phase 4 inventory of chat, chat commands and OOC, from Sandbox's sandbox-chat and sandbox-commands.
---

# Chat and commands

**Sandbox read:** every Lua file of `sandbox-chat` and `sandbox-commands` and the chat UI's message templates
(starting from Framework-V's inventory `docs/sandbox/sandbox-chat.md`, re-checked 2026-12-11).
**OpenV home:** `openv-core` owns commands and messages; `openv-ui` draws the chat window (it is the only NUI host);
modules register commands and send messages through `@openv/sdk-server`.

Plan values: **Build** (this slice), **Built** (OpenV has it), **Later** (waits on the named system),
**Decide** (an improvement for the owner, see the end; once decided it says so), **Not needed**.

## Command registry

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Commands for everyone, staff or admins, with help text, parameters and an argument count (`-1` = any) | `Commands.register` in the server SDK: name, help, parameters, argument count and a permission node instead of the three tiers | Build (permission nodes: OpenV invariant) |
| Wrong argument count → "Invalid Number Of Arguments" | same text | Build |
| Only players with a loaded character can run commands | same; console commands stay console-only (`consoleCommand`, already built) | Build |
| Every use logged with character, account and arguments; admin use and refused admin attempts sent to Discord | `command:used` (exists) and a refused-command security event, both reaching Discord through the telemetry webhooks already built | Build |
| Suggestions per player: only commands they may run; refreshed on spawn, resource start and duty change | same, refreshed on character load, permission change and resource start; duty refresh with jobs | Build; duty refresh Later (duty, Phase 5) |
| Job commands only usable on duty for a job, workplace, grade or level | `Commands.register` gains a job condition | Later (duty, Phase 5) |
| Text not starting with `/` is swallowed (no global chat) | same | Build |
| No rate limit | 8 commands per 4 s, then refused | Build (improvement 1) |

## Messages

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| OOC message to everyone with First Last (SID) | same, with the character's name and state id | Build |
| Server, system and broadcast messages to all or one player | `Chat.server`, `Chat.system`, `Chat.broadcast` in the server SDK | Build |
| Clear own chat (`clear`), clear everyone's (`clearall`, staff) | same | Build |
| 911, anonymous 911, 311, anonymous 311 and their replies, to the caller and on-duty police, prison and EMS | message types reserved | Later (dispatch, Phase 5) |
| 411, DOC and single dispatch messages, test results | | Later (police, jail, medical) |
| Templates: Default, Server, OOC, ProximityOOC (drawn but never sent), 911, 311, 411, 411A, Dispatch, GovID, TestResults | Default, Server, System, Broadcast, OOC now; the rest with their systems | Build / Later |

## Built-in commands

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| `me <text>`: sent to every player; each client shows it over the sender's head if within 15 m with line of sight, and keeps it while within 25 m for about 6 s | same display rules | Build; delivery Build (improvement 2) |
| `ooc <text>` ("THIS IS NOT A SUPPORT CHAT"); empty text ignored | same | Build |
| `dice [sides=6] [times=1]`: sides > 1 and times > 0 else "Invalid Arguments"; capped at 100 sides and 5 rolls; "Dice Roll: n/sides" lines shown like `me` after a 1 s dice animation | same; the animation with animations | Build; animation Later (animations, this phase) |
| `clear`, staff `clearall` | same | Build |
| admin `server`, `system`, `broadcast <text>` | same | Build |
| `streamermode`: stops any music playing | | Later (sounds, this phase) |
| staff `screenshot <id>`: screenshot to a Discord webhook | | Later (screenshots, this phase: [Staff tools](/inventory/phase-4/staff/)) |
| admin `tpm` (to waypoint, finds the ground; "Teleported" / "Please place your waypoint.") and `tp x y z` ("Not All Numbers") | | Later (staff tools, this phase) |
| admin `saveall`, `forceunload <id>` | `sessions` and the staff panel's Players page already cover dropping and unloading | Built (as console and panel tools) |
| admin `printqueue`, `debug` | `queue` console command; `doctor` | Built / Not needed |
| admin `payphone` | | Later (phone, Phase 6) |
| admin `addstate`, `addstatetarget` | | Later ([Needs and medical](/inventory/phase-4/needs-and-medical/)) |
| staff `checkradio <stateId>`, `viewfreq <frequency>` | | Later (voice, this phase) |
| Kick and ban chat commands (commented out in Sandbox) | kick and ban stay in the staff panel | Not needed |

## Chat window (in `openv-ui`)

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Shown only after spawn; the game's own text chat disabled | same | Build |
| Enter runs the command | same; the server validates every command (zero client trust) | Build |
| Up to 6 suggestions with parameters | same | Build |
| History with Up/Down, scroll with PageUp/PageDown | same, plus Tab completes the suggestion | Build (Tab: improvement 3) |
| New messages preview for 6 s while closed; the window stays 2.5 s after closing | same | Build |
| Cleared on logout | same | Build |
| Opened with the chat key | a keybind in the keybinds registry (players can rebind it) | Build |

## Improvements (owner decided 2026-12-11)

All approved unless marked otherwise.

1. **Rate limit on commands.** Sandbox has none. Proposed: 8 commands every 4 seconds per player, after which commands
   are refused and logged. It stops command spam scripts without affecting normal play.
2. **Who receives `/me`.** Sandbox sends every `/me` to every player and lets their game decide whether to draw it, so
   a modified client can read every `/me` on the server. Proposed: the server sends it only to players within 25 m in
   the same routing bucket; the 15 m and line-of-sight rules stay on the client. Same look in game.
3. **Tab completion** in the chat box fills in the highlighted suggestion. Sandbox doesn't have it.
