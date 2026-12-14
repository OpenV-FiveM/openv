---
title: Decisions Log
description: Every owner decision, preference and idea for OpenV, dated, newest first.
---

# Decisions Log

Every decision, preference or idea from the owner is recorded here **in the same turn**, dated, newest first.
Entries marked **Proposed** are agent proposals awaiting the owner's sign-off.

## Open questions

None.

## 2026-12-14

- **Full Sandbox audit is the next task (owner):** "Put the full audit as the next task. We are primarily rebuilding
  sandbox into a MUCH better improved version of itself." Found: `sandbox-base`'s client init thread (`core/cl_core.lua`)
  was only summarised in one line of the World inventory, and five `sandbox-base` items (rich presence,
  `weaponanimations.meta`, restart handling, client helpers, the name generator) were on no list. Before anything else is
  built, every Phase 4 inventory page is checked against every Sandbox file it covers (and Framework-V's
  `docs/sandbox/` maps): each behaviour, value, command and flag gets a row (built, planned, waiting on a named system, or
  missing), and anything missing is added. Player settings and the full status HUD come after the audit.
- **Bigger slices (owner):** "we seem to be doing really small slices at a time, Lets do more each time". From now on a
  slice takes in several related catalogue rows at once (a whole screen or system with its settings), not one feature.
- **HUD slice 3 tested (owner):** "Seems to work": state ids on U, the zoom and `/uir`.

## 2026-12-12

- **HUD slice 3, HUD tools (agent):** Sandbox's state ids on U (25 m, 6 s, then 10 s rest), the middle mouse zoom (FOV
  20, dropped when aiming) and `/uir` (once every 5 minutes, checked by the server), built in `openv-player` (it has a
  server side for the config record and the cooldown; `openv-ui` has none). The values are the `player.hudTools`
  config record. The `/uir` cooldown is kept per account rather than per server id, so reconnecting doesn't skip it.
  Sandbox's zoom bind `_zoom` is `camera_zoom` (bind ids start with a letter). Vehicle class labels, staff extras and
  the chat message wait on their systems (`docs/sandbox-parity.md`).
- **HUD slice 2 tested; look later (owner):** "seems good for now we can work better on the look later". The location,
  compass, minimap and resized status block work in game; their look is redone with the rest of the HUD at polish.
- **Minimap and HUD follow AutLaaw/sandbox-fivem (owner):** the minimap was skewed, then too wide after the owner swapped
  the files; the HUD was too big at 1440p. The owner pointed at github.com/AutLaaw/sandbox-fivem's `sandbox-hud` as the
  way that works. `openv-ui/stream/` now holds that repo's minimap files (81, hashes checked; its `core.ypt`,
  `hud_reticle.gfx` and `veh_xs_vehicle_mods.ypt` are not minimap files and were left out), with
  `int3232302352.gfx` as a `SCALEFORM_DLC_FILE` data file (new build option `dataFiles`). The minimap uses that
  repo's component positions with no mask swap, and the HUD is placed from its `GetMinimapAnchor` box. The status
  block now follows Sandbox's Default layout and sizes (armour and health bars, then statuses and buffs as icons with
  upright bars) in OpenV's look; the location panel and compass are smaller to match.
- **Sandbox's minimap files in OpenV (owner):** "bring over them streamed textures". Asked whether unlicensed files
  may go in the public repos, the owner chose to commit them anyway, inside `openv-ui` (not a new `openv-hud`). The
  minimap tiles, `squaremap` mask and minimap scaleforms (82 files) are in `openv-ui/stream/` with
  `licenses/NOTICE-minimap.txt` saying where they came from and that OpenV's MIT licence doesn't cover them; the
  unused `circlemap`, `circlemap2` and `nsrpmap` were left out. This replaces improvement 2 (own mask, game tiles) and
  is an owner exception to AGENTS.md §6. New build option `stream: true`.
- **HUD slice 2, location and minimap (agent):** following `sandbox-hud`: location panel over the rings (street x
  cross street, zone, clock, direction, waypoint miles), compass tape at the top centre in a vehicle (Sandbox shows it
  only in a vehicle; the moodboard's look), the minimap placed on spawn, the radar in a vehicle only until the
  GPS item and phone exist.
- **Status HUD tested; restyle later (owner):** "that all works perfect", but "it looks abit meh at the moment". The
  status HUD's look is to be redone when the server is polished; the behaviour stays as built.
- **HUD slice 1, status HUD (agent):** built in `openv-ui` with the client SDK's `Hud`, following `sandbox-hud`: health
  (minus 100) and armour every 200 ms, statuses other resources add (order, flash at 10 %, hide at zero or high,
  visible while dead, inverted), Sandbox's three buff types and its four built-in buffs, the `ui_toggle` bind (F11), hidden
  under the pause menu. Drawn as the moodboard HUD mockup shows it: a ring per value beside the minimap, its number below.
  One layout for now; the others and the settings come with player settings. `Hud.isDisabled()` counts death, a
  progress action and **busy reasons** that other resources hold (`Hud.busy`), released when they stop, rather than
  Sandbox's mix of player state flags; the systems that set them are listed in `docs/sandbox-parity.md`.
  `Progress:Modifier` (no caller anywhere in Sandbox) is built as `Ui.progressModifier` for client-started actions only:
  a server-started action keeps its own time, since the server checks it on its own clock.
- **Bus stop screen working (owner):** the fade to and from the bus stop is a little longer so the screen has drawn
  before it shows: `departureFadeMs`, default 1 s each way (was 0.5 s), plus the same again on black. Back from the bus stop fades out over the same time before the screen goes, and
  fades the cards in at that speed.
- **Spawn list follows Sandbox (owner asked):** default spawn points and last location now; job spawn points (Phase 5)
  and owned properties and apartments (Phase 6) are added through the `characters:spawnPoints` hook when those systems
  are built (logged in `docs/sandbox-parity.md`).
- **Bus stop screen fixes (owner):** the old Spawn At panel no longer flashes before the screen; it only appears if
  no screen shows within 6 seconds. The cursor follows Sandbox exactly: the bus stop object nearest the camera, a
  collision ray from the camera, that object hidden locally every frame, Sandbox's offsets to page pixels.
- **Character select, after the first in-game test (owner):** hold the opening view (the sign) for a while before
  moving to the scene, with a skip (`introMs`, default 6 s; any key skips). No card is picked at first, so moving to
  one shows the camera turning to that character. Build Sandbox's bus stop spawn screen (DUI) now, restyled in
  OpenV's look. Scene places must be easy to move and add in the creator menu: they are now their own records
  (`player.selectSpots`) placed with the Control Plane's **Edit in world**. Pages drawn onto world objects are
  hosted by `openv-ui` only (`CreateDui` / `SendDuiMessage` added to the `nui-host` check and invariant 3).
- **Character select scene fixes (owner):** no camera swoop from the opening view (set up behind black, as Sandbox);
  peds held exactly on their spots (frozen, no collision, as Sandbox).
- **Character select layout (owner):** "Scene + slim cards, 2 steps". Character cards sit along the bottom over
  `openv-player`'s 3D select scene (Sandbox's lodge, rooftop and casino, as `player.selectScenes` config records);
  highlighting a card turns the camera to that character. Continue sends the character to wait at the bus stop and
  shows the Spawn At panel with Play and Back (`characters:deselect`). Sandbox's in-world ticket machine is logged in
  `docs/sandbox-parity.md`.
- **No streamed asset packs (owner):** "we dont need assets". Removed from the Phase 4 deliverables in
  `docs/05-roadmap.md`, matching the earlier catalogue answer.
- **Phase 4 inventory, loading screen (owner):** all approved. No music ships (owners add tracks, players start muted);
  rotating tips and an editable changelog (dated entries published in the Control Plane, shared with the character
  splash); cash and bank on the character cards, only to that player, with a toggle to hide them. Every Phase 4 area
  is now inventoried (roadmap deliverable 1).
- **Phase 4 inventory, voice (owner):** all approved. Sandbox's ranges (1.5, 3, 12 m) are the defaults; in-world
  speakers are built in Phase 4 (allowed link hosts as config, 3 per character); WHIP-style NPC voice lines and lore
  phone calls are logged for later, with scripted world events.
