---
title: Vehicles
description: Phase 4 inventory of vehicle ownership, VINs, plates, keys and locks, lockpicking, garages, impound, fuel, wear, the driving features and dealerships, from Sandbox's sandbox-vehicles, sandbox-fuel and sandbox-dealerships.
---

# Vehicles

**Sandbox read:** `sandbox-vehicles` (server in full; client modules, shared data by structure: 92 garages, impound,
public slots, vehicle classes), `sandbox-fuel` and `sandbox-dealerships` (server and config), read 2026-12-11. There
is no Framework-V inventory for these.
**OpenV home:** `openv-vehicles` (ownership, keys, garages, impound, fuel, wear, dealerships), screens drawn by
`openv-ui`, payments through the ledger and loans through `openv-finance`.

**Scope (owner, 2026-12-11):** `sandbox-vehicles` is ported nearly in full: every behaviour above and below is
rebuilt in `openv-vehicles` (re-implemented in TypeScript, never its Lua), fixed, improved and extended as it is built.

Plan values as on [Chat](/inventory/phase-4/chat/).

## Ownership and identity

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Owned vehicle record: type (car, boat, aircraft), model, VIN, registered plate, fake plate, fuel, owner (character or job fleet), storage, make, model, class, value, mileage, dirt, saved mods, registration date | same, in `openv-vehicles` tables | Build |
| VIN for every vehicle; world (NPC) vehicles get a local VIN, random fuel 30–100 % and mileage when first touched | same | Build |
| Plates generated for cars; fake plates (`fakeplates` item, removable) | same | Build |
| Classes X, S, A, B, C, D by value ($2m, $1m, $500k, $350k, …), each with lockpick, advanced lockpick, hack and advanced hack difficulty, and a top speed | same table as config | Build |
| Transfer ownership to a nearby player (`/transfer`) | same, both confirm | Build |
| Job fleets: vehicles owned by a job, by grade level | | Later (jobs, Phase 5) |
| Personal (donator) plates via Tebex | | Later (with the store, like donor items) |

## Keys and locks

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Keys are not items: each character holds a set of VINs; job "group keys" for fleet vehicles | same, server-side | Build (group keys: Phase 5) |
| `L` locks and unlocks (with a short delay); engine toggle on the mouse wheel | same keybinds | Build |
| `/givekeys`: to everyone in the vehicle, or within 4 m on foot ("You Received Keys to a Vehicle") | same | Build |
| Lockpick (`lockpick`, `adv_lockpick`) or hack (`electronics_kit`, `adv_electronics_kit`) from the driver's seat or the outside within 2 m; difficulty from the class; the tool wears with use; X and S can't be picked | same, checked on the server, with OpenV's own minigames | Build (improvement 1) |
| `screwdriver` on the ignition | same | Build |
| NPC cars need hotwiring; the game's own hotwire animation is turned off | same | Build |

## Garages and impound

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| 92 garages: public car parks (Alta, Vinewood, Mirror Park, Sandy, Paleto, airport, …), boat docks, aircraft hangars, job and business garages; each with a zone and parking spaces | garages as config records with zones and spaces placed with the builder | Build (job and business garages: Phase 5) |
| Store and retrieve within the zone; the vehicle comes out in a free space | same | Build |
| Public garages: 4 free personal slots per garage, buy up to 16 more ($2,500, +$1,000 each) | same, as config | Build |
| Valet to storage for $500 | same | Build |
| Property garages | | Later (housing, Phase 6) |
| Impound yard ped (`ig_floyd`) at La Mesa: "Impound Release Request", blip "Impound Yard \| Tow Job" | same | Build |
| Regular impound by tow ($750 fine); police impound levels: $2,000 no hold, $3,500 6 h, $5,000 12 h, $8,500 24 h; emergency impound | same fines as config | Build (who may impound: tow and police, Phase 5) |
| Vehicles left out return to storage on restart | same | Build |
| Loan default seizes the vehicle | same, from finance | Build |
| Track a vehicle (`Track`) | same | Build |

## Fuel

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Use rate 1.75 × an RPM table × a class factor (compacts 0.7 … helicopters 25, cycles 0) | same, as config | Build |
| 32 fuel stations (zones), pump models; jerry cans (fill and use) | zones as config records | Build |
| Price per percent by class ($1.25 compacts … $5 planes); pay cash or bank ("Fuel Purchase") | same, as config; paid through the ledger | Build |
| The client named the vehicle class and the amount, which set the price | the server reads both from the vehicle | Build (security fix) |
| Electric vehicles | a battery that drains like a tank, charged at chargers placed with the builder, at its own price, with the pump-screen display | Build (improvement 2) |

