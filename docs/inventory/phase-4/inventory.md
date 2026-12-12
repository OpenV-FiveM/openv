---
title: Inventory and crafting
description: Phase 4 inventory of items, player and other inventories, stashes, drops, containers, weights, durability and crafting, from Sandbox's fork of ox_inventory.
---

# Inventory and crafting

**Sandbox read:** Sandbox's fork of `ox_inventory` (262 files, about 22,000 lines of logic and 35,000 lines of data),
starting from Framework-V's inventory `docs/sandbox/ox_inventory.md`, which was checked line by line against the code.
**Framework-V reference (owner, 2026-12-11):** Framework-V's own port, `fv-inventory` (`resources/[domains]/fv-inventory`,
about 6,000 lines of TypeScript: storage, operations, swaps, drops, durability, metadata, admin commands, and Sandbox's
items and storage types already converted), is the reference when building `openv-inventory`, re-implemented with
OpenV's fixes. Its screen in `fv-ui/ui/src/inventory` is a port of `ox_inventory's` GPL web UI, so OpenV reads it for
behaviour only and never copies it.
**OpenV home:** `openv-inventory` (server rules, storage, crafting), its screen drawn by `openv-ui`. Weapons, armour
and attachments are on [Weapons, animations and interaction](/inventory/phase-4/weapons-animations-interaction/); shops on the
[finance page](/inventory/phase-4/finance/).

Two OpenV rules change Sandbox's design: **cash is a ledger account** (Sandbox kept a `money` item in step with the
character's cash; OpenV keeps the item, backed by the ledger: improvement 4), and **`ox_inventory`'s screen is GPL-3.0**, so OpenV's screen is written fresh.
Plan values as on [Chat](/inventory/phase-4/chat/).

## Player inventory

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| 25 slots, max weight 150; hotbar slots 1–5 (keys 1–5), hotbar view auto-hides after 3 s | same; sizes as config | Build |
| Equipment slots: 26 backpack, 27 armour (plate carrier), 28 phone, 29 parachute, 30 watch, 31 radio; each refuses other items ("Only backpacks can fit in this slot.") | same | Build (armour, parachute with weapons; phone Phase 6) |
| Items carried can give a state (`GPS` in slot 30, `PHONE` in 28, `RADIO_*` in 31) other systems read | same, as player state | Build |
| One active inventory per character; a second login of the same character is refused | same | Build |
| Can't open while loading, dead, cuffed, busy or in the pause menu | same | Build (cuffed: with cuffs, Phase 5) |
| Open key F2 (in a vehicle: the glovebox; in a stash or shop zone: that); open animation | same, keybinds registry | Build |
| Starter items on a new character: ID card, phone, 5 water, 4 BLT sandwiches, 5 bandages, 2 coffee, 1 IFAK | same, as a config record | Build |
| Cash as a `money` item | a `money` item backed by the ledger: dragging, giving, dropping, stashing or stealing it is a ledger transfer; each drop, stash or trunk holding cash has its own ledger account | Build (improvement 4) |

## Items

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| 1,182 items in 49 files (food, drinks, drugs, tools, crafting, fishing, evidence, containers, weapons, ammo, …): name, label, weight, stack, close, description, image, rarity, durability or decay | an item registry; which items ship when: improvement 3 | Build |
| Durability: percent, or an expiry time (`degrade` minutes); items with `decay` removed at 0; stack only within 20 % durability | same rules, pure and tested | Build |
| Metadata per item (labels, serials, ID details); staff-defined default metadata; `imitate` items | same | Build |
| Players can relabel items marked `canLabelize` (label and description) | same; length-limited, markup stripped | Build |
| Item use: required items, use time with progress and animation, cancelable, notification, status changes (hunger, thirst, stress) | `Items.onUse` registry in the server SDK; status changes through needs | Build |
| Item notifications ("Added", "Removed", "Used", 3 s, queued) | same | Build |
| Item images: 1,119 pictures | a plain icon per item category for now | Build; pictures Later (improvement 2) |
| Hooks for other resources (`createItem`, `swapItems`, …), removed when the resource stops; a hook may cancel | same, typed | Build |

## Other inventories

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| 262 storage types (stashes, lockers, shop and business storages, trash cans) with slots, weight and access rules (job, grade, duty, character, property, dev) | the types as config records, each seeded with the system that uses it | Build (access by job: Phase 5; property: Phase 6) |
| Stashes registered by resources (`RegisterStash`), temporary stashes, polyzone stashes with "Open …" prompts | same; zones from the builder | Build |
| Drops: "Ground", 40 slots, 1000 weight; paper bag prop; per routing bucket; in water they sink to the floor | same | Build |
| Give: hold the item, E gives to the player in front (3 m), F places it on the ground, Backspace cancels; give from the menu to a player within 15 m | same | Build |
| Backpacks and containers (own slots and weight, whitelist or blacklist, can't hold themselves) | same | Build |
| Trunks and gloveboxes: size by model, then class; trunk reachable within 1.5 m of the boot (rear-engine and van doors handled), not when locked | same | Build (with vehicles) |
| Random loot in unowned vehicles and dumpsters (6 dumpster models) | same lists, as config | Build |
| Trash cans (never emptied in Sandbox: a bug) | emptied on schedule | Build |
| Search another player within 3 m: police, or the target is dead, cuffed or has hands up | same, checked on the server | Build (police and cuffs: Phase 5) |
| Police evidence lockers (30 slots), blood bag storage for EMS | | Later (police, EMS: Phase 5) |
| Confiscate and return a whole inventory | same | Build |
| Stashes untouched for 6 months deleted on start; saves every 5 minutes, batched, on drop and on shutdown | same | Build |

## Staff

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| `/setitem`, `/additem`, `/giveitem` (with metadata), `/takeinv`, `/returninv`, `/clearinv`, `/saveinv`, `/viewinv` (read-only look) | same, audited; also on the player's page in the staff panel | Build |
| `/clearevidence <locker>` (police boss) | | Later (police, Phase 5) |

## Screen (`openv-ui`)

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Player on the left (with the open backpack), the other inventory on the right; weight bars, search, collapse | same layout | Build (improvement 1) |
| Drag, split (Alt), quick move (Ctrl), half (Shift), drop one (right-click while dragging), use (middle-click), amount box | same | Build |
| Right-click menu: Use, Equip, Wear/Remove, Give, Rename, Remove ammo/plates | same | Build |
| Tabs: Q utility (equipment, body), E inventories; "useful controls" help | same | Build |
| Tooltips: weight, durability, metadata, serial | same | Build |
| Injury markers on the body diagram | same | Build (with medical) |
| Settings: durability bars, hotbar location, collapse backpack when crafting, sounds and volume, scale (Sandbox saved them in the browser) | same, saved per player on the server (as the HUD settings) | Build |
| Open, close and drag sounds | our own sounds | Build |

## Crafting

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Benches (7, 31 recipes: Salvage Exchange, recycle exchanges, rep-locked benches) with a prop, ped or zone; public "Tool Bench" schematic tables | benches as config records placed with the builder | Build |
| Each bench has its own crafting inventory (60 slots, 999 weight): ingredients from it, results into it; refused from more than 10 m | same | Build |
| Recipes: ingredients (whole, or fractional by durability), result and amount, time, cash cost, blueprint, cooldown | same; cash paid through the ledger | Build |
| Access: anyone, shared, property, character, job/grade/duty, reputation level | same | Build (job: Phase 5; property: Phase 6) |
| Schematics learned onto a bench: 8 s "Using Schematic"; each lasts 30 days or 50 uses | same | Build |
| Blueprint boxes give a weighted random blueprint | same | Build |
| Queue: one craft at a time per character; queued crafts finish after their time if the bench has room; cancel refunds whole ingredients (not cash) | same, refunds from the server's recipe | Build |
| Crafting panel: search, "craftable only", recipe cards with craftable count, quantity, progress | same | Build |
| Reputation and perks per character | same table | Build (reputation itself: Phase 5 jobs) |

## Belongs to other systems

Weapons, ammo, attachments, skins, armour plates, parachutes, back props, throwables ([Weapons, animations and interaction](/inventory/phase-4/weapons-animations-interaction/)); shops and player
shops ([finance page](/inventory/phase-4/finance/)); money laundering, road-sign stealing, drug states, gang chains (Phase 6); donor vanity items
(improvement 5); food, drink and drunk effects ([Needs and medical](/inventory/phase-4/needs-and-medical/)); clothing items (appearance page).

## Sandbox bugs and security holes not carried over

The client could remove its own items by event, open any named secondary inventory, set its own armour, refund
crafting from its own recipe list, store any ammo count it liked and remove any crafting schematic; cash purchases
didn't take cash; `maxBuy` wasn't checked; drop logs listed no items; trash cans never emptied; clearing a non-player
inventory reopened it to itself. In OpenV every one of these is decided on the server.

## Improvements (owner decided 2026-12-11)

1. **The screen.** `ox_inventory`'s screen is GPL-3.0, so it can't be copied into MIT OpenV. Proposed: Sandbox's
   inventory is the full reference for layout and behaviour (as cortex-pause is for the pause menu), written fresh
   in OpenV's style. **Approved.**
2. **Item pictures.** The 1,119 item images come from `ox_inventory` and other packs with unclear licences.
   Proposed: OpenV ships a plain icon per item category, and owners point item images at their own media (the
   roadmap's CDN-first media and `sync-media` scripts), so servers can use whatever pictures they own. **Owner: leave
   pictures for now**; category icons until it is decided.
3. **Which items ship.** Proposed: Phase 4 seeds the items its own systems use (food, drink, medical, tools,
   containers, clothing, weapons and ammo, crafting materials). Later systems add theirs, and owners edit label,
   weight, stack, durability and price in the Control Plane. **Approved.**
4. **Cash in the inventory.** **Owner: cash is a `money` item, backed by the ledger.** It behaves like any item
   (drag, give, drop, stash, steal), and every move is a ledger transfer between ledger accounts (the character's
   cash, a drop's, a stash's or a trunk's), so it can never be duplicated or lost.
5. **Donor vanity items.** Sandbox sold custom "vanity items" (picture overlays) through Tebex tokens. Proposed:
   leave them out of Phase 4 and decide with the store/donations work. **Approved.**