- **Phase 4 inventory, world (owner):** OpenV writes its own interior loader but keeps every setting Bob74's loader
  has. Sandbox's 77 sound files (no licence) are used on the owner's server only: `openv-world` plays sounds from a
  git-ignored folder the owner fills; the public repos ship game sounds and free-licensed ones. Phase 4 seeds only the
  doors its own systems need; later systems add theirs.
- **Weather (owner):** "the weather system in frameworkv is perfect to port". `fv-world`'s time, weather, weather
  regions, storms, island and world rules are ported to `openv-world`.
- **Phase 4 inventory, weapons, animations and interaction (owner):** all approved. Sandbox's ~4,000 emotes are in the
  dpemotes/rpemotes format (GPL-3.0), so the owner chose "game facts only": only GTA's animation names (dictionary
  and clip) are taken; OpenV writes its own records and never copies the file. One interaction system with both styles
  (look-at targeting and proximity prompts), chosen per player. At most 5 live scenes per player, as config.
- **Everything editable goes in the creator menu (owner):** "anything that could be edited should go in the creator
  menu". Every tunable a system has (rates, thresholds, prices, timers, zones, item effects, toggles) is a config record
  edited and published from the Control Plane, never a constant in code; code ships seed defaults only.
- **Phase 4 inventory, needs and medical (owner):** all approved. Hospital check-in keeps Sandbox's two prices
  ($150 with no EMS on duty, $850 with EMS on) and, when EMS is on duty, calls them first and only treats
  automatically if nobody answers in time. Dropping chosen items on respawn is an option, off by default. Needs don't
  fall while offline; new characters start full.

## 2026-12-11

- **Dealerships to Phase 5; electric vehicles (owner):** dealerships (staffed, NoPixel 4.0-style ordering) move to
  Phase 5 with the jobs; the catalogue row moved and the Phase 4 exit test now says the player is given a car.
  Electric vehicles get a battery charged at builder-placed chargers with their own price (WHIP has no EV charging:
  checked all 23 WHIPFX repositories and a code search).
- **Dealerships (owner):** "I dont think there should be self service". When dealerships are built they are improved a
  lot "based on nopixel4.0 way of doing it with ordering a vehicle etc etc at mosleys"; the details are worked out
  with the owner at build time. Replaces the self-service proposal approved earlier the same day.
- **Phase 4 inventory, vehicles (owner):** "We should near on fully port the sandbox-vehicles to openV and of course
  fix, improve and advance it as we are building it." Every `sandbox-vehicles` behaviour is rebuilt in
  `openv-vehicles` (TypeScript, not its Lua). Approved: OpenV's own minigames (lockpick, hack, skill bar) checked on
  the server; self-service dealership sales until dealership jobs exist in Phase 5. Fuel: Sandbox's fuelling,
  improved with whip_fuel's ideas (LGPL, ideas only): pump screens (DUI), nozzles, hose and tear-off, partial fills
  with refunds, spills, jerry cans, push an empty car, live settings. Electric charging still open.
- **Phase 4 inventory, finance and shops (owner):** approved: keep all transaction history (the bank screen shows 30
  days with "show older"); bills stored, dismissed after 7 days; crypto balances as ledger accounts in their own unit;
  NPC shop prices leave the economy (system sink) with sales tax to the treasury, business-owned shops pay the
  business; new ledger categories `mint.starter` and `sink.purchase`, usable only by `openv-finance`.
- **Inventory reference (owner):** Framework-V's `fv-inventory` is the reference when building `openv-inventory`
  (server code re-implemented with OpenV's fixes; its `fv-ui` screen is a port of ox_inventory's GPL UI, read for
  behaviour only).
- **Cash as an item (owner):** "we should 100% make money an item"; chose an item **backed by the ledger** over a plain
  item. Invariant 2 now reads: cash is a ledger account, shown in the inventory as a `money` item; every move of it
  (give, drop, stash, steal) is a ledger transfer, and each drop, stash or trunk holding cash has its own ledger
  account. Updated in `AGENTS.md`, `docs/00` §3.2, `reference/ledger.md`.
- **Phase 4 inventory, inventory and crafting (owner):** approved: Sandbox's inventory screen as the full reference,
  written fresh (its UI is GPL); Phase 4 seeds the items its systems use, owners edit them in the Control Plane; donor
  vanity items wait for the store work. **Item pictures left for now** (Sandbox's images have unclear licences and
  can't go in the public repos); a plain icon per category until decided.
- **Pause menu reference (owner):** "we should 100% use that as a full reference when we come to making OpenV's".
  cortex-pause is the full reference for OpenV's pause menu: pages, layout, flows, features, settings and look followed
  closely (README, screenshots, its readable config and locales). Its files are never pasted in (EULA: no
  redistribution); OpenV writes its own to match.
- **Phase 4 inventory, characters/appearance and HUD (owner):** "Rest seems good". Approved: appearance follows
  `sandbox-ped` (not the paid `sn_appearance`); clothing menus without photos first, an in-game photo tool later;
  mugshots stored as image files; country of origin (optional) and the MOTD/changelog splash as a config record;
  OpenV's own square minimap mask on the game's tiles; HUD settings saved per player (account), not per character.
- **Pause menu (owner):** "Look at his resource, take all the ideas and maybe then execute our own rendition of it."
  OpenV builds its own pause menu in `openv-ui` from cortex-pause's documented features (README v1.4.0; ideas only,
  its EULA forbids redistribution): pages Map, Character, Server, Store, Help, Settings, Leave; staff-edited news,
  rules and guides; a visual keybind editor; a map page with places, categories and routes; a staff blip manager in
  the Control Plane. The 3D map and 3D minimap come later. Supersedes using cortex-pause itself.
- **Phase 4 inventory, chat and staff (owner):** "all seems good, but remove the nuke command". Approved: command rate
  limit (8 per 4 s), `/me` sent only to players within 25 m, Tab completion in chat; role ranks (staff act only on
  ranks at or below their own), `/report` beside `/bug`, `/statebaglog` for developers (off on production), a random
  AFK code, server-side god mode / noclip / invisibility / health checks with overrides (log first, kick or ban as a
  setting), an MIT screen-capture resource sending shots to Discord and the staff panel. Dropped: `/nuke`.
- **Phase 4 inventory (agent):** written in `docs/inventory/phase-4/`, one page per area with an index of every catalogue
  row, its own sidebar group on the docs site. Framework-V's Sandbox inventories (`E:\Framework-V\docs\sandbox\`) are the
  starting point where they exist, re-checked against Sandbox; each page ends with numbered improvements for the owner.
- **Improving on Sandbox (owner):** "we will be improving on the way and making some changes". Sandbox stays the
  baseline for how each system behaves; where OpenV can do better, the Phase 4 inventory (and later work) lists
  Sandbox's behaviour beside the proposed change, and the owner decides. Changes are never made silently.
- **Phase 3 signed off; Phase 4 active (owner):** the owner ran the exit tests in game ("all seems good"). Every exit
  criterion is ticked in `docs/05-roadmap.md`; catalogue rows built and tested are Done, and the rest say what
  remains. Phase 4 starts with its inventory (roadmap deliverable 1) before any building.
- **UI sounds (agent):** the last Phase 3 parity item, built at sign-off: Sandbox's frontend sounds
  (`HUD_FRONTEND_DEFAULT_SOUNDSET`): `SELECT` when a confirm, input or list dialog is answered, `BACK` when one is
  closed without an answer, and in settings menus `SELECT` for buttons and submenus, `CANCEL` for going back. Played
  by openv-ui's client; `PlaySoundFrontend` verified from Framework-V's `fv-ui`.
- **Phase 3 finish line (owner):** run the Phase 3 exit-criteria tests now so Phase 4 can unlock. Moved to later, not
  dropped: the web Control Plane and the Discord bot (realtime slices 3 and 4, design unchanged), and the entity
  placement and route builders, built with the first Phase 4 system that needs them (garages, jobs). Their catalogue
  rows stay.
