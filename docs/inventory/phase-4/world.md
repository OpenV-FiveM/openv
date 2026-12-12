---
title: World
description: Phase 4 inventory of doors and elevators, time and weather (ported from Framework-V's fv-world), blips, interiors, world objects, NPCs, locations, trains and 3D sounds, from Sandbox and Framework-V.
---

# World

**Sandbox read:** `sandbox-doors` (server, door and elevator config by structure: 964 doors, 16 elevators),
`sandbox-sync`, `sandbox-blips`, `sandbox-ipl`, `sandbox-objects`, `sandbox-locations`, `sandbox-pedinteraction`,
`sandbox-sounds` and `sandbox-misc`, read 2026-12-12 (all started by Sandbox's `config/resources.cfg`; it also started
`ox_doorlock`, GPL, behaviour only). **Framework-V:** `fv-world` (`E:\Framework-V\framework\resources\[domains]\fv-world`,
about 3,300 lines of TypeScript): time and weather, weather regions, storms, the island and world rules.
**OpenV home:** `openv-world`; places, doors and zones placed with the Control Plane's builders.

Sandbox is ported in full and improved as it is built; every tunable is a config record edited in the Control Plane
(owner, 2026-12-11 and 2026-12-12). Plan values as on [Chat](/inventory/phase-4/chat/).

## Time and weather (port of Framework-V's fv-world)

**Owner, 2026-12-12:** "the weather system in frameworkv is perfect to port". `fv-world`'s time, weather, regions,
storms and island code is ported to `openv-world` (Framework-V patterns may be re-implemented; its storm defaults come
from IEver3st's Dynamic_weather, MIT, whose licence file comes with them).

| Sandbox / Framework-V | OpenV | Plan |
| :--- | :--- | :--- |
| Server clock: one game minute every 8.5 s (a game day ≈ 3.4 h); starts at a random hour 5–9; clients read it every 20 s; night 21:00–06:00 | same (`world.sync` settings) | Port |
| Weather forecast: 12 stages ahead, each 15–30 minutes, Sandbox's weather chain word for word (tested); starts on a random clear weather | same | Port |
| November snow with a 6-hour cooldown; `/winter` for winter-only weather | same | Port |
| A thunderstorm 3 minutes before a scheduled restart | same | Port |
| Weather regions (11 map regions: downtown, airport, beach, …), each with its own weather chain or fixed weather, fade time, priority, no rain or snow, lights during blackouts | same, regions drawn with the zone builder | Port |
| Hurricanes (intensity 1–5, wind direction): wind, lightning flashes, flying debris, bins and carts shoved by the wind | same | Port |
| Wind-blown litter in windy weathers | same | Port |
| Lightning strikes on power poles: the client proposes a nearby pole, the server checks it; a local blackout and flicker | same | Port |
| Blackout | same | Port |
| Cayo Perico loaded when near (centre and radius as config) | same | Port |
| World rules: vehicle and ped densities, radar zoom, the pause-menu server name, 124 game pickups removed | same | Port |
| Commands: `/weather`, `/time` (morning, noon, evening, night), `/clock`, `/freezetime`, `/freezeweather`, `/blackout`, `/winter`, `/regions`, `/regionweather`, `/regionfreeze`, `/hurricane`, `/polestrike` | same, audited; also in the staff panel's world tab | Port |

## Doors and elevators

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| 964 doors (police stations, hospitals, prison, courthouse, fire, businesses, robberies, gangs, sewers, …): model, position, locked by default, double doors, auto-lock timer, hold open | doors as config records placed with a door builder (look at a door, pick it) | Build (the door data seeded as each system arrives) |
| Who may lock: job, workplace, grade, job permission, on duty | the same rules from jobs and RBAC | Build (job rules: Phase 5) |
| Toggle with the interaction key; doors move for everyone | same, the server owns the state | Build |
| Lockpicking doors that allow it | same, with OpenV's minigames | Build |
| Doors disabled for a time (breached), forced open | same | Build (robberies: Phase 6) |
| 16 elevators (Mt Zonah, Pillbox, …): floors with names, each floor lockable by a job | same, as config | Build |
| Garage doors opened with a key fob (`F10`) | same | Build |
| `/doorhelp`, door creation tool | the door builder | Build |

## Blips, interiors, objects, NPCs and locations

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Blips added by each system (sprite, colour, scale, category, flashing), removed on logout | `openv-world` blips; fixed ones as config records placed with the builder; shown on the pause-menu map | Build |
| Interiors: Bob74's IPL loader (GTA Online interiors: nightclubs, bunkers, offices, casino penthouse, …) with Sandbox's property additions | interiors chosen and styled as config (which interiors load, their colours and props) | Build (improvement 1) |
| Persistent world props (`/addobj`): model, normal or with an inventory or no prompts, frozen, a label; temporary props (`/addtobj`); `/deleteobj` | the entity placement builder in the Control Plane | Build |
| NPC peds: model, position, scenario or animation, a menu by targeting, shown within a range, toggled on and off | same, placed with the builder | Build |
| Locations: spawn points (Alta St, the prison, three police stations), `/location add` | spawn points as config records (character spawn picker on [Characters and appearance](/inventory/phase-4/characters-and-appearance/)) | Build |
| Trains: random trains on the tracks (every 30–60 s, up to 5) with blips | same, as config | Build |
| Crosshair | in the HUD settings | Built (HUD) |

## Sounds

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| 3D sounds played by the server: to one player, to everyone near a player, at a location, to everyone, to a job; volume by distance; looping | same; played through `openv-ui`'s audio | Build |
| 77 sound files (alarms, door locks, car locks, doorbells, dice, …) | OpenV's own sound set | Build (improvement 2) |

## Sandbox bugs and security holes not carried over

A 212 KB obfuscated script inside `sandbox-ipl` that scrambles event names (nothing in OpenV is obfuscated); doors,
objects and locations scattered as Lua tables instead of editable data; Sandbox's clock that skipped 23:00 (already
fixed in `fv-world`).

## Improvements (owner decided 2026-12-12)

All decided.

1. **Interiors.** OpenV's own interior loader with every interior's options (load, colours, props, entity sets) as
   config records edited in the Control Plane. **Owner: keep every setting Bob74's loader has** (it is MIT, so its
   option list is followed in full).
2. **Sound files.** Sandbox's 77 `.ogg` files have no stated licence. **Owner: use them, on the owner's server only.**
   `openv-world` also plays sounds from a folder git ignores; the owner copies Sandbox's sounds into it on their own
   server, so they play there but are never published. The public repos ship the game's own sounds and free-licensed
   ones (licence file committed beside them).
3. **Door data.** Phase 4 seeds only the doors its own systems need (hospitals, public buildings); each later system
   adds its doors as it is built. **Approved.**
