---
title: Control Plane
description: openv-control-plane, the in-game staff panel - opening it, sections and the nodes that show them, the Doctor section and the Config editor.
---

# Control Plane

> **Status:** Phase 3. Built: the panel shell and the Doctor, Players, Money, Logs, Roles and Config sections
> (Draft → Validate → Diff → Publish → Rollback, change sets), and the zone and point builders. Entity placements and
> routes follow. How-tos for owners: [The staff panel](/guides/owners/control-plane/) ([Feature catalogue](/feature-catalogue/)).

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
| Roles | `system.rbac.roles.read` | `low` | Every role and what it can do; also shows roles and personal permissions on each player's page in Players |
| Players | `system.players.sessions.read` | `low` | Who is online: server id, name, character, how long; read-only |
| Money | `economy.ledger.accounts.read` | `low` | Every ledger account, its balance and statement; staff corrections |
| Logs | `system.telemetry.events.read` | `low` | Every stored event, searchable, with a live view |
| Config | each namespace's own node | per namespace | The [config records](/reference/config/) of every namespace the player may edit |

The `owner` role holds `*`, so it sees every section. To let a role see one, add its node to the role
([Permissions](/reference/permissions/)).

## Doctor

The [`doctor`](/reference/commands/) console command as a screen: the overall status, counts, and one row per
check, problems first. Each check has a plain name and status (**Good**, **Check**, **Problem**) and its area in words
(`DOCTOR_CHECK_INFO` and `DOCTOR_AREA_LABELS` in contracts, e.g. `ledger.balance` → "Money adds up" under
**Money**). Selecting a check shows what it looks at, **What the server found** (the console's message) and **How to
fix**. **Run again** reruns the checks (`controlPlane:doctor`, at most one call a second). With the
[realtime sidecar](/reference/realtime/#topics) running, the screen also updates by itself when a check changes.

## Players

The [`sessions`](/reference/commands/) console command as a screen (`controlPlane:sessions`). One row per player
online: server id, FiveM name, the character they play (or where they are: connecting, loading in, choosing a
character) and how long they have been on. It updates every 15 seconds, or the moment someone joins, leaves or changes character when the
[realtime sidecar](/reference/realtime/#topics) runs; **Refresh** updates it now. Search by name,
character, server id or state id.

**Click a player** to open their page. The right side shows their **session**: server id, account number,
character and state id, how long they have been on, when they joined (UTC), the session id and the session's
**correlation id**, which ties together everything that session did in the logs. The page has tabs:

- **Overview:** every character on the account (`controlPlane:characters`): name, state id, date of birth, last
  played, the one being played now marked, deleted ones greyed out with the date.
- **Activity**, for staff who hold `system.players.activity.read` (`controlPlane:activity`): a timeline, newest
  first and grouped by day, of what the player did and what happened to them: joining and leaving, characters
  created, spawned and logged out, roles and permissions given, refused requests, bans. Each line has a plain name
  ("Given a role", "Request refused by the server"), who did it when it wasn't them, and its type (**In the city**,
  **Security**, **Settings and permissions**, **Money**), with filters for each type. Click a line for its details and
  correlation id. **Load older** pages back 50 at a time.
- **Permissions**, for staff who also hold `system.rbac.roles.read`:
  - **Roles:** **Give role** or **Take away** each one (`controlPlane:roleSet`).
  - **Personal permissions:** extra permissions or blocks for that person only, each with when it ends, who gave
    it and why. **Remove** asks for a reason. **Add a personal permission** opens the
    [permission picker](#permission-picker), then asks **Give it** or **Block it**, for how long (30 minutes to
    2 weeks, or never) and why.
  - **Can they…?:** **Choose a permission** to see yes or no for that person, and what decided it (one of their
    roles, a personal permission, or nothing).

**Someone who is offline?** opens the same page by account number. Changes are checked by the kernel against
**your own** permissions, exactly as at the `role` and `perm` console commands: `system.rbac.roles.assign` for
roles, `system.rbac.grants.manage` for personal permissions, and you can only give or take away what you hold
yourself (refusals: [Permissions Reference](/reference/permissions/#granting-personal-overrides)). Every change
lands in `config_audit`.

This is the one staff panel: from Phase 4, `openv-admin` adds its tabs and the admin actions (goto, bring,
freeze, spectate, kick, ban…) to this same page.

## Money

The ledger as a screen, for staff holding `economy.ledger.accounts.read` (`controlPlane:moneyAccounts`,
`controlPlane:moneyStatement`). Money only moves through payments, so an account's history always explains its
balance.

- **Accounts:** every account, newest first, with its number, owner in words ("Character 4", "State government",
  "Police (business)"), kind (Bank account, Cash, Business account, Treasury, Held money) and balance. Filter by kind,
  or search by account number or owner (`character:4`, `society:police`). **Load more** pages back 50 at a time.
- **An account:** its balance and details on the right, and its statement: each payment with the time, what it was
  ("Wages · paid by Police (business)"), the amount in or out, and the balance after. Click a payment for the amount
  paid, any tax taken and its tax rule, where the money came from or went (click to open that account), the reason,
  who did it, the payment number and the log reference. Undone payments are tagged.
- **Add money**, **Remove money**, **Set the balance** (`economy.ledger.money.adjust`, critical;
  `controlPlane:moneyAdjust`): an amount in dollars and a reason, with a preview of the new balance. Adding creates
  money (`mint.admin` from the money source), removing destroys it (`sink.admin` to the money drain), and setting
  posts the difference. The owner gets a notification if they are online. Not offered on the money source and drain
  themselves.
- **Undo this payment** (`economy.ledger.transactions.reverse`, critical; `controlPlane:moneyUndo`): asks for a
  reason, then posts a [reversal](/reference/ledger/#reversals) putting every amount back, tax included. Refused if
  the money was already spent, or the payment was already undone or is itself an undo.

The buttons show only to staff holding their node (`controlPlane:sections` returns them as `actions`); the server
checks the node again on every call. Every change is a normal ledger transaction in the `ledger` stream, so it also
shows in [Logs](#logs).

## Logs

Everything the server recorded (the four [telemetry streams](/reference/telemetry/)), newest first, for staff holding
`system.telemetry.events.read` (`controlPlane:events`). It is the live monitor and the correlation search in one
screen.

- **Lines** read like the player Activity: time (UTC), a plain name ("Request refused by the server"), who did it and
  who it was about, and the type. Security lines have a red edge, settings and permissions an amber one. Click a line
  for its details.
- **Filters:** the type buttons (Everything, Money, Settings and permissions, In the city, Security), **Every kind of
  event** (one event by its plain name), and the search box: an account number (`12`), `account:12`,
  `character:12`, or a 26-letter log reference (correlation id). Active filters show as chips; click one to remove
  it, or **Clear all**.
- **From a line:** **Everything from this action** shows every event with the same log reference (one action's whole
  story: the request, what it changed, any tax). **Only account 12** narrows to that player.
- **Watch live** adds new events to the top, highlighted, with the filters still applied. With the
  [realtime sidecar](/reference/realtime/) running, they arrive as they happen (`realtime:ticket`, topic
  `telemetry`); otherwise, or if it drops, the screen reloads and checks every 3 seconds. Security with Watch live on
  is the live monitor.
- **Load older** pages back 50 at a time.

## Roles

Every staff role on the server as a card: its name, which role it builds on, and its permissions by their plain
names (`controlPlane:roles`). Giving someone a role is done from their page on the [Players](#players) tab.

Holders of `system.rbac.roles.publish` also see **Edit roles**, which opens the roles in [Config](#config) with a
form made for them: the name staff see, which role it **builds on** (a list of the other roles), **On** or **Off**,
and its permissions, each marked **Gives** or **Blocks**, added with **Add permissions** (the picker stays open so
you can add several). Draft, publish, history and rollback work as for any config. **Add a new entry** creates a
role. The publish checks are in the [Permissions Reference](/reference/permissions/#roles).

### Permission picker

Wherever a permission is chosen, staff pick it from a searchable list instead of typing a node. Permissions are
grouped by area (Characters, Staff permissions, Money and taxes, …) and show their plain name, what they let someone
do, their risk (**Low risk**, **Affects other players**, **High risk**) and, in small print, the node. Where whole
areas are allowed (roles and personal permissions), each area also offers **Everything in <area>**. Names come from
each permission's `label` and `description` ([Declaring permissions](/guides/modules/declaring-permissions/)).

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
3. **Change the settings.** The form is generated from the area's schema, in plain words: each field shows the name
   and help line its schema gives it (see [field names](/reference/config/#field-names)), choices show their names
   ("Wages", not `payroll.wage`), money is typed in dollars and percentages as percent, times say "minutes", and ids
   such as a treasury account or a role are picked from a list. Fields without a name fall back to the schema name in
   words (`maxCharacters` → "Max characters"). A line under the title says where the entry stands and what to do
   next. Each field that differs from what is live is marked with its live value ("was 8%"). Shapes drawn in the
   world say so and point to **Edit in world**; anything else the form can't draw is edited as JSON. **Advanced:
   JSON** switches the whole value to raw JSON. Leaving with unsaved changes asks first.
   **Tax rules** also show one sentence on what the rule does, e.g. "**5%** of every payment under “Wages” to
   characters goes to **State treasury**".
4. **Save draft** sends the whole value. The server checks it; failures are shown in words, with field names swapped
   for their plain names. Nothing changes for players. **Undo changes** returns to the saved draft; **Discard
   draft** throws it away.
5. **Review & publish** lists each change in words (`Tax rate 8% → 10%`). **Publish draft** needs a reason; while it can't be
   pressed, the line under it says why. The area's own checks run, then the new version applies at once.
6. **History** lists every published version with who published it, the time (UTC) and the reason; the live one is marked.
   **Go back to this version** asks for its own reason, then publishes a new version equal to it.

7. **Publish together** (a change set): when two or more drafts are waiting, the area list offers **Publish
   together**. It lists every open draft you may publish, each with what it changes and an **Open** link; all are
   included at first, and **Included** / **Left out** picks which go. One reason covers them all. Each draft's area
   checks it as if the others were already live (a spawn point inside a zone being moved in the same set is
   checked against the zone's new place), then they publish in one database transaction: all of them go live, or
   none do and the reason says which one stopped it. Between 2 and 20 drafts (`CONFIG_SET_MAX`) per set.
   Each one gets its own version in History with the shared reason, and the same log reference, so
   [Logs](#logs) finds the whole set from any of them.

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
| `controlPlane:configPublishSet` | client → server | each namespace's node | publishes 2–20 drafts together in one transaction, or none (reason required) |
| `controlPlane:configRollback` | client → server | the namespace's node | publishes a new version equal to an earlier one |
| `controlPlane:configDiscard` | client → server | the namespace's node | throws the open draft away |

Config failures are answered as `{ ok: false, reason, message? }` with the [config failure
reasons](/reference/config/#failure-reasons).