- **Realtime slice 2 (agent):** topics `sessions` and `doctor`. `sessions` carries only what changed (joined, left,
  character); Players re-fetches its rows through `controlPlane:sessions`, so row data stays on the permission-checked
  RPC. `doctor` pushes the whole report when a status changes; `openv-core` reruns the doctor every 30 seconds only
  while someone watches. The three screens share one hook (`ui/panel/live.ts`) with the same polling fallback.
- **Realtime slice 1 (agent):** `framework/apps/realtime` (Node, `ws` MIT) listens on one port (`30125`,
  `127.0.0.1` by default); the first message decides whether a connection is `openv-core`'s link (`hello` with the
  secret, same machine only unless `OPENV_REALTIME_REMOTE_LINK=1`) or a screen (`auth` with a ticket). Live events
  are pushed as recorded, before their database id exists; Logs gives them screen-only negative ids and keeps
  paging by stored ids. Watch live falls back to 3-second polling (after a reload) whenever the sidecar is off or
  drops. Convars `openv_realtime_url`, `openv_realtime_secret`, `openv_realtime_public_url`; RPC
  `realtime:ticket`; event `realtime:ticketRefused`; doctor `realtime.link`. Run with `pnpm realtime`. Owner approved
  without an in-game test ("I'm sure it's fine"), so the NUI-to-sidecar WebSocket stays under "Not yet verified"
  in the API ledger until a test confirms it.
- **Realtime sidecar design signed off (owner):** `docs/06-realtime-sidecar.md`. Owner chose: the game server connects
  out (1), web staff sign in with a one-time code from the game (2), the Discord bot after the live pushes and web
  side (3). Building starts with §10 slice 1. Proposes: the game server opens one outbound authenticated WebSocket to the sidecar; players connect with
  single-use 30-second tickets minted from `source`; topics declared in contracts with a node each (telemetry,
  sessions, doctor first); the sidecar never touches the database or decides anything, and everything works with it
  off.
- **Owner guides signed off (owner):** the roadmap's "Owner guides for the Control Plane published" criterion is met.
- **Owner guides (agent):** the Phase 3 exit criterion "Owner guides for the Control Plane published" is met by
  `docs/guides/owners/` (a new "Server owners" group on the docs site): the staff panel and first access, staff
  roles, changing settings (incl. publish together and going back), zones and spawn points, fixing money, and
  players, logs and health. Plain words, task by task, linking to the reference pages for detail.
- **Keyed client deltas (agent):** counted as built. Only `spatial.zones` is mirrored on clients, and its `apply`
  already sends `spatial:zoneChanged` per changed key (publish, rollback and change sets alike). A generic client
  config mirror waits until a module needs config on the client, rather than being built speculatively.
- **Change sets (agent):** docs/03 §B.3 step 6 is built as Config › **Publish together**: pick 2–20 open drafts (any
  areas the player may publish), one reason, one transaction, one correlation id; all go live or none. Each draft's
  area validates it with the rest of the set applied, so linked changes (a zone and its spawn points) are checked
  together. No new table: a set is the records sharing a correlation id, and `config:published` lists the set.
  Rolling back stays per entry for now.
- **Money section (agent):** the ledger explorer from `docs/03` §B.5 is the Control Plane's **Money** section:
  accounts, statements, add / remove / set money and undo a payment, following `sandbox-admin`'s economy tools
  (permission, reason, owner notified, logged). Nodes `economy.ledger.accounts.read` (low),
  `economy.ledger.money.adjust` and `economy.ledger.transactions.reverse` (critical). Adding money is
  `mint.admin`, removing `sink.admin`, setting posts the difference; undo is a ledger reversal. Section buttons
  are shown from a new `actions` list in `controlPlane:sections`. The player-page shortcut waits on finance
  (`docs/sandbox-parity.md`).
- **Logs section (agent):** the live monitor and correlation search from `docs/03` §B.5 are one Control Plane
  section, **Logs**, behind `system.telemetry.events.read` (low; the node `docs/03` proposed for the search, used for
  the monitor too rather than a second node). Filters by type, event, player and log reference; **Watch live** polls
  for newer events every 3 seconds until the realtime sidecar exists. Activity and Logs share one event list.
- **Settings in plain words (owner):** "the tax rules page has the same issue the perms had, nothing is plain
  english … check everything so far in the UI for the control panel". Every config field carries plain words in its
  schema with `fieldInfo` (title, help, choice names, units, pickers); the Control Plane types money in dollars and
  rates in percent, picks treasuries and roles from lists, and shows changes, history, errors and doctor checks in
  words. Tax rules show a one-line summary. Tax rule validation messages were reworded for staff. New:
  `controlPlane:treasuries` and `Ledger.treasuries` (kernel export `ledgerTreasuries`).
- **Player activity (agent):** a player's page has an Activity tab: their telemetry, newest first, behind the new
  `system.players.activity.read` (low). It matches the account and its characters as actor, as subject outside the
  ledger stream (ledger accounts also use `account:<id>`), and everything in the account's sessions. Every event and
  stream has a plain name (`TELEMETRY_EVENT_LABELS`, `TELEMETRY_STREAM_LABELS`). Migration `0011` indexes
  telemetry by actor and subject. Also fixed: the Roles lookup patterns had lost their `\d`, so lookups by server
  id or `account:<id>` were refused; a test now covers them.
- **One staff panel (owner):** "it should all be one panel", as in the owner's RevolutionRP server. Home opens a
  single staff panel: the Control Plane's sections and, from Phase 4, the admin tools (`openv-admin`: goto, bring,
  freeze, spectate, kick/ban, noclip, reports, logs, world tools) as further tabs and as actions on each player's
  page. `openv-admin` stays its own resource and adds to the panel; it is not a second menu. Phase 3 shapes the
  player page for this now: tabs (Overview with characters, Activity, Permissions), with admin actions added by
  `openv-admin` in Phase 4 (no placeholder code before then).
- **People are managed from Players (owner):** "why do we need to search an ID?" Clicking a player on the Players
  tab opens their page with their session, roles, personal permissions and "Can they…?"; offline accounts open by
  account number there. The Roles tab only shows the roles themselves (and **Edit roles**). Player actions that exist
  only as console commands today (ban, unban, send back to character select, list characters) are not on screen
  yet: they belong to the Phase 4 staff panel unless the owner moves them into Phase 3.
- **Staff screens are for non-developers (owner):** "not everyone using this framework will be an advanced
  developer." No staff screen asks anyone to type a node, key or code that could be picked from a list: choices are
  lists, toggles and pickers, labels are plain English, and technical names appear only in small print. Applied first
  to permissions: every permission now has a plain `label` and description, areas have plain names
  (`PERMISSION_AREAS`), and a searchable permission picker replaces every typed node (personal permissions, the
  "Can they…?" check, the role form). Roles get their own form in Config. Next: tax rules get the same treatment
  (clearer wording, real choices, a visible summary of what each rule does), then the other config areas.
- **Role editor (agent):** roles are now `rbac.roles` config records (one per role: label, parent, enabled,
  patterns), edited in the Control Plane's Config section (reached from **Edit roles** in Roles) with draft, publish,
  history and rollback, behind the new `system.rbac.roles.publish` (critical). Namespace checks now receive the
  publisher, so a publish is refused if it gives members anything the publisher doesn't hold. Roles are switched off
  (`enabled: false`) rather than deleted. Migration `0010` drops the membership foreign key to `ov_rbac_roles`;
  roles edited in the old tables are imported once at boot. A searchable node list for picking patterns comes next.
- **Roles section (agent):** the `role` and `perm` console commands as a Control Plane screen, behind the new
  `system.rbac.roles.read` (low). Changes go through the same kernel functions as the console, acting as the player,
  so the existing RBAC nodes and the no-escalation rule apply unchanged. New SDK calls `Permissions.edit.*` (kernel
  exports `rbac*`) are limited to `openv-control-plane`, like `Config.edit`. Editing a role's own patterns waits for
  roles to become versioned config records.
