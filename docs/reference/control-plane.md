---
title: Control Plane
description: openv-control-plane, the in-game staff panel - opening it, sections and the nodes that show them, the Doctor section and the Config editor.
---

# Control Plane

> **Status:** Phase 3. The panel shell, the **Doctor** section and the **Config** editor (Draft → Validate → Diff →
> Publish → Rollback, one key at a time) are built. Change sets, keyed client deltas, players and sessions, roles,
> taxes, the ledger explorer, the live monitor, correlation search and the 3D builders follow
> ([Feature catalogue](/feature-catalogue/)).

`openv-control-plane` is the in-game staff panel over config records and the kernel's operator tools
(`docs/03-control-plane-and-ui.md` Part B). Its screens are module views rendered inside `openv-ui`
([UI: Module views](/reference/ui/#module-views)); it reaches the kernel only through the SDK.

## Opening it

Press **Home** (the `admin_menu` bind, Sandbox's; players rebind it in Settings → Key Bindings → FiveM). The client
asks the server which sections the player may see (`controlPlane:sections`):

- no sections: a "You have no access" notification, and the panel does not open;
- otherwise the panel opens on the first section. Home again or Escape closes it.

## Sections

Each section is shown only to holders of its node, and **every call a section makes checks the node again on the
server** (the RPC declares the permission in contracts), so a modified client gains nothing.

| Section | Node | Risk tier | What it shows |
| :--- | :--- | :--- | :--- |
| Doctor | `system.diagnostics.doctor.read` | `low` | Every `doctor` check, problems first, with the fix for each |
| Roles | `system.rbac.roles.read` | `low` | Roles and their patterns; any account's roles and personal overrides, and changing them under the RBAC rules |
| Players | `system.players.sessions.read` | `low` | Who is online: server id, name, character, how long; read-only |
| Config | each namespace's own node | per namespace | The [config records](/reference/config/) of every namespace the player may edit |

The `owner` role holds `*`, so it sees every section. To let a role see one, add its node to the role
([Permissions](/reference/permissions/)).

## Doctor

The [`doctor`](/reference/commands/) console command as a screen: the overall status, counts, and one row per
check (status, area, message), failures and warnings first. Selecting a check shows its id, message and **How to
fix**. **Run again** reruns the checks (`controlPlane:doctor`, at most one call a second).

## Players

The [`sessions`](/reference/commands/) console command as a screen (`controlPlane:sessions`). One row per player
online: server id, FiveM name, the character they play (or where they are: connecting, loading in, choosing a
character) and how long they have been on. It updates every 15 seconds; **Refresh** updates it now. Search by name,
character, server id or state id. Selecting a player shows their account, character and state id, when they joined
(UTC), the session id and the session's **correlation id**, which ties together everything that session did in the
logs. Read-only: kicking, banning and the other staff actions come with the staff panel (Phase 4).

## Roles

The [`role` and `perm`](/reference/commands/) console commands as a screen. The right side lists every role on the
server with what it inherits and its patterns. Look someone up by **server id** (while they are online) or
**`account:<id>`** to see and change:

- **Roles:** **Add** or **Remove** each one (`controlPlane:roleSet`).
- **Personal overrides:** each with its end time, who granted it and why. **Remove** asks for a reason. To add one,
  enter a node or `prefix.*` wildcard, choose **Allow** or **Deny**, how long it lasts (30 minutes to 2 weeks, or
  never) and a reason.
- **Check a node:** allowed or denied for that account, and what decided it (a role, a personal override, or nothing).

Seeing the section needs `system.rbac.roles.read`. Every change is then checked by the kernel against **your own**
permissions, exactly as at the console: `system.rbac.roles.assign` for roles, `system.rbac.grants.manage` for
overrides, and you can only give or take away what you hold yourself (refusals are listed in the
[Permissions Reference](/reference/permissions/#granting-personal-overrides)). Every change lands in `config_audit`.
Editing a role's own patterns is not here yet.

## Config

The [config record](/reference/config/) lifecycle as a screen. The section shows when the player holds the node of at
least one namespace, and lists only those namespaces (`economy.taxRules` needs
`economy.ledger.taxes.publish`, for example). Every call acts with the player's own permissions: the kernel checks the namespace's node again.

Config works like a menu, in plain words: **Config › Tax rules › Sales**, then the settings. Opening **Config** in
the staff sidebar lists its areas under it, so an area is one click away; a dot marks areas with open drafts. The
breadcrumb under the title goes back to any step.

1. **Pick an area.** Areas are grouped (Economy, Characters, Server access, World…), each with a plain name and one
   line on what it holds. **Search settings** filters them. An area with open drafts says how many.
2. **Pick an entry**, for areas that hold several (one tax rule each in Tax rules). Each shows its live version or
   `default` (nothing published, the built-in default applies), and `draft` when a draft is open. **Add a new entry**
   starts one that doesn't exist yet. Areas made of one built-in entry (Character rules, Whitelist, Join queue) skip this
   step; areas of named entries, such as Zones, always list them so you can add another.
3. **Change the settings.** The form is generated from the area's schema (its JSON Schema), with field names in words
   (`maxCharacters` → "Max characters"): text, numbers with their limits, On / Off, choices, lists, nested groups,
   optional fields and values that can be unset. A line under the title says where the entry stands and what to do
   next. Each field that differs from what is live is marked with its live value ("was 10"). Shapes the form can't
   draw are edited as JSON; **Edit as JSON** switches the whole value to raw JSON. Leaving with unsaved changes asks
   first.
4. **Save draft** sends the whole value. The server checks it and names the field if it fails (`invalid_payload`).
   Nothing changes for players. **Undo changes** returns to the saved draft; **Discard draft** throws it away.
5. **Review & publish** lists each change (`Rate 10 → 12`). **Publish draft** needs a reason; while it can't be
   pressed, the line under it says why. The area's own checks run, then the new version applies at once.
6. **History** lists every published version with its author, time (UTC) and reason; the live one is marked.
   **Go back to this version** asks for its own reason, then publishes a new version equal to it.

Area names come from contracts: `KERNEL_CONFIG_INFO` for openv-core's namespaces, and the `info` field (`group`,
`label`, `description`) a module gives `defineConfigNamespace`. Without one, the namespace id is shown under
**Other**.

### Zone builder

Zones (**World › Zones**) can be drawn in the game instead of typed. On a zone's page, **Edit in world** shrinks the
panel to a sheet on the right so the world shows, and draws two things around you every frame: your draft in green
(red in height mode) and what is live now in white.

- **In the sheet:** pick the shape (Box, Sphere, Cylinder, Polygon; switching puts a new one at your feet, keeping its
  size) and type its numbers. A blank Bottom or Top means no height limit.
- **Move in the world** hands you the game back, with the keys shown along the bottom of the screen. Aim with the
  camera and press **E** to move the shape to that spot, or to add a polygon point there; **Backspace** removes the
  last point. The other keys are Sandbox's zone creation keys:

| Key | Box | Sphere | Cylinder | Polygon |
| :--- | :--- | :--- | :--- | :--- |
| Arrows (Ctrl: fine) | Move, relative to the camera | Move | Move | Move the last point |
| Scroll | Turn 5° (Ctrl 1°) | Radius | Radius | |
| Shift + Scroll | Length | | | |
| Alt + Scroll | Width | Raise / lower | | |
| H | Height mode: Scroll raises or lowers the band, Alt + Scroll its bottom, Shift + Scroll its top | | Height mode | Height mode |

- **G** flies the camera (Sandbox's freecam): mouse to look, WASD to move, Q / Z up and down, Shift fast, Alt slow.
  Only the camera moves; your character stays where it stood and the world loads around the camera. E then places
  where the flying camera looks, and new shapes start there. **G** again lands the camera back on your character.
  Chat, the pause menu and push-to-talk still work while flying.
- **Tab** brings the cursor back to the sheet (a flying camera stays where it is, so you can type while looking at
  the zone). **Save draft** saves the zone as it is; **Done** returns to the full
  form, where your changes wait to be saved and published like any other.

The builder only edits your unsaved draft: the server checks the zone again when you save and publish it (a polygon
needs three points), and players see nothing until you publish. E, Backspace, Tab, G and H are rebindable
([keybinds](/reference/keybinds/)). A combo zone is drawn but edited in the full form.

### Point builder

Spawn points (**Characters › Spawn points**) have the same **Edit in world** button. The point shows as a small ball
with a post above it and an arrow the way a character will face; the live one is drawn in white.

- **Use my position** puts it where your character stands, facing the way you face. Or type X, Y, Z and Heading.
- **Move in the world**: **E** moves it to where you aim, the arrows nudge it relative to the camera (Ctrl: fine),
  Scroll turns it (5°, Ctrl 1°) and Alt + Scroll raises or lowers it. **G** flies the camera and **Tab** comes back,
  as in the zone builder.

Save, publish and roll back as for any entry; the server checks the record again.

A draft sent from the panel can be at most 32 KB (the RPC payload limit), below the engine's own 65 536-character
limit.

## RPCs

| Name | Direction | Permission | Answers |
| :--- | :--- | :--- | :--- |
| `controlPlane:sections` | client → server | none | the sections the caller may see and their player name |
| `controlPlane:doctor` | client → server | `system.diagnostics.doctor.read` | the doctor report |
| `controlPlane:configNamespaces` | client → server | per namespace | the namespaces the caller may edit: JSON Schema and keys |
| `controlPlane:configRecord` | client → server | the namespace's node | one key: live value, open draft, its changes, history |
| `controlPlane:configDraft` | client → server | the namespace's node | saves the whole value as the key's draft |
| `controlPlane:configPublish` | client → server | the namespace's node | publishes the draft (reason required) |
| `controlPlane:configRollback` | client → server | the namespace's node | publishes a new version equal to an earlier one |
| `controlPlane:configDiscard` | client → server | the namespace's node | throws the open draft away |

Config failures are answered as `{ ok: false, reason, message? }` with the [config failure
reasons](/reference/config/#failure-reasons).
