---
title: HUD and player settings
description: Phase 4 inventory of the HUD (health, armour, needs, buffs, voice, vehicle, compass, minimap) and the pause menu with player settings, from Sandbox's sandbox-hud.
---

# HUD and player settings

**Sandbox read:** `sandbox-hud` and `sandbox-menu` (every Lua file and the UI by component, starting from
Framework-V's inventory `docs/sandbox/sandbox-hud.md`). The dialogs, notifications, progress, menus, action prompts and
info overlay from the same resource were built in Phase 3.
**OpenV home:** `openv-ui` draws the HUD; `openv-player` feeds it (health, needs, buffs, voice) and `openv-vehicles`
feeds the vehicle part. Settings are stored by the server.

Plan values as on [Chat](/inventory/phase-4/chat/).

## Status HUD

Built and tested 2026-12-12 (slice 1; voice indicator, other layouts and settings follow). The owner wants its look
redone when the server is polished.

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Health (shown as health − 100) and armour | same | Build |
| Status values registered by other systems (hunger, thirst, stress, …) with icon, colour, flashing when low | `Hud.registerStatus` in the client SDK | Build (values from needs and status) |
| Buffs: icon, colour, timed / value / permanent; `prog_mod`, `stress_ticks`, `heal_ticks`, `armor_ticks` registered on spawn | same | Build |
| Progress speed modifier showing `prog_mod` (waiting since Phase 3) | same | Build |
| Layouts: Default, Center, Condensed, Minimap; bars, circles or numbers | same, drawn in OpenV's own style | Build |
| Voice indicator: level and talking, radio and megaphone styles | same | Build (with voice) |
| Hidden while dead, cuffed, in an action, with inventory or phone open, hospitalised, escorted; pause menu hides it | `Hud.isDisabled()` shared check | Build |

## Location, compass and minimap

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Compass with direction (N, NE, …), zone and "street x cross street", every 200 ms | same | Build |
| Waypoint on the compass and its distance in miles under the minimap | same | Build |
| Minimap bottom left, square mask, radar only with a phone open or a GPS item | same | Build; GPS item rule with inventory |
| Streamed custom minimap tiles and map textures | Sandbox's own files in `openv-ui` (owner, 2026-12-12) | Built |
| Cinematic bars | same | Build |
| Hold middle mouse to zoom the camera (FOV 20), blocked while aiming | same, keybind `camera_zoom`, in `openv-player` | Built (slice 3) |
| `U`: state ids over players within 25 m for 6 s, then 10 s cooldown; vehicle class labels over nearby player cars | same, in `openv-player`; vehicle class labels with vehicles | Built (slice 3); vehicle labels Build (with vehicles) |
| Pause menu: Esc disabled, double tap within 1.5 s opens the game's pause menu | OpenV's own pause menu (below) | Build (improvement 1) |

## Vehicle HUD

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Speed (mph), RPM, gear, fuel, seatbelt (not bikes, boats, aircraft), cruise, ignition, check-engine light (any part below 25 or engine ≤ 400), turbo gauge, NOS | same | Build (with vehicles) |
| Aircraft: air speed (knots), altitude and height above ground (ft), pitch, roll, landing gear, engine | same | Build (with vehicles) |
| Speedometer raised while the police radar or taxi meter shows | | Later (police, taxi: Phase 5) |
| Layouts: Default, Minimal, Simple | same | Build |

## Player settings

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| `/hud`: Hide HUD, Cinematic Mode, Street or Area names, Anchor to minimap, Align items, Longer bars, Transparent bar backgrounds, Numbers instead of icons, Anchor buffs to minimap, Buffs anchor location, vehicle layout | same options, plus light or dark theme (built in Phase 3, waiting on this switch) | Build |
| Stored per character (`HUDConfig`), defaults filled on spawn | | Build (improvement 3) |
| `F11` toggles the HUD | same keybind | Build |
| `/uir` resets every screen (5 minute cooldown: "You're Trying To Do This Too Much, Stop.") | same, over `Ui.reset()`, cooldown per account on the server (`openv-player`) | Built (slice 3) |

## Pause menu (OpenV's own, from cortex-pause's ideas)

[cortex-pause](https://github.com/IEver3st/cortex-pause) is the **full reference** for OpenV's pause menu (owner,
2026-12-11): its pages, layout, flows, features, settings and look are followed closely, from its README (v1.4.0),
screenshots and readable config and locale files. Its EULA forbids redistributing any part of it, so OpenV writes its
own code, markup, text and assets to match; nothing is pasted in. Drawn by `openv-ui` in the moodboard style; every value shown comes from the server.

| Idea (cortex-pause) | OpenV | Plan |
| :--- | :--- | :--- |
| Esc opens the menu instead of the game's pause menu; the game's own pause menu and map still reachable | same; a keybind opens the map page directly | Build |
| Pages in an order the owner sets: Map, Character, Server, Store, Help, Settings, Leave | same; pages and order as a config record (`ui.pause`) | Build |
| Two layouts (side list or tabs), lockable by the owner | same | Build |
| Backdrop: blurred, sharp or dimmed world, or art per page | same, art from the owner's own URLs | Build |
| Brand: logo or a 3-letter monogram, name and colour | same, from config | Build |
| Muffled world sound and optional music while paused | same | Build (natives verified first) |
| Pause animation: off, tourist map, tablet, phone or clipboard in hand | same, each player picks | Build (with animations) |
| Character page: mugshot, ID card details, money (with "hide my money" for streamers), pose picker | same; job and licences when they exist | Build; job, licences Later (Phase 5) |
| Server page: players online, your id, uptime, links, news | same; news edited by staff in the Control Plane | Build |
| Server page: duty counts per department | same | Later (duty, Phase 5) |
| Store page: opens the server's store URL | same, URL from config | Build |
| Help page: guides and rules, edited live by staff | same, as config records edited in the Control Plane | Build |
| Settings page: search across every setting | same: HUD options, theme, map, keybinds | Build |
| Keybinds: a visual keyboard to rebind, with "share or take" when a key is already used | same, over the keybinds registry (built) | Build |
| Settings: the game's own graphics, audio and controls, with plain notes | a button into the game's settings | Build |
| Leave page | log out to character select, or disconnect | Build |
| Map page: search places, filter by category, hover for name, area and distance, click to set a route; scripts' routes shown | same, places from `openv-world` blips | Build (with world blips) |
| Places added by other resources (`addPlace`/`removePlace`), removed when the resource stops | `Map.addPlace` in the client SDK, tracked for teardown | Build |
| Staff blip manager: add blips, or rename, recolour, regroup or hide any blip; job-only blips; live for everyone | the Control Plane's blip builder (config records, Draft → Publish) | Build (with world blips); job-only Later (Phase 5) |
| Map styles (light, dark, silver, atlas, colour), waypoint colour | same on our map page | Build |
| A 3D map of Los Santos and a 3D minimap | | Later (a large piece of its own; after the 2D map) |
| Controller support: d-pad, A/B, bumpers switch pages | same | Build |
| `changed` event and an "open" state for other scripts | `Ui` events and a player state key | Build |

## Belongs to other pages

Ammo counter and flashbang (weapons); death screen and injury inspect (medical); interaction wheel, targeting eye
and NPC dialog (interaction); blindfold (cuffs, Phase 5); meth table and gem table (Phases 5–6); casino HUDs and
other screens no Sandbox code sends (left out, as Framework-V did).

## Improvements (owner decided 2026-12-11)

All approved.

1. **The pause menu.** OpenV builds its own, taking cortex-pause's ideas (owner: "take all the ideas and maybe then
   execute our own rendition of it"); see [Pause menu](#pause-menu-openvs-own-from-cortex-pauses-ideas).
2. **Minimap tiles.** Sandbox streamed custom map tiles and minimap textures whose licence is unknown. Proposed: make
   OpenV's own square minimap mask and keep the game's map tiles. Custom tiles can come later as an optional asset
   pack.
3. **Who owns the settings.** Sandbox saves HUD settings per character, so every new character starts from the
   defaults. Proposed: save them per player (account), so they follow the person across characters.