- **Players section (agent):** the `sessions` console command as a read-only Control Plane screen, behind the new
  `system.players.sessions.read` (low). A new SDK call, `Sessions.list()` (kernel export `sessionsList`), gives
  modules the same list without the licence identifier. Staff actions on players (kick, ban, spectate, teleport)
  stay in the Phase 4 staff panel.
- **Point builder (agent):** the same docked sheet edits records that are a point with a heading; spawn points are the
  first. Behaviour from Framework-V `docs/DM_MENU.md` §4 ("point and heading stamper": stand or aim, live arrow);
  keys reuse the zone builder's (E, arrows, Scroll turns with the box's steps, Alt + Scroll height).
- **Zone builder fly camera (agent):** Sandbox's freecam keys and feel (via Framework-V `fv-admin/.../noclip.ts`):
  mouse look, WASD, Q up, Z down, Shift fast, Alt slow. Only a script camera moves (Framework-V's "dev" freecam):
  the character is not moved, hidden or made invincible, so nothing changes on the server and no staff power is
  borrowed from Phase 4. Because Z now flies down, height mode moved from Z to its own rebindable key, H
  (`builder_height`); G (`builder_fly`) starts and stops flying.
- **Light mode (owner, from a friend's suggestion):** `openv-ui` gets a light theme beside the dark default. Every
  colour is now a token (the last hard-coded ones in the character screen, menus and Control Plane moved into
  `tokens.css`); `data-theme="light"` on `#root` swaps the palette. Built and previewable now; the in-game switch
  waits for player settings.
- **Player settings in a pause menu, later (owner):** the owner wants
  [cortex-pause](https://github.com/IEver3st/cortex-pause) as the pause menu, with HUD options such as the theme
  living in it. Logged in the catalogue (Phase 4). To settle before it is built: it is under its own EULA, not an open
  licence (no redistribution, no reverse engineering), so it can't ship inside OpenV's repos or recipe and stays an
  optional install by each server owner; it needs `cortex-lib` and targets Qbox / QBCore / standalone; its documented
  exports (`open`, `openSettings`, `close`, `isOpen`, places) and events (`cortex-pause:lookChanged`) don't include
  adding a settings tab, so how OpenV's options appear in it is unknown; and it runs its own NUI focus beside
  `openv-ui`'s focus stack, which has to be checked against invariant 3.
- **Zone builder, first part (agent, following docs/03 §B.4):** the Control Plane view itself docks to a sheet and
  suspends its focus (new `viewSuspend` / `UiView.suspend`) instead of opening a second view, so the unsaved draft and
  place in the menu carry over. Keys and steps are Sandbox's zone creation (`sandbox-polyzone/creation`, via
  Framework-V `fv-core/src/client/zones/managers/creation.ts`); aiming with E to place points or move the shape, and
  the draft (green) / live (white) outlines, are OpenV's. Fly camera, point builder, placements and routes follow, the
  fly camera after its natives are verified.
- **Config areas of named entries always list them:** an area skips its list only when its one entry has a built-in
  default (Character rules); Zones with one zone still lists it, so a second can be added.
- **Discord Notifications role (owner, 2026-12-11):** the onboarding ping role is now **Notifications** ("Ping me for
  announcements"); the old Updates role was renamed in place, so members keep it. Announcements ping it.
- **Loading screen stays in Phase 4:** the owner kept the order. The 3D zone builder finishes Phase 3 first; the
  interactive loading screen brief (real load stages, character pre-selection, music) is built when Phase 4 opens,
  scoped to the systems that exist then, with its loading APIs verified into the ledger first.

- **UI feedback (owner):** the `pnpm ui:dev` preview menu matches the staff sidebar (docked left, display font,
  icons, grouped), and the game screen sits beside it. Config is a plain-English menu, **Config › Tax rules › Sales**,
  then the settings, with the areas also listed under Config in the staff sidebar; areas carry a group, a plain name and a description declared in contracts
  (`KERNEL_CONFIG_INFO`, module `info`), and one-entry areas open their settings directly. Changed fields show
  their live value, and disabled kit buttons look disabled.

- **Control Plane Config editor:** the Config section lists only the namespaces whose node the player holds (no
  separate section node, per docs/03 §B.5), and every call runs with the player's own permissions through kernel
  exports only `openv-control-plane` may call. Forms are generated from each namespace's JSON Schema (`zod/mini`'s
  `toJSONSchema`); shapes the form can't draw fall back to JSON. The panel saves the whole value as the draft
  (replace, so removed optional fields stay removed); the `config` console command keeps merging patches. One key at
  a time for now; change sets and client deltas follow.

- **Control Plane, first slice:** `openv-control-plane` (in `[core]`, SDK-only like a module) opens with Sandbox's
  `admin_menu` bind (Home). Its look follows the owner's admin mockup (left nav, table, detail panel). Sections show
  only to holders of their node and every section call is re-checked on the server; the first section is Doctor
  (`system.diagnostics.doctor.read`, low). Module views are built: a resource sets `views: true`, its `ui/views.tsx`
  is compiled into `openv-ui`'s page, and it opens them with `Ui.open`. The mockup's player actions (spectate,
  bring, ban…) belong to the Phase 4 staff panel.

- **Focus taken back (owner report: no cursor on the character screen):** focus set while the loading screen was
  still up was dropped when it shut down. While a view wants the cursor, `openv-ui` now checks `IsNuiFocused` every
  250 ms and re-applies focus if something outside dropped it.

- **Character screen:** built in `openv-ui` from the character mockup (cards, new-character slot, spawn list with
  Play and Delete, idle countdown, key hints) over the existing character RPCs. It follows Sandbox's flow: choose,
  create (names, date of birth, gender), delete with a confirm, pick a spawn, play. Sandbox's 3D ped scene waits on
  appearance (Phase 4); its country of origin and MOTD splash wait on the owner (`docs/sandbox-parity.md`).

- **Settings menu (Sandbox `sandbox-menu`):** `Ui.menu` builds the same item types (button, advanced, checkbox, slider,
  ticker, colour picker, colour list, input, number, select, text, submenu, back) with callbacks, live `update` and
  `remove`, and Sandbox's look-around (Shift hands control back; the new `ui_menu_look` bind, Left Shift, takes it
  again). Differences: values are checked against the item before a callback runs; only the opening resource can
  change or close its menu; text items are plain text (Sandbox allowed sanitised HTML); the colour picker is in-page
  sliders (no native popup). Menu sounds wait with the other UI sounds.

- **Action prompt and info overlay (Sandbox):** one prompt at a time with `{keybind}id{/keybind}` key caps (the player's
  key, `Unknown` without one) and `{key}X{/key}`; hidden on logout. Unlike Sandbox (whose hide ignores the id),
  `actionHide(id)` only hides that prompt, so one resource can't hide another's. The info overlay is Sandbox's title
  and description panel.

- **Input dialog and list menu (Sandbox):** `Ui.input` (text, number, multiline, in-page select; disabled, required,
  bounds, max length) and `Ui.listMenu` (menus by id from `main`, submenus with back, disabled items). Sandbox calls an
  event with the answer; OpenV resolves a promise with it instead. Answers are checked against the fields in
  `openv-ui` before the caller sees them. List items may carry an icon (the moodboard's look-at menu).

- **Notifications always have a heading (owner):** message-only notifications looked different from titled ones; a
  notification without a title now shows its type's heading (Success, Warning, Error, Info, Notice) so all match.
- **Progress (Sandbox):** `Ui.progress` follows `sandbox-hud` progress (cancel on cancel-key release, death, logout;
  disarm; control groups; animation or scenario; two props; vehicle-only; start/tick callbacks; fail/finish/current).
  Server-started progress (`ui:progress`) counts as done only after the full duration on the server's clock; early
  reports are `ui:progressRejected`. `Progress:Modifier` waits on buffs (sandbox-parity).

- **UI stack (owner: "whatever you think is best"):** `openv-ui` is React 19 built with Vite, as Framework-V's
  `fv-ui`; no state library until a screen needs one. Fonts Barlow Condensed and Inter (OFL, `@fontsource`), icons
  Lucide (ISC), bundled with their licences.
- **Moodboard is the visual target (owner):** the moodboard (`design/moodboard*`) is used for what the UI should
  look like. Its language is written down as OpenV's own tokens (docs/03 §A.7): flat near-black square panels,
  hairlines, condensed italic uppercase titles, one teal accent, amber warn, coral danger, light selected state,
  light key caps. Look only: nothing traced or shipped.
- **First Phase 3 slice:** `openv-ui` with the page bridge, views and focus stack, cleanup, tokens, notifications
  and confirm; SDK `Ui` on both sides; `pnpm ui:dev` preview over `design/ui-backdrops/`. Notifications follow
  Sandbox (types, 2.5 s default, persistent by id) with an optional title and a named icon; Sandbox's `Custom` style
  (raw CSS) is not offered, since views never hard-code colours. `InstanceTracker` moved to `@openv/shared` so
  `openv-ui` tells restarts from stops like the kernel.

- **Phase 3 inventory:** the catalogue's Phase 3 rows are split into detailed systems from `docs/03` and Sandbox's
  `sandbox-hud`, `sandbox-menu` and `sandbox-characters` behaviour (notification types and defaults, progress options and
  cancel rules, confirm/input/list/settings menus, action prompts, info overlay, character screens). Screens for later
  systems come with those systems.

- **Phase 2 signed off, Phase 3 unlocked (owner):** asked to confirm Phase 2 complete and Phase 3 unlocked, the owner
  answered "im sure its fine, Carry on with the next step". All four Phase 2 exit criteria were ticked; every Phase 2
  catalogue row is Done (Jobs' Sandbox parity that waits on later systems stays in `sandbox-parity.md`). Phase 3
  (`openv-ui`, `openv-control-plane`) is active; its catalogue rows are inventoried before any code.

- **Client SDK local character:** `Characters.local()` reads the kernel's `characters:active` player state
  (`ActiveCharacter` in contracts), the last item of the catalogue's Client SDK row; `example me` shows it.

- **Module guides:** `docs/guides/modules/` (Create a module, Using the ledger, Declaring permissions, Config
  records, Testing), a "Module developers" sidebar group; every snippet is copied from the tested `openv-example` /
  `openv-gov` files (docs/04 §3).

- **Restart teardown fix:** found while testing module config: on `restart`/`ensure` the new instance registered
  before `openv-core` processed the old instance's stop event, and the release by resource name removed the new
  registrations (log: `RPC handler replaced`). The SDK now sends a per-instance token (`sdkHello`) on its first
  call; a new token releases the old instance at once and the late stop is skipped. Server and client.

- **UI dev backdrops (owner):** `design/ui-backdrops/` holds images used only as backdrops behind the UI in dev mode,
  so screens can be previewed against a game-like background. Local only: never bundled or pushed; `.gitignore`, the
  pre-commit hook and the `moodboard-private` invariant cover it.

- **Module permissions and config namespaces:** modules declare permission groups and config namespaces
  (`defineConfigNamespace`, with owner, schema and permission) in contracts; `registry.ts` collects them into
  `ALL_PERMISSIONS` and `MODULE_CONFIG_NAMESPACES`. The module registers its namespace by name (SDK
  `Config.register`) and gets published values through a callback; only the owner may register, and it is released
  when the module stops. `permissions.md`'s tables were repaired (node rows had landed inside the roles table).

- **Generated SDK reference:** `pnpm docs:gen` has the compiler emit `@openv/sdk-server` / `@openv/sdk-client`
  declarations (TypeScript 7 has no JS compiler API) and lists every area, function, doc comment and signature in
  `reference/generated/sdk-*.md`; `docs:check` keeps them current and fails when a kernel export is missing from
  `sdk.md`.

- **Phase 2 money criteria (owner):** the member job-account payment moves to finance (Phase 4) and is logged in the
  Sandbox Parity Log. Tax policy stays the kernel's `economy.taxRules` records and `config` commands (Sandbox had
  no taxes; `openv-gov` adds no wrapper). Both remaining money criteria passed on the console: 8 % → 10 % → rollback
  to 8 %, each purchase taxing the exact amount into the treasury, `ledger verify` OK.

- **More UI reference (owner):** `design/moodboard-new/` holds more reference images for the UI (Phase 3+), same rule
  as `moodboard/`: look, never copy, never pushed. Every guard (`.gitignore`, the pre-commit hook, the
  `moodboard-private` invariant) now covers any `design/moodboard*` folder.

- **Sandbox is the main behaviour guide (owner):** the previous server `E:\FiveM\Sandbox-Ox-Componant` is the main
  lookup for how gameplay systems work. Follow its behaviour; never invent an interim variant. What depends on an
  unbuilt system is logged in `docs/sandbox-parity.md` (AGENTS.md §1).
- **Societies are Sandbox's jobs (owner):** `openv-gov` owns jobs/societies: type Government or Company, optional
  workplaces, grades with level and permission flags (Sandbox's flag ids), several jobs per character with one
  entry per job. `openv-jobs` (Phase 5) adds duty and job gameplay on top.
- **Wages (owner):** government jobs are paid from the state treasury, companies from their own society account
  (Sandbox minted wages; OpenV modules can't mint). Payroll itself follows Sandbox (on-duty minutes, pending pay
  collected at the bank) and waits on duty in Phase 5; logged in `docs/sandbox-parity.md`. The Phase 2 exit
  criterion moves from society payroll to a society-account payment.

- **Module database access:** modules migrate and query their own `ov_<module>_*` tables through SDK `Db`
  (kernel exports `db*`), so all SQL still runs through `openv-core`'s timed adapter. Following Framework-V
  `packages/core-server/src/db.ts` (`Db.migrate()` called by the module), with two OpenV additions: the kernel
  refuses SQL naming an `ov_*` table the module's migrations don't create (`foreign_table`), and module
  migrations that create or touch another resource's table are refused. Transactions are statement lists with
  `requireRow`, since callbacks can't cross the export boundary safely. Calls return `Result`, never throw.

- **Keybinds:** client registry in `openv-core` with SDK `Keybinds`, following Framework-V
  `client/keybinds/managers/registry.ts`. Keybind ids are contract names (`defineKeybind`), checked by `docs:check`
  against `docs/reference/keybinds.md`. Globals keep the previous server's ids (`primary_action`,
  `secondary_action`, `cancel_action`). Binds fire only while a character is in play. Key names for prompts are
  OpenV's own English list, not copied.

- **Connect queue (queue part 2):** pure `ConnectQueue` in `openv-core` following Framework-V
  `identity/managers/{queue,priority}.ts`: priority then arrival, live position text every 5 s, held slots while
  admitted players load, saved place after leaving, reconnect priority after any disconnect, temporary priority
  (`queue prio`) and role priority from the `access.queue` record (`rolePriority`, since OpenV roles have no
  priority field). Closes before a txAdmin scheduled restart and with `queue close`. Sandbox's emoji texts are not
  copied; OpenV writes its own.

- **Bans and whitelist (queue part 1):** `ov_bans` / `ov_ban_identifiers` (migration 0009) following Framework-V
  `migrations/0005_create_identity.sql` and `identity/services/bans.ts`: a ban copies every identifier and hardware
  token of the account and is checked on connect before the account loads. Whitelist = `access.rules` record +
  node `players.access.server.join`. Console commands `ban`, `unban`, `bans` until the Phase 4 staff panel. No
  warnings table or masked bans yet (those belong to `openv-admin` / anticheat, Phase 4). If the ban check can't
  reach the database the player is refused ("try again"), never let in unchecked.

## 2026-12-10

- **Characters part 2c:** staff tools are console commands until the Phase 4 staff panel (`characters playing`,
  `logout <server id> | state <state id> | all`), from Framework-V `characters/controllers/commands.ts`. AFK on
  selection: warn at 5, kick at 10 minutes (`afkWarnMinutes` / `afkKickMinutes`, 0 = off), node
  `players.characters.afk.exempt`, from Framework-V `characters/services/afk.ts`.

- **Characters part 2 (select and spawn):** `openv-core` now spawns players itself, as Framework-V does (its
  `server-data/config/resources.cfg` runs no `spawnmanager`): FiveM's `mapmanager`, `spawnmanager` and
  `basic-gamemode` are gone from `resources.cfg` and `pnpm server:deps` no longer downloads `cfx-server-data`.
  Joining puts the session in `selecting` in a private bucket behind a black screen; spawning binds the character
  (`active`). Default spawn points are `characters.spawnPoints` config records (seeded from Framework-V's list:
  LSIA, Alta St, Sandy Shores, Paleto Bay). The bound-character hook is `characters:loaded` (docs/02 named it
  `session:characterBound`; one name is enough). Saves every `saveIntervalMinutes` (default 2), on logout, on drop
  and when `openv-core` stops.

- **Characters part 1:** `ov_characters` (migration 0008) and create / list / delete, following Framework-V
  (`migrations/0007_create_characters.sql`, `characters/services/{store,play}.ts`): names 2–20 letters with inner
  `'` and `-`, age 18–100, 3 per account, state ids never reused. Rules are the `characters.rules` config record
  (node `players.characters.rules.publish`); `players.characters.limit.bypass` allows 100. No phone, bio or origin
  columns. Creations are queued in-process instead of retrying on a duplicate state id. F8 `char` lives in
  `openv-devtest` until the Phase 4 character screen.

- **Hooks and scheduler (slice 1b):** hooks are declared in `@openv/contracts` `HOOKS`, each with the one resource
  allowed to run it (Framework-V let any resource run any hook); handlers have a 5 s timeout and are removed when
  their resource stops (pattern: Framework-V `fv-core/src/server/hooks/managers/hooks.ts`). The scheduler lives in
  `@openv/sdk-server` and runs in the module's own process on the shared UTC cron (pattern: Framework-V
  `packages/core-server/src/scheduler.ts`); `cron` returns `invalid_cron` instead of throwing.

- **Routing buckets (slice 1b):** kernel-managed buckets from 1000 up, owned by the creating resource and
  released when it stops (players back to 0, leftover entities deleted), following Framework-V
  `fv-core/src/server/routing/managers/buckets.ts`. Moves are recorded as `routing:playerMoved`. Console command
  `buckets`. Restarting `openv-core` stops its dependents and FXServer does not start them again: use `ensure`.

- **SDK slice 1 design:** modules reach `openv-core` only through kernel exports wrapped by `@openv/sdk-server` /
  `@openv/sdk-client` (pattern: Framework-V `fv-core/src/server/api/install.ts`). Modules pass names; the kernel
  keeps the schemas because every name lives in `@openv/contracts`. New principal type `resource:<name>` for
  modules acting through the SDK. Module ledger calls may not use mint/sink categories or the system mint/sink
  accounts (`forbidden_category`). `pnpm check` enforces `module-imports`. Sample module `openv-example`.

- **Phase 2 choices (owner):** phone numbers belong to `openv-phone` (Phase 6), not the character table; character
  gender is male / female; keybinds keep the old server's ids (`primary_action`, `secondary_action`,
  `cancel_action`, …) so players' saved rebinds carry over; build order is SDK first (kernel exports,
  `sdk-server` / `sdk-client`, hooks, scheduler, module template, sample module), then characters, queue and bans,
  keybinds and `openv-gov`.