**Fuel improvements from [whip_fuel](https://github.com/WHIPFX/whip_fuel)** (owner, 2026-12-11: Sandbox's fuelling,
improved with whip_fuel's ideas). It is LGPL-3.0, so ideas and behaviour only, from its README; its streamed pump
models are not used.

| Idea (whip_fuel) | OpenV | Plan |
| :--- | :--- | :--- |
| A screen on modern pumps showing the fill as it happens (an in-world DUI); old pumps' dials show the last sale | same, drawn by `openv-ui` (DUI natives verified in the API ledger first) | Build |
| Each side of a pump has its own nozzle: take it, carry it to the car's filler, insert, remove, put it back | same | Build |
| At the pump: Fill Up, or add 25 %, 50 % or 75 %; pay cash or bank; fuel that doesn't fit is refunded | same; the server works out what fits before charging | Build |
| Stop refuelling early | same, paying only for what went in | Build |
| A hose from pump to nozzle; driving off with the nozzle in tears a modern pump off its island (leaking, burning fuel) or snaps an old pump's hose | same, with rope natives verified first | Build |
| Starting a pump with the nozzle on the ground sprays fuel; that side is out of order for a minute | same | Build |
| Walking more than 5 m away drops the nozzle; a dropped nozzle returns to its pump after 30 s | same | Build |
| Jerry cans filled at a pump (paid like a car) and poured in at the car's door | same, joining Sandbox's jerry cans | Build |
| An empty car still rolls and can be pushed | same | Build |
| An E–F fuel gauge by the rev dial | in the vehicle HUD | Build |
| Station blips edited on a map in game | the Control Plane's blip builder | Build |
| Burn rate, price, fill speed, gauge position and hose as live settings | config records (Sandbox's class-based formulas stay) | Build |

## Condition and driving

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Engine and body health saved; seven parts wear (axle, radiator, transmission, fuel injectors, brakes, clutch, electronics): slowly with driving, faster with damage, a big hit when destroyed | same | Build |
| Repair kits (`repairkit`, `repairkitadv`); mechanic repairs | kits Build; mechanics Phase 5 | Build |
| Car wash and polish (`carclean`, `carpolish`, `carpolish_high`); dirt level saved | same | Build |
| Mileage saved | same | Build |
| Seatbelt `B` (not bikes), harness item; ejection on a crash without one | same | Build |
| Cruise control, indicators and hazards, neons, autopilot to the waypoint (`Y`), top speed per class, double-clutch, off-road handling, anchor for boats, put a bicycle down (`G`), flip a vehicle | same, each a keybind | Build |
| `/seat`, `/door`, `/win` | same | Build |
| Trunk and hood by targeting; hide in the trunk | same | Build (with interaction) |
| NOS (item, flow rate keys, purge controller) | same | Build |
| Pilots tracked by air traffic control ("The local authorities have been alerted.") | | Later (dispatch, Phase 5) |
| Emergency lights, sirens, airhorn, pursuit modes, emergency boats, K9 | | Later (police and EMS, Phase 5) |
| Car bombs | | Later (crime, Phase 6) |
| Wheel fitment and camber, customs | | Later (mechanics, Phase 5) |
| Vehicle outfits (2 per vehicle) | from appearance | Build |

## Dealerships

**Moved to Phase 5 (owner, 2026-12-11)**, with the dealership jobs. No self-service sales. When dealerships are built they are improved a lot,
following NoPixel 4.0's approach: ordering a vehicle (at Mosley's and the other dealers) and the flow around it.
The details are worked out with the owner when the dealership is built.

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Premium Deluxe Motorsport and 6STR Motors: showroom, catalogue zones, stock per model, test drive (90 s), delivery garage | same; dealerships as config records | Phase 5 |
| Sales run by an employee: price = stock price × (1 + profit %, 10–25, default 15); the employee earns 25 % of the margin; the dealership gets the rest | same | Phase 5 |
| Pay in full, or a loan: down payment %, weeks, credit check by the employee | same, through finance | Phase 5 |
| Buyback: 75 % of value, minus 2 % per strike | same | Phase 5 |
| Stock commands: `/setstock`, `/incstock`, `/setstockprice`, `/setstockname`, `/setstockclass` | the Control Plane (stock and prices as config) | Phase 5 |
| Sales history and current owner lookup | same | Phase 5 |
| Rentals (rent, return, pending) and a bicycle stand | same | Phase 5 |
| Government fleet shop (police, EMS vehicles) | | Phase 5 |
| Donator vehicles | | Phase 5 |

## Staff

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| `/sv` (spawn with keys), `/dv`, `/vehiclescount`, `/clearvehicle`, `/addownedvehicle`, `/addfleetvehicle`, `/forceaudio` | same, audited; spawner and vehicle tools in the staff panel's Vehicles tab ([Staff tools](/inventory/phase-4/staff/)) | Build (fleet: Phase 5) |

## Sandbox bugs and security holes not carried over

The fuel price set by the client's own class and amount; vehicles stored in MongoDB with despawn workarounds
(`PleaseDoNotFuckingDelete`); NPC vehicle details generated whenever a client asked.

## Improvements (owner decided 2026-12-11)

All decided.

1. **Minigames.** Lockpicking and hacking use Sandbox's minigames (stages, rows, timers per class). Proposed: build
   OpenV's own minigame set in `openv-ui` (lockpick, hack, skill bar), reused later by robberies and crafting, with
   the result checked on the server. **Approved.**
2. **Electric vehicles.** **Owner: battery and chargers.** Sandbox charged every vehicle at fuel pumps. WHIP has no charging system (checked
   2026-12-11: all 23 repositories and a code search): electric cars simply use no fuel. Proposed: electric models
   have a battery that drains like a tank and charge at chargers placed with the builder, at their own price.
3. **Buying a car before dealership jobs exist.** **Owner: no self-service.** Dealerships are rebuilt with
   NoPixel 4.0-style vehicle ordering (Mosley's and the other dealers), designed with the owner when built.
