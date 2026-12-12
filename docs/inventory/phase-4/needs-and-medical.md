---
title: Needs and medical
description: Phase 4 inventory of hunger, thirst, stress, drunkenness, oxygen and buffs, and of damage, limbs, bleeding and blood, death, respawn and the hospital, from Sandbox's sandbox-status and sandbox-damage.
---

# Needs and medical

**Sandbox read:** `sandbox-status` (all of it: statuses, stress, drunk, oxygen, items) and `sandbox-damage` (server in
full; shared limbs, weapons, blood and hospital config; client death flow), plus the medical items in
`sandbox-police/server/ems/items.lua`, read 2026-12-11. There is no Framework-V inventory for these.
**OpenV home:** `openv-player` (needs, buffs, damage, death, hospital), values drawn by the HUD
([HUD and settings](/inventory/phase-4/hud-and-settings/)), bills through `openv-finance`.

Sandbox is ported in full and improved as it is built (owner, 2026-12-11). Every value on this page that an owner
could want to change (rates, thresholds, prices, timers, zones, item effects) is a config record edited in the Control
Plane (the in-game creator menu), never a constant in code (owner, 2026-12-12). Plan values as on
[Chat](/inventory/phase-4/chat/).

## Needs

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Hunger and thirst, 0–100, start full; each drops 1 every 100 s, starting 5 minutes after spawning | same, counted by the server, as config | Build |
| Thirst at 25 or less: no sprinting, light camera shake; at 0: harder shakes, a 20 % chance to ragdoll, small damage | same | Build |
| Hunger at 25 or less: 10 damage a tick; at 10 or less: 1 damage a tick down to near death, then a blue flash; "kill player" was never written | same, and starving ends in being downed | Build |
| Food and drink items restore hunger and thirst | item use from the inventory | Build |
| Stress, 0–100: rises from robberies, house robbing, hunting and police work; at 40+ the screen blurs, more often and longer per quarter | same; stress sources added by each system as it is built | Build |
| Stress relief places (gym, workout, yoga, meditation, observatory, art gallery) with blips: stand in the zone and press the action key, stress falls over time (× 1.5–3 per place) | relief zones as config records placed with the builder | Build |
| Stress "ticks" buff (stress that wears off later) | same | Build |
| Drunk, 0–100, from 17 alcohol items (wine bottle pours 4 glasses): over 30 the camera sways, then drunk walking styles | same | Build |
| Oxygen under water (drains 1.3 a second); scuba tank buff | same | Build |
| Buffs on the HUD: armour, heal ticks, speed, progress speed (coffee), weakness, oxygen tank, god mode | same, registered by each system | Build |
| Staff `addstate`, `addstatetarget` | same, audited | Build |
| Hunger, thirst and stress were changed by the client | the server owns every value; the client only shows them | Build (security fix) |

## Damage and injuries

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Each hit is recorded on a body part (head, neck, spine, upper and lower body, arms, hands, fingers, legs, feet) with its damage type (small, medium or high calibre, shotgun, cut, blunt, burn) | same | Build |
| Wound states (irritated → unbearably painful) slow walking (98 % → 92 %) | same | Build |
| Bleeding: per damage type (small bullet 2.5 %/min … large 6 %), times the body part (neck × 3, head × 2 … finger × 0.2); four bleeding states; blood drops on the floor every 30 s | same, as config; blood drops wait for evidence (Phase 5) | Build |
| Blood level and type (8 types, real-world spread, compatibility table); low blood gives four hypovolaemia stages, the last one fatal | same | Build |
| Fractures after 5 hits on a limb (8 on legs); a broken leg may give way when running (5 %, 8 s apart) | same | Build |
| Tourniquet (stops a limb bleeding, wears off after 5 minutes), splint (30 minutes), saline (+15 % blood), blood bags by type (+25 %) | same | Build |
| Self-care items: bandage (+10 and slows bleeding), first aid, gauze, IFAK, medical kit, morphine, oxy (heal over time) | same | Build |
| Police IFAK (police only) | | Later (police, Phase 5) |
| Injury details for yourself and for a medic examining you | same, in `openv-ui` | Build |
| The client reported its own damage, limbs and bleeding | the server records hits from the game's damage events and checks them | Build (security fix) |

## Death and respawn

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Two states: knocked out (falls, fists, animals, some blunt weapons) and downed; a violent weapon used on someone knocked out downs them | same weapon table as config | Build |
| Death screen with a timer: knocked out 1 minute; downed 5 minutes (3 for on-duty police and EMS) | same, timed by the server | Build |
| After the timer, hold the key to get up (knocked out) or respawn at the hospital (10 s) | same | Build |
| Dead state saved across a relog | same | Build |
| Staff `heal`, `healrange`, `god`, `die` | same, audited; god mode also in the staff panel | Build |

## Hospital

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Hospitals with beds: Pillbox, Mt Zonah, St Fiacre, the prison infirmary; general ward, surgery, morgue | hospitals and beds as config records | Build |
| Check in and be treated in a bed: $150 when no EMS is on duty, $850 when EMS is on; the bill split half to EMS and half to the government | same, through the ledger | Build (improvement 1) |
| Respawn puts you in a bed and bills the same | same | Build |
| ICU: EMS send a patient there; items held and given back at the desk | same | Later (EMS, Phase 5) |
| Hidden doctor: revive someone you are escorting for 20 MALD crypto; first aid and IFAK sold for crypto | same, with crypto from finance | Later (crime, Phase 6) |
| EMS jobs, revive by medics, fire department | | Later (Phase 5) |

## Sandbox bugs and security holes not carried over

Needs and damage changed by the client; starving that never killed; a hospital bill that cost more when medics were
on duty while the doctors were the ones charging it (see improvement 1).

## Improvements (owner decided 2026-12-12)

All approved.

1. **Hospital price.** Sandbox charged $150 to check in when no EMS was on duty and $850 when EMS was on, to push
   players to call a medic. Proposed: keep both prices as config, and when EMS is on duty the check-in desk calls
   them first and only treats automatically if nobody answers within a set time. **Approved**, with both prices and
   the wait editable in the Control Plane.
2. **Losing items on respawn.** Sandbox kept everything on a hospital respawn. Proposed: a config toggle (off by
   default) to drop chosen items (for example cash and illegal items) on respawn, for owners who want it.
   **Approved: an option, off by default.**
3. **Needs while offline.** Proposed: hunger and thirst don't fall while logged out (as Sandbox), and a new character
   starts full. **Approved.**