- **Phase 1 signed off, Phase 2 unlocked (owner):** every Phase 1 exit criterion met and tested in game. Phase 2
  (SDKs, character service, headless `openv-gov`, module guides) is ACTIVE; still no NUI.

- **Kernel vs module split confirmed (owner):** tax *application* stays in the kernel ledger (same transaction,
  impossible to forget); tax *policy* belongs to `openv-gov` (Phase 2), publishing through config records;
  `openv-finance` is player-facing money and never computes tax. `/bug` capture and storage stay in the kernel next
  to `doctor` and `support-bundle`; the staff side (reports view, handling) belongs to `openv-admin` (Phase 4)
  through a kernel export.

- **Shared time helpers:** `parseDuration` moved from the RBAC domain to `@openv/shared` (now also `s` and `w`),
  with `formatDuration`; `parseCron` / `nextCronTime` (five-field UTC cron, design from Framework-V
  `packages/shared/src/cron.ts`) return a `Result` with `invalid_cron` instead of throwing, and refuse schedules
  that never fire. The Phase 2 scheduler builds on them.

- **`/bug` built:** players type `bug <text>` in F8 (no chat resource yet); the client calls the rate-limited
  `kernel:reportBug` RPC (1 a minute, burst 3), so validation and session resolution come from the RPC pipeline.
  Snapshot in `ov_bug_reports` (migration 0007); the report number is the table id. Staff use the console command
  `bugs`. Character is `null` until Phase 2.

