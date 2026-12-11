---
title: Zones and spawn points
description: Draw a zone or place a spawn point in the game world, then publish it for every player.
sidebar:
  order: 4
---

# Zones and spawn points

A **zone** is a named area of the map (a garage, a hospital, a no-go area) that other systems check players
against. A **spawn point** is a place characters can choose to start at. Both can be drawn in game.

You need `world.spatial.zones.publish` for zones and `players.characters.spawns.publish` for spawn points.

## Draw a zone

1. Go where the zone should be. Open **Config › World › Zones** and pick a zone, or **Add a new entry** and give it a
   name (lowercase, like `pillbox_garage`).
2. Press **Edit in world**. The panel shrinks to the right so you can see the world. Your draft is drawn in green;
   what is live now is drawn in white.
3. Pick a shape: **Box**, **Sphere**, **Cylinder** or **Polygon**. A new shape starts at your feet.
4. Press **Move in the world**. The keys are shown along the bottom of the screen:
   - **E** moves the shape to where you aim (for a polygon, adds a corner there; **Backspace** removes the last).
   - **Arrows** move it; hold **Ctrl** for small steps.
   - **Scroll** turns a box or sizes a sphere or cylinder. **Shift + Scroll** and **Alt + Scroll** change the length
     and width.
   - **H** switches to height mode, to set how high and low the zone reaches.
   - **G** flies the camera so you can see from above; **G** again comes back to your character.
   - **Tab** brings the cursor back to the panel.
5. Press **Save draft**, then **Done**.
6. Publish it from **Review & publish** with a reason. Every player has the new zone straight away, with no
   restart.

A polygon needs at least three corners. If anything is wrong, the server says so when you save.

## Place a spawn point

1. Stand where characters should appear, facing the way they should face.
2. Open **Config › Characters › Spawn points**, pick one or **Add a new entry**, and press **Edit in world**.
3. Press **Use my position**. Or press **Move in the world** and use **E** to place it where you aim, the arrows to
   nudge it, and **Scroll** to turn it. The arrow shows the way characters will face.
4. **Save draft**, then publish it with a reason.

## Move a zone and its spawn points at once

Save each one as a draft, then use **Publish together** on the Config page so they go live at the same moment
([Changing settings](/guides/owners/changing-settings/#publish-several-together)).

## Undo it

Open the entry's **History** and press **Go back to this version** on the last good one. Players get the old shape
back at once.

All the keys, and how to rebind them: [Control Plane Reference](/reference/control-plane/#zone-builder).
