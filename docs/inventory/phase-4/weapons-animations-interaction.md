---
title: Weapons, animations and interaction
description: Phase 4 inventory of weapons (serials, licences, ammo, attachments, recoil, holsters, fire modes), emotes, walk styles and props, and of targeting, proximity interactions, escorting, scenes and vendor peds, from Sandbox.
---

# Weapons, animations and interaction

**Sandbox read:** the weapon parts of Sandbox's `ox_inventory` fork (its `sandbox` bridge: server and client weapons,
attachments, data files), `sandbox-weapons`, `sandbox-animations`, `sandbox-animmenu`, `sandbox-interact`,
`ox_target`, `sandbox-escort`, `sandbox-scenes` and `sandbox-pedinteraction`, read 2026-12-12 (all started by Sandbox's
`config/resources.cfg`; `sandbox-targeting` is in the folder but not started). Framework-V has none of these.
**OpenV home:** `openv-player` (weapons, animations, interaction), with items from `openv-inventory` and every
screen drawn by `openv-ui`.

Sandbox is ported in full and improved as it is built; every tunable on this page is a config record edited in the
Control Plane (owner, 2026-12-11 and 2026-12-12). `ox_inventory` and `ox_target` are GPL/LGPL, so behaviour only.
Plan values as on [Chat](/inventory/phase-4/chat/).

## Weapons

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Weapons are inventory items; equipping draws, using again holsters; ammo and clip saved on the item | same | Build |
| Serial numbers `SA-<hash>-<sequence>` given on purchase and recorded with owner and time; scratched serials for black-market guns; company-owned guns | same, in an `openv-player` weapons register | Build (police lookups: Phase 5) |
| Buying a gun needs an active weapons licence | same | Build (licences: Phase 5; until then a config toggle) |
| Ammo items per type (pistol 30, SMG 60, rifle, shotgun, stun gun 12, police variants); "Wrong Ammo Type" | same | Build |
| Attachments as items (scopes, suppressors, grips, magazines, flashlights, skins) fitted from the inventory, "This Does Not Fit On This Weapon"; removed back to items | same, checked on the server | Build |
| Guns on your back or hip when not drawn (prop positions per weapon) | same | Build |
| Holster animations: one hand, two hands, police holster; firing blocked while drawing | same | Build |
| Recoil per weapon group (pistol 1.15 … rifle 1.55) with overrides (revolver, .50 at 4.0) | same, as config | Build |
| Melee damage modifiers (fists 0.32, bats 0.5, knuckles 0.6, …) | same, as config | Build |
| Fire modes (cycle where the gun has them) | same | Build |
| Weapons that expire after a set time (durability) are unequipped | same as item durability | Build |
| Throwables (grenades, flashbangs with screen flash and sound, smoke) | same | Build |
| Stun gun | same | Build (police use: Phase 5) |
| Armour items add armour up to 60, once every 5 minutes; the plate carrier sits in the armour slot ([Inventory](/inventory/phase-4/inventory/)) | same, set by the server | Build |
| Parachutes in their slot: equip or remove only when not falling ("Equipping Parachute"), shown as a buff | same | Build |
| Weapon damage feeds the medical system's damage types | same ([Needs and medical](/inventory/phase-4/needs-and-medical/)) | Build |
| Evidence from guns (casings, bullet serials) | | Later (evidence, Phase 5) |
| The client saved its own ammo count | the server tracks shots and checks the count | Build (security fix) |

## Animations and emotes

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Emote menu (`F4`, `/emotes`) with categories, search and preview pictures; about 4,000 emotes and dances | OpenV's own menu in `openv-ui`; an emote list OpenV builds itself | Build (improvement 1) |
| `/e <name>`; cancel with `X` | same | Build |
| Emote binds (`/emotebinds`): emotes on keys | same, saved per character on the server | Build |
| Shared emotes (30: hugs, handshakes, …): ask a nearby player, they accept | same, both confirm | Build |
| Prop emotes (58: phone, coffee, umbrella, …) | same | Build |
| Placed emotes (play an emote at a spot you choose) | same | Build |
| Walk styles (`/walks`, about 60) and facial expressions (`/face`, 24), saved | same, saved per character | Build |
| Hands up (`X`), pointing (`B`), ragdoll | same | Build |
| Sit on chairs, benches and stools by targeting them (144 models) | same | Build |
| Item animations: camp chair, bean bag, binoculars, camera, dice roll | same | Build |
| `/selfie` | same | Build |
| Emotes blocked while dead, cuffed or in some vehicles | same | Build |

## Interaction

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Targeting ("third eye", `ox_target`): hold a key, look at an object, ped, vehicle, player or zone, pick an option | OpenV's own targeting in `openv-player`, options drawn by `openv-ui` | Build |
| Proximity interactions (`sandbox-interact`): a prompt appears near a point, entity, model or bone; press to act; global options for vehicles and players | same, one SDK for both styles | Build (improvement 2) |
| Options shown only to the right job or grade | same, from RBAC | Build |
| Escort (`K`) someone who is dead or cuffed within 1.5 m (5 m in a vehicle, 15 m swimming); put them in or take them out of a vehicle; put in and pull out of a trunk | same, checked on the server | Build |
| Scenes (`/scene`): 3D text with font, size, colour and background left in the world for 1–24 hours (seen within 7.5 m); edit and delete your own; staff scenes that never expire (`/scenestaff`) | same; scenes stored by the server | Build |
| Vendor peds: walk up, buy from a ped's stock (restocked over time) | same, prices through the ledger ([Finance and shops](/inventory/phase-4/finance/)) | Build |

## Sandbox bugs and security holes not carried over

Ammo counts saved by the client; escort and trunk checks done partly on the client; scenes with no limit per player.

## Improvements (owner decided 2026-12-12)

All approved.

1. **Emote list.** Sandbox's menu ships about 4,000 emotes in the dpemotes/rpemotes format (GPL-3.0). **Owner: use
   them, game facts only.** The file is never copied: only GTA's own animation names (dictionary and clip) are taken
   from it, and OpenV writes its own records with its own names, categories and settings, so all of them come across.
   Owners add more in the Control Plane.
2. **One interaction system.** Sandbox ran two (the "third eye" target and proximity prompts). One OpenV system with
   both styles, so every resource registers an option once and the player picks the style in settings. **Approved.**
3. **Scene limits.** At most 5 live scenes per player (a config value), so the world isn't flooded. **Approved.**