- **`docs:gen` and the full `docs:check`:** generated reference pages for RPCs, events, permission nodes, telemetry
  and config namespaces come from `@openv/contracts` (shapes from the zod schemas via `z.toJSONSchema`). `docs:check`
  now also fails on stale generated pages, contract names missing from (or unknown to) their reference pages,
  undocumented `ov_*` tables, and natives (any function the `@citizenfx` typings declare) missing from the API
  ledger. Its first run found `kernel:clientError` missing from the RPC reference; fixed.

- **Docs site built (`framework/apps/docs`):** Astro 7 + Starlight 0.43 render `docs/` in place; Astro 7's default
  Markdown processor needs `@astrojs/markdown-remark` for remark plugins, so it is a dependency. A remark plugin
  drops each page's leading H1 and rewrites links, so pages stay readable on GitHub. Deployed to GitHub Pages by
  `.github/workflows/docs.yml`; Astro's anonymous telemetry is off in CI. `docs:gen` (generated reference from
  contracts) and the remaining `docs:check` rules are the next slice.

- **Ledger under load (found by `ledger stress`):** 200 concurrent transfers on two accounts held a pooled
  connection each while waiting on row locks, timed out and opened the circuit breaker for the whole server (money
  stayed balanced). Fix: an in-process queue per ledger account (`src/domain/ledger/locks.ts`) before the database
  transaction; 50 concurrent transfers then all succeed with a zero trial balance. **Resolved the same day:** the ~50 ms per call is FXServer's 20 Hz server frame, not the
  database (even `setTimeout(0)` takes 50 ms; 20 parallel queries finish in one frame). The ledger now batches its
  writes in one frame and uses the `INSERT`'s `insertId`: ~150 ms per transfer on one account (was ~350 ms), 200
  concurrent transfers all succeed with a zero trial balance. Rule for all code: minimise sequential awaits.

- **openv-devtest (owner approved):** `resources/[dev]` may use raw net events and client state-bag writes, because
  devtest plays a cheating client on purpose (`pnpm check` and oxlint allow it there only; `SaveResourceFile` stays
  banned). Devtest stops itself when `openv_environment=production` and `doctor` fails if a dev resource runs
  there. New kernel RPC `kernel:permissionProbe` with node `system.kernel.diagnostics.probe` (low) proves
  per-call permission checks; `ledger stress <n>` (development only) proves the trial balance under concurrency.
  The repo `OpenV-FiveM/openv-devtest` is created when the slice is committed.

- **Support bundle (accepted by owner after in-game test):** stored in `ov_support_bundles` and printed with `support-bundle show`, since
  file writes are unverified; every string is redacted (identifiers, IPs, connection strings, licence keys, webhooks,
  tokens) and secret-looking keys are dropped; last 50 errors and security events; config payloads only with
  `--with-config`.

- **Catalogue answers (owner):** crypto is in (Planned); VIP and loot boxes are a maybe; streamed asset packs are
  ignored completely; the voice system should look at how WHIP does theirs (behaviour only, §6).
- **Voice (accepted by owner: WHIP-style is the way forward):** WHIP's `whip_voice` (whipfx.net/docs/voice, /voice-setup,
  /voice-speakers) runs its own LiveKit (Apache-2.0) media server beside FXServer instead of Mumble/pma-voice; the
  server decides who hears whom; audio is muffled through walls and bends around corners; radio (channels, static by
  distance), phone calls, megaphone and in-world speakers share one channel; `voicecheck` / `voicestatus` diagnose
  it. Proposal for OpenV: the same approach, built fresh: `openv-voice` issues short-lived LiveKit tokens per player
  from the server (who may hear whom), audio runs in `openv-ui`'s browser layer (the only NUI host), the media
  server runs beside FXServer (or external), with `doctor` checks. Built in Phase 4.

