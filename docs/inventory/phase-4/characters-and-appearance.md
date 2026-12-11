---
title: Characters and appearance
description: Phase 4 inventory of the character select scene, spawning, logout points, mugshots and appearance (creator, clothing, barber, tattoos, surgery, outfits), from Sandbox's sandbox-characters, sandbox-ped and sandbox-mugshot.
---

# Characters and appearance

**Sandbox read:** `sandbox-characters` and `sandbox-ped` (every file, starting from Framework-V's inventories
`docs/sandbox/sandbox-characters.md` and `sandbox-ped.md`), `sandbox-mugshot` (read 2026-12-11).
**OpenV home:** the character service in `openv-core` (built in Phase 2) and the character screens in `openv-ui`
(Phase 3); `openv-player` adds the scene, appearance, outfits and shops, with its screens drawn by `openv-ui`.

Plan values as on [Chat](/inventory/phase-4/chat/).

## Characters (already built, Phases 2–3)

| Sandbox | OpenV today | Plan |
| :--- | :--- | :--- |
| List, create (first, last, date of birth 18–100, gender), soft delete, 3 characters (staff 100), state ids from 1 | character service and screens, `characters.rules` | Built |
| Spawn choice: last location plus the default spawns; dead on logout → last location only | `characters.spawnPoints` config records, spawn picker | Built |
| Character select AFK kick (warn at 5 min, kick at 10, staff exempt) | built with a countdown | Built |
| Staff `logout`, `logoutsid`, `logoutsource`, `logoutall` | console and panel | Built |
| Saved on logout and drop (health, armour, position) | plus a 2-minute periodic save | Built |

## Character select scene and spawn

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Up to 5 character peds in their saved look standing in a scene (rooftop, lodge or casino, picked at random), each with an idle animation; see-through placeholders for empty slots; a camera moving between 4 viewpoints (8 s move, 2 s pause) | same; scene positions as config records (`characters.scenes`) | Build |
| Before the scene: a blurred camera high over the city, radar off | same | Build |
| On select: the chosen ped walks off to a bus stop and the spawn choice appears | same | Build |
| New character → only "Character Creation" (the creator, then the apartment) | the creator; the apartment spawn | Build; apartment Later (housing, Phase 6) |
| Jailed → prison spawn only; in intensive care → hospital ICU spawn only | `characters:spawnOverride` hook (built) | Later (jail Phase 5; medical this phase) |
| Spawn points added in game (`locations`) | the zone and point builder already makes spawn points | Built |
| Spawn: max health 200; saved health if above 100, else 200 | same | Build |
| Splash "press any key" with the server's message of the day and changelog | | Build (improvement 4) |
| Country of origin asked on create | | Build (improvement 4) |

## Logout points and mugshots

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Logout points: bathroom zones at St Fiacre, Mission Row PD, Sandy Shores, Paleto and Pillbox; logging out there returns to character select | zones as config records, used through interaction | Build (with interaction, this phase) |
| Mugshot: on logout and on leaving the creator, a headshot of the ped is turned into an image and stored on the character (shown on the card and later in the MDT and phone) | same, through `openv-ui` (the only NUI host) | Build |

## Appearance (from `sandbox-ped`)

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Creator on a new character: own routing bucket, at the creator spot; camera views (face, upper, lower, shoes), mouse turn/height/zoom, Q/E rotate, R idle animation | same; creator spot as config | Build |
| Face: three heritage faces, shape and skin mix, eye colour (32), 20 face features, 13 overlays with opacity and colours | same | Build |
| Hair: style, primary and secondary colours, fade overlays per hairstyle (data), 19 custom overlays; beard, eyebrows, chest hair | same, data converted | Build |
| Clothes: shirt, undershirt, arms, vest, pants, shoes, glasses, earrings, watch, bracelet, mask, bag, necklace, hat, badge; drawable and variant; hidden store items (gang chains) never shown | same | Build |
| Ped models: about 500 freemode and story peds, plus per-character whitelisted peds (`/pedwhitelist`, `…view`, `…remove`) | same; the server accepts only listed or whitelisted models | Build |
| Tattoos: 494 in 6 zones, up to 25 | same; the cap checked on the server | Build |
| Undress previews (head, torso, pants, shoes, "hide clothes") | same | Build |
| Shops: 74 clothing stores (14 public with blips), 7 barbers, 5 tattoo parlours, 1 plastic surgeon; prompt "Clothing Store ($price) \| Wardrobe" | zones and blips as config records | Build |
| Prices: creator free, barber $100, clothing $100, tattoos $100, surgery $2,500 | config record; paid from cash through the ledger | Build (with finance) |
| Paying: the client pays, then sends whatever look it likes to save | one server request that charges and saves together, and only accepts changes the shop type allows | Build (server authority) |
| "Save Everything" and "Exit without saving?" confirms; the price in the confirm | same | Build |
| Staff `/ped [type] [state id]` (opens a shop for anyone, free) | same, audited | Build |

## Outfits and clothing items

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Wardrobe (in any clothing shop, or staff `/wardrobe`): wear, overwrite, save current, delete, share as a code (`clothing-12345678`), import from a code | same | Build |
| Vehicle outfits: two per vehicle | | Later (vehicles, this phase) |
| `/m0`, `/h0` take off a mask or hat as an item; `/h1`, `/g1`, `/g0` hat and glasses back on or off | same | Build (items: with inventory) |
| Clothing as items: shirt, pants, shoes, hat, mask, necklace, glasses, watch, bracelet, vest, bag, gloves; "This doesn't fit you" for the other gender; undress menu on the interaction wheel | same | Later (inventory and interaction, this phase) |
| Leaving the creator the first time gives starter items | same | Later (inventory, this phase) |
| Equip sound `outfit_change.ogg` | | Later (sounds, this phase) |
| Starting cash $1,000, blood type, licences on create | | Later (finance, medical, licences) |

## Sandbox bugs not carried over

The menu check that mixed up props and components for hidden store items; "Outfit Added" shown before the save
answered; the necklace remover that removed the mask; the kevlar remover that removed glasses.

## Improvements (owner decided 2026-12-11)

All approved.

1. **Appearance from `sandbox-ped`.** Sandbox also had the paid `sn_appearance`. Proposed: follow `sandbox-ped`'s
   behaviour, as Framework-V did. A paid resource can't ship with OpenV.
2. **Clothing photos.** Sandbox's menus showed pictures from the paid `sn_lib` (15,584 images), which OpenV can't
   ship. Proposed: menus show names and numbers first. Later, a staff tool photographs every item in game and stores
   the pictures on the owner's own server, so nothing paid is used.
3. **Mugshots as files.** Sandbox stored each mugshot as text inside the character record. Proposed: store them as
   image files served to the screens, which keeps the database small and the screens quick.
4. **Country of origin and the message of the day** (waiting since Phase 3). Proposed: add country of origin as an
   optional field on create, and build the splash with the message of the day and changelog as a config record that
   staff edit in the Control Plane.
