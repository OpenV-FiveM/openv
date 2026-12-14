---
title: Keybinds Reference
description: The keys OpenV registers, how modules use them, and how players rebind them.
---

# Keybinds Reference

> **Status:** Phase 2. The registry and the SDK are built; the keys gameplay modules add arrive with them.

Every keybind is declared in `@openv/contracts` with `defineKeybind(id, { key, pad, description })`, like RPC names.
`openv-core` registers it with FiveM as the command `+<id>` (`RegisterKeyMapping`), which is what FiveM saves a
player's rebind under, so **an id never changes**. Players rebind in **Settings → Key Bindings → FiveM**.

Binds only fire while a character is in play (player state `characters:active`). A module can't use an id that isn't
declared (`unknown_name`).

## Keys

| Id | Default | Owner | Use |
| :--- | :--- | :--- | :--- |
| `primary_action` | Right mouse | `openv-core` | Global: confirm, interact (any module may listen) |
| `secondary_action` | G | `openv-core` | Global: the second action of a prompt |
| `cancel_action` | Escape | `openv-core` | Global: cancel a progress or prompt |
| `ui_menu_look` | Left Shift | `openv-ui` | In a menu that allows it, takes the menu back after Shift handed the camera to the game |
| `ui_toggle` | F11 | `openv-ui` | Shows or hides the status HUD (Sandbox's id) |
| `ids_toggle` | U | `openv-player` | Shows the state ids of players nearby for a few seconds (Sandbox's id) |
| `camera_zoom` | Middle mouse | `openv-player` | Zooms the camera while held; aiming drops it (Sandbox: `_zoom`) |
| `admin_menu` | Home | `openv-control-plane` | Opens the Control Plane (Sandbox's id) |
| `builder_place` | E | `openv-control-plane` | Zone builder, moving in the world: add a polygon point, or move the shape, where you aim |
| `builder_undo` | Backspace | `openv-control-plane` | Zone builder: remove the last polygon point |
| `builder_form` | Tab | `openv-control-plane` | Zone builder: take the cursor back to the form |
| `builder_fly` | G | `openv-control-plane` | Zone builder: fly the camera, or land it back on your character |
| `builder_height` | H | `openv-control-plane` | Zone builder: height mode on or off (Z flies down) |
| `example_greet` | K | `openv-example` | Calls `example:greet` (the sample module) |

The three global ids are kept from the owner's previous server, so players' saved rebinds carry over.

## SDK (`@openv/sdk-client`)

| Function | Does |
| :--- | :--- |
| `Keybinds.add(def, down?, up?)` | Claims a bind for this resource; calling again replaces its handlers |
| `Keybinds.on(def, 'down' \| 'up', handler)` | Listens to a bind another resource owns, e.g. `KERNEL_KEYBINDS.cancel` |
| `Keybinds.disable(ids?)` | No ids: every bind; ids: exactly those, replacing the previous list (a progress bar blocking keys) |
| `Keybinds.enable()` | Every bind works again |
| `Keybinds.keyOf(def)` | The player's key as text for prompts ("Press G"), or `null` |

Handlers leave with their resource; a failing handler is logged and the others still run. FiveM can't remove a key
mapping, so a bind stays listed in the settings until the player reconnects.