- **OpenV is a complete server, not only a framework (owner):** OpenV ships the full roleplay server built on the
  framework, like the owner's previous server and Framework-V were heading. New `docs/feature-catalogue.md` lists
  every system (checklist taken from Framework-V's `docs/sandbox/README.md` resource ledger and
  `SANDBOX_PARITY.md`), with resource, phase and status; nothing leaves it without the owner. Phase 4 is split into
  Phase 4 (playable base), 5 (services and jobs) and 6 (the living city), each with exit criteria. The old
  non-goal "feature parity with any existing server" becomes "never copy": every system is designed for OpenV,
  other servers are only the checklist. Framework-V's cuts of 2026-12-09 carry over. Open questions marked Ask in
  the catalogue: crypto, VIP / loot boxes, the voice dependency, streamed asset packs.

- **Command audit and `events` (matches Framework-V):** every server-console command is recorded as `command:used`
  (`world_activity`) before it runs, as Framework-V's `commands:used`; the `events` console command reads stored
  telemetry by stream, event name, correlation id or subject. Log lines keep Framework-V's default of `warn` and
  above in `ov_logs`.

- **Zones (accepted by owner after in-game test):** shapes box / sphere / cylinder / poly / combo with box `length` along the GTA
  heading; zones are `spatial.zones` config records with `bucket` (`null` = every bucket) and `enabled`; node
  `world.spatial.zones.publish` (critical); 128 m grid; clients load pages of 100 then get keyed deltas and ignore
  buckets (hints only); runtime-registered zones wait for the SDK.
- **Public surfaces stay current:** every slice also updates the Discord posts (`OpenV-discord`), the READMEs and
  the docs site in the same task, so commands and the roadmap never go stale.

- **Config records (accepted by owner after in-game test):** one open draft per key; editing merges the given fields over the draft (else the
  published value, else the default); payloads store only what differs from the seed default; publish and rollback
  need the namespace's node and a reason; records that no longer match their schema are skipped at boot (default
  applies) and flagged by `doctor`. Tax rules are namespace `economy.taxRules` with node
  `economy.ledger.taxes.publish` (critical), held in memory once published, so the planned `ov_tax_rules` cache
  table is dropped from the spec. zod's English messages are on in `openv-core` for readable validation errors.

- **Attribution:** commits, pull requests and repository files are attributed to the repository owner only. No AI
  co-author trailers, author/contributor entries or credits, and existing history is not rewritten for this.

- **Socket service (owner chose option A):** the database stays inside FXServer (MariaDB through `openv-core`'s
  oxmysql adapter, invariant 6 unchanged); OpenV does not move SQL behind a socket service. A separate realtime
  sidecar (live UI pushes with single-use player tickets, Control Plane web side, Discord bot) is planned for
  Phase 3 and added to `docs/05-roadmap.md`. Idea taken from how RevolutionRP runs its socket service (behaviour
  only; its code is proprietary and was not copied).

- **RBAC (accepted by owner after in-game test):** roles inherit a parent like Framework-V's groups (seed: `moderator` → `admin` →
  `owner`, owner holds `*`); new node `system.rbac.roles.assign` (critical); `*` can't be a personal override;
  exact nodes must be declared, wildcards count as critical; `openv_rbac_max_critical_override_hours` default 24;
  RPC/event definitions take an optional `permission`; commands `role` and `perm`.

- **Ledger runtime (accepted by owner after in-game test):** system accounts `system:mint`, `system:sink`, `government:state` (treasury)
  seeded at boot; one account per owner and kind; `mint.admin`, `sink.admin` and `reversal` need a memo
  (`memo_required`); a reversal negates every original entry and obeys balance rules; a reused idempotency key returns
  the original receipt for the same request and `duplicate` otherwise; one `ledger` console command with subcommands.
  New ids inside a transaction are read back by unique key (oxmysql documents only SELECT rows).
- **Discord (owner):** new members get a **Member** role (shown separately) through a required onboarding question,
  and join messages go to a read-only **#arrivals** channel instead of #general.

- **Command names (owner):** "stop adding openv: ov: before commands". Console and F8 commands are plain verbs:
  `doctor`, `sessions`, `ping`, `state` (planned `support-bundle`). AGENTS.md §7 updated. State keys still carry
  their module (`jobs:current`) so each key has one owner; examples no longer use `ov:`.

- **State guard (accepted by owner after in-game test):** keys `<module>:<name>` camelCase, values at most 4 096 JSON characters; a
  second writer is refused (Framework-V only warned); global state is not watched because only the server can write
  it; events `state:reverted` and `state:refused` go to `security_telemetry` and the Discord security channel;
  `openv:state` console command for testing.

- **Commits (owner):** once a slice passes the owner's in-game test, agents commit and push it without asking again.

