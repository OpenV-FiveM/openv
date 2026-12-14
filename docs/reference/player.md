---
title: Player Reference
description: "openv-player, starting with the character select scene: scenes as config records, the camera, the waiting spot and how the character screen drives it."
---

# Player Reference

`openv-player` (`framework/resources/[modules]/openv-player`) holds the player systems of Phase 4. It talks to
`openv-core` only through the SDK and draws nothing itself: every screen is `openv-ui`'s. It starts with the character
select scene; appearance, needs, medical, weapons, animations and interaction follow
([Phase 4 inventory](/inventory/phase-4/)).

## Character select scene

Behaviour from the owner's previous server (`sandbox-characters`), rebuilt for OpenV:

1. **Opening view.** On `characters:selecting` the scene asks the server for one scene (`player:selectScene`, picked
   at random from the enabled `player.selectScenes` records, with its `player.selectSpots` places in order). The
   camera holds on the blurred opening view (Sandbox: the sign) for `introMs`, radar off; the character screen says
   "Press any key to continue" and any key skips it. Back from choosing a spawn skips it.
2. **The scene.** It is set up behind a black screen, then faded in. One ped per character stands at the scene's
   places in order, each with its own idle animation or scenario, held exactly on its spot; the remaining places get
   see-through placeholder peds for free slots. The camera drifts between the
   scene's views (`moveMs` to move, `pauseMs` at each view; Sandbox: 8 s and 2 s).
3. **Picking a card.** No card is picked at first. When the player moves to a card, the camera turns to that
   character (a client-side hint from `Characters.focus`); picking "New character" goes back to drifting.
4. **Continue.** After `characters:select` succeeds the server sends `characters:selected`: the chosen character goes
   to the waiting spot (Sandbox's bus stop) with its own camera and the other peds are removed.
5. **The bus stop screen.** The spawn choice is drawn onto the bus stop poster (`screen` in the scene; Sandbox's
   ticket machine in OpenV's look): each offered spawn point with a travel time, and **Back to characters**
   (`characters:deselect`, which builds the scene again). The game cursor points at the poster, as in Sandbox: a ray from the camera through
   the mouse hits the bus stop object nearest the camera (hidden locally, as Sandbox does; the poster still shows the
   page), and where it hits (`left`, `right`, `top`, `bottom`, `curve`) becomes the page's cursor; a click travels. Without the object nearby, the character screen's Spawn At panel is used
   instead, after 6 seconds.
6. **Spawning.** On `characters:spawnAt` the scene waits for the kernel's fade-out, then removes its peds and cameras
   and gives the game camera and radar back. The same happens when `openv-player` stops.

Everything in the scene is local to that player (local peds, a private routing bucket). Until appearance is built the
peds use the default freemode look for the character's gender.

## HUD tools

Sandbox's HUD tools (`sandbox-hud`), values from `player.hudTools`:

- **State ids** (`ids_toggle`, U): the state id of every player within `idsRange` (25 m) floats over them for
  `idsShowMs` (6 s), then U rests for `idsCooldownMs` (10 s). Your own shows too; players the game hides stay
  hidden. The ids come from each player's `characters:active` state.
- **Zoom** (`camera_zoom`, middle mouse): while held, the camera narrows to `zoomFov` (20°) and follows the game
  camera smoothly; aiming drops it. In first person it starts a metre ahead of the character.
- **`/uir`**: resets every screen ([Commands](/reference/commands/#uir-f8-or-chat-players)); the server allows it
  once every `resetCooldownMs` (5 minutes) per account.

## Config

- `player.selectScenes`: one record per scene, in the Control Plane under **Characters › Select scenes**.
- `player.selectSpots`: one record per place a ped stands, under **Characters › Select scene places**. Open a place
  and use **Edit in world** to fly to it and move or turn it; add or remove records to change how many places a
  scene has (at most 8 are used).

- `player.hudTools`: one record, under **HUD › HUD tools**; needs `world.player.hudTools.publish`.

The scene records need `world.player.scenes.publish`. Fields: [Config reference](/reference/config/#playerselectscenes-openv-player).

| RPC | Direction | What |
| :--- | :--- | :--- |
| `player:selectScene` | client → server | one enabled scene, picked by the server; `no_scene` when none is enabled |
| `player:hudTools` | client → server | the HUD tools record, fetched on spawn and each time ids show |
| `player:uiReset` | client → server | `/uir`: allowed, or `cooldown` with the time left |