- **Telemetry slice (accepted by owner after in-game test):** convars `openv_environment` (default `development`, Discord only in
  `production`, like Framework-V's `sv_environment`), `openv_log_db_level` (default `warn`), `openv_webhook_<channel>`
  for `log`, `error`, `admin`, `connection`, `security`; tables `ov_telemetry_events` and `ov_logs` indexed by
  stream/time instead of day partitions until retention exists; first events `session:started`, `session:ended`,
  `rpc:rejected`; client errors capped at 5 a minute per player. Build fix: server bundles are wrapped in their own
  scope after a top-level helper named `emit` overwrote FiveM's global `emit` and broke every export lookup.

- **Logging parity with Framework-V (owner):** telemetry also stores warn+ console lines in the database, collects
  players' script errors, and posts to named Discord webhook channels with fallback, as Framework-V does
  (docs/02 §8).

- **Licence stays MIT (owner):** after considering a no-redistribution / no-selling licence, the owner chose to
  "leave the licence". OpenV remains MIT.
- **RPC slice (accepted by owner after in-game test):** net events are `openv:rpc`, `openv:rpc:reply` and `openv:evt`; token buckets
  (10/s RPC, 20/s events, 100/s per session) with 32 KB payload cap; `no_session` added to the failure codes for
  callers without a live session; rejections logged to the console once per 10 s until telemetry exists; kernel
  diagnostics `kernel:ping` / `kernel:probe` behind `openv:ping`. Per-call RBAC, escalation and SDK registration wait
  for their slices.
- **Code comments (owner):** only where really needed; no comments on every bit of code.

- **Direction (owner):** "remember Framework-V is somewhat the way we want to go forward". Framework-V stays the
  primary pattern source for every Phase 1+ slice (re-implemented, cited in the Task Gate), with OpenV's documented
  fixes on top (ledger, RBAC overrides, Draft → Publish, correlation ids).

- **Why OpenV exists (owner):** "every framework out there has its benefits but there isn't a framework out there that's
  actually good as a whole. With nearly 10 years of FiveM experience we wanted to create the be-all and end-all
  framework. No more 'QBCore this and that', this is the next step for FiveM." Written up as "Why we started OpenV"
  on the org profile. Profile style (owner): no emojis, plain language for players and server owners, designed
  graphics (feature cards, roadmap timeline, daily activity panel) instead of walls of text.

- **Dev spawning (owner report):** joining hung on "Awaiting scripts" because nothing spawns the player yet.
  `server-data/config/resources.cfg` now starts FiveM's default `mapmanager`, `spawnmanager` and `basic-gamemode`
  until the Phase 2 character service takes over spawning.

- **Sessions slice (accepted by owner after in-game test: "all seems good"):** sessions run `connecting → joined → dropping → closed` in Phase 1
  (`selecting` / `active` arrive with characters in Phase 2). Players connecting while openv-core boots wait up to
  30 s, then are refused with "still starting up". No `license:` identifier means no account. A second connection
  on the same account drops the first (end reason `replaced`). Rows left open by a crash are closed as
  `not_closed` at the next boot, and players already online when openv-core restarts get fresh sessions. Player
  names are cleaned (control characters removed, max 64). `openv:sessions` lists live sessions (console only).
  Session events go to the console log with their `correlationId` and to `ov_sessions`; they join the
  `world_activity` / `security_telemetry` streams when telemetry is built.

- **UI moodboard folder (owner):** the owner wants a folder of UI images so Phase 3 work has a visual direction. It
  lives in the hub at `design/moodboard/` instead of `resources/[ui]/openv-ui/moodboard/`, because `openv-ui` is
  a Phase 3 resource that must not be created early. Images are gitignored (local only, never published); the
  README with the "look, never copy" rules and an optional `notes.md` are committed. AGENTS.md, `docs/01` and
  `docs/03` §A.6 updated. Owner: "these images should never get pushed". Enforced three ways: `.gitignore`, a
  local pre-commit hook, and the `moodboard-private` invariant in `pnpm check` (fails CI if one is ever tracked).

- **Community Discord (owner):** OpenV gets its own Discord server. The agent drafted the channel, role and rules
  layout; the owner asked the agent to manage Discord. Built by a re-runnable script kept outside the repos
  (`D:\FiveM\OpenV-discord`). Invite: https://discord.gg/59jFg4K2Kd (README and org profile). Security reports
  still go to GitHub private vulnerability reporting, never to Discord.

- **Local dev loop (owner):** like Framework-V, the owner only runs `pnpm build` then `pnpm server`; the agent does
  the one-time setup. `pnpm server` now downloads missing server dependencies itself. The local `server.cfg` and
  `.env` reuse Framework-V's FXServer artifacts and secrets, with a separate `openv` database on the same MariaDB.
  `ensure [dev]` is commented out until `openv-devtest` exists.

- **Database slice (accepted by owner: "yeah push this slice"):** the ledger tables carry `gross`, `tax`, `tax_rule_id` and `reverses`
  (unique, so a transaction is reversed at most once) in addition to the columns listed in `docs/02` §2.1, so an
  idempotent retry can return the original receipt. Migration statements must be idempotent because MariaDB DDL
  auto-commits. Adapter deadlines and breaker settings are `openv_db_*` convars (`docs/reference/convars.md`).
  `openv:doctor` is server-console only until RBAC storage exists, and runs once at boot. If the database is
  unreachable at boot, `openv-core` stays up in a `failed` state (doctor FAIL) instead of erroring out. See
  `docs/reference/database.md` and `docs/reference/commands.md`.

- **GitHub layout (owner):** set up the `OpenV-FiveM` GitHub organisation like WHIPFX, with **one source repo per
  resource** (chosen over a single monorepo after the trade-offs were explained). Repos are **public** from the
  start. The local repo gets a fresh `OpenV-FiveM` repo (no existing GitHub repo to reuse). Design confirmed by the
  owner: a hub repo `openv` (docs, tooling, contracts/shared, server-data examples) with every resource repo as a
  submodule, plus a `.github` org repo; `txAdmin-recipe` in Phase 4. Written into `docs/01` §1.1 and AGENTS.md §7.
  The GitHub CLI was installed (winget) to create the repos.

- **Proposed (Phase 1, ledger engine):** `MinorUnits` is a safe-integer JS `number` (±90 trillion major units), not a
  `bigint`, checked on every boundary; tax maths uses exact BigInt internally. A `system_sink` account can never
  pay. A tax rule whose treasury is the payer or payee does not apply. Tax is capped at the gross. See
  `docs/reference/ledger.md`.
- **Proposed (Phase 1, RBAC engine):** wildcards are one to three segments plus `.*`; granting a wildcard requires
  an allow covering it **and** no deny reaching into it. See `docs/reference/permissions.md`.
- **Gate S0 signed off (owner):** "As long as we are ready then sure go ahead!" `docs/00`–`05` are accepted and
  **Phase 1 — Core Kernel & Runtime Foundation is ACTIVE.** Phases 2–4 stay locked.

- **Docs hosting (owner):** the public docs site is hosted on **GitHub Pages**, deployed by CI from `main`
  (`docs/04-public-docs-site.md` §5).
- **`backdrop-filter` (owner):** broken in FiveM's NUI; never use it. Enforced in `openv-ui` styles
  (`docs/03-control-plane-and-ui.md` §A.5).

- **Old doc drafts (owner: "do what you think is best"):** deleted `docs/architecture/`, `docs/adr/`, the old
  `docs/guides/*.md` (control-plane, creating-a-module, quickstart), `docs/reference/contracts-and-sdk.md` and
  `docs/reference/permissions-matrix.md`. Reason: they described code that was never committed, used unverified
  names and APIs, contradicted `docs/00`–`05`, and would have been published by the docs site. The ADRs' content is
  already covered by `docs/00` §3. Their content was not carried forward.
- **README (owner):** rewrite `README.md` to match `docs/00`–`05` and the current status (nothing built yet).
- **Workspace layout (owner, accepted):** same as Framework-V: the pnpm workspace in `framework/`, `server-data/` as
  its sibling, no `package.json` at the git root.
- **Characters (owner: "like Framework-V"):** `openv-core` owns `ov_characters` and the character service, as
  `fv-core` does (`migrations/0007_create_characters.sql`, `src/server/characters/`). Modules extend characters
  through `characters:*` hooks and their own tables. The table and service arrive in Phase 2.
- **`ox_lib` (owner: "only if we need to"):** not a dependency. It is added only for a concrete need OpenV cannot
  reasonably cover itself, logged here first.

- **Docs pass continuation (owner):** no TypeScript, SQL, Lua or UI code until the owner signs off. Audit the
  existing docs against the vision (Framework-V as the spine, fixing its gaps: cash-as-item, no double-entry or tax
  accounting, no per-staff RBAC overrides/denies/expiry, live settings without `Draft → Publish` rollback, no
  `correlationId` tracing; WHIPFX for in-world creators/gizmos, configurator workflows, boot diagnostics and
  `support-bundle`, and admin UX, with no GPL/LGPL contamination and no over-complicated loops). Finish and fix
  `AGENTS.md`, `CLAUDE.md` and `docs/00`–`05`, then pause for sign-off.
- **Audit correction:** the FXServer API ledger listed Framework-V's **bus aliases** (`resourceStop`,
  `txAdminScheduledRestart`) as event names. The real names are `onResourceStop` / `onClientResourceStop` /
  `txAdmin:events:scheduledRestart` (`E:\Framework-V\framework\packages\core-server\src\lifecycle.ts`,
  `core-client\src\lifecycle.ts`). The ledger and specs were corrected, and the ledger now warns about aliases.

- **Phase structure (owner):** Gate S0 sign-off → Phase 1 Core Kernel & Runtime Foundation (contracts, MariaDB
  schema/migrations, `openv-core` domain + runtime adapters, `oxmysql` timeout/fail-fast layer, session/RPC/spatial/
  state-bag guardrails, diagnostics) → Phase 2 SDKs & foundational modules (government/taxes, societies) → Phase 3
  `openv-ui` component kit (moodboard is "look, never copy") and `openv-control-plane` → Phase 4 gameplay modules and
  polish. No UI or gameplay until unlocked.
- **References (owner):** `E:\Framework-V` is the primary architectural and build spine; WHIPFX is the secondary
  reference for features, UX, diagnostics and public-docs structure, ideas only (LGPL/GPL).
- **Public docs (owner):** `docs/` is both the agent source of truth and the public website rendered by
  `apps/docs`; every public change updates docs in the same turn.
- **Proposed → accepted (see above):** pnpm workspace lives in `framework/`; `server-data/` is its sibling; the git root has no
  `package.json` (Framework-V's proven fix for FXServer's Node permission model).
- **Proposed:** upstream `overextended/oxmysql` only (not WHIP's fork); only the exports listed in
  `docs/01-workspace-and-tooling.md` §6.1 until more are verified.
- **Proposed:** all OpenV tables prefixed `ov_`; migrations live with the owning resource.
- **Proposed:** the Control Plane is its own resource, `openv-control-plane`, whose screens render inside `openv-ui`.
