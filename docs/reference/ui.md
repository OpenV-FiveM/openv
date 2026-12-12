---
title: UI Reference
description: openv-ui, the only NUI host - views and the focus stack, notifications, confirm dialogs, the design tokens and the dev preview.
---

# UI Reference

`openv-ui` (`resources/[ui]/openv-ui`) is the only resource with a NUI page: the only `ui_page`, and the only code
calling `SetNuiFocus`, `SetNuiFocusKeepInput`, `SendNUIMessage` and `RegisterNuiCallback`, and the only one drawing a
page onto a world object (`CreateDui`, `SendDuiMessage`); `pnpm check` and the build refuse them anywhere else. Every other resource reaches the page through `Ui` in the SDK. The page is never a
trust boundary: anything a screen asks for becomes an RPC the server validates. Design: `docs/03` Part A.

## Views and focus

A view is declared in `@openv/contracts` with `defineView(id, { owner, focus, keepGameInput, layer, closable })`:

| Field | Values |
| :--- | :--- |
| `focus` | `none` (no cursor), `cursor`, `cursor+keyboard` (the page takes keys) |
| `keepGameInput` | the game still gets keyboard input while it is open |
| `layer` | `hud` < `panel` < `modal` < `system` |
| `closable` | Escape closes it |

Open views are ordered by layer, then open order. The cursor shows while any view wants focus; the game keeps
input **only if every** focusing view asks for it, so one modal never leaks keys to the game. Escape closes the
top-most closable view only. One file calls the focus natives, after every open and close; while a view wants the cursor it takes focus back if something outside (the loading screen shutting down) drops it.

**Cleanup.** A resource's views close when it stops (or restarts: the SDK's `uiHello` token tells the new instance
from the old one). When `openv-ui` stops it releases focus first. Logging out (`characters:selecting`) closes every
view except `system` ones. `Ui.reset()` closes everything and clears notifications (Sandbox's UI reset).

**Sounds** (Sandbox's, the game's `HUD_FRONTEND_DEFAULT_SOUNDSET`): confirm, input and list dialogs play `SELECT`
when answered and `BACK` when closed without an answer; settings menus play `SELECT` for a button or submenu and
`CANCEL` for going back. openv-ui's client plays them; nothing else needs to.

Views today: `ui:characters` (`cursor+keyboard`, `system`, not closable), `ui:confirm` and `ui:input` (`cursor+keyboard`, `modal`, closable), `ui:list` and `ui:menu` (`cursor+keyboard`,
`panel`, closable).

## Module views

Another resource shows its own screens as **module views** (docs/03 §A.2): one page, one bundle.

1. Declare the view in `@openv/contracts` with `defineView(id, { owner: '<your resource>', focus, keepGameInput,
   layer, closable })`.
2. Set `views: true` in `resource.config.ts` and write `ui/views.tsx` exporting `views`, an object from view id
   to a React component. `pnpm build` compiles every such file into `openv-ui`'s page (rebuild `openv-ui` after
   changing them). Components import React, `lucide-react` and `@openv/ui-kit` (`Button`, `KeyHints`, `Select`,
   `Confirm`, `ICONS`, and the `ModuleViewProps` type), never the kernel.
3. Open it from your client: `const view = Ui.open(def, props, { onRequest, onClose })`.

A component receives `{ props, request(name, payload), onMessage(handler), close() }`. `request` reaches your
`onRequest` (answer with plain data; ask the server for anything that matters, since the page is player input);
`view.push(type, payload)` reaches `onMessage`. `view.suspend(true)` keeps the view on screen but gives the game the
cursor and keys back (the Control Plane's zone builder uses it); `view.suspend(false)` takes them again, from one of
your keybinds, since the page has no keyboard while suspended. Only the owning resource may open, message, suspend or
close its views, and they close when it stops. Props are at most 64 KB of JSON.

## Notifications

Sandbox's notifications. `Ui.notify(options)` on the client, `Ui.notify(source, options)` on the server (event
`ui:notify`):

| Option | Rules |
| :--- | :--- |
| `type` | `success`, `warn`, `error`, `info`, `standard` (colour and default icon) |
| `message` | 1–256 characters |
| `title` | optional, 1–48 characters, shown above the message; without one the type's heading shows (`Success`, `Warning`, `Error`, `Info`, `Notice`) |
| `duration` | 500–60 000 ms; default 2 500 (Sandbox's) |
| `id` | optional `[a-z0-9:_-]{1,64}`: **persistent** (Sandbox `Persistent`): stays until `notifyRemove(id)`; the same id replaces it |
| `icon` | optional: `bank`, `cash`, `check`, `alert`, `info`, `x`, `drop`, `food`, `heart`, `shield`, `car`, `phone`, `key`, `clock`, `briefcase` |

Newest at the bottom of a stack in the top right; past six, the oldest timed one goes. Options that fail the
contract are refused (client: `notify` returns false and logs; server: the kernel refuses the event).
`notifyClear` removes all.

## Confirm

Sandbox's `Confirm:Show`. `await Ui.confirm({ title, description?, accept?, deny? })` (labels default `Yes` / `No`)
resolves `true` only when the player accepts; declining, Escape, logout or the caller stopping resolve `false`.
From the server, `Ui.confirm(source, options)` returns `Result<boolean>` (RPC `ui:confirm`, 2 minute timeout).

| Field | Rules |
| :--- | :--- |
| `title` | 1–64 characters |
| `description` | up to 512 characters |
| `accept`, `deny` | 1–24 characters |

## Action prompt and info overlay

Sandbox's action prompt: `Ui.actionShow(id, message)` shows one prompt at a time at the bottom centre (a new one
replaces it). In the message, `{keybind}<bind id>{/keybind}` becomes a key cap with the player's current key for that
bind ([Keybinds](/reference/keybinds/); `Unknown` if it has none) and `{key}X{/key}` a key cap with X; the rest is
plain text (never HTML). Up to 160 characters. `Ui.actionHide(id)` hides it only if `id` is the one showing;
`actionHideAll()` hides any.

```ts
Ui.actionShow('carwash:use', '{keybind}primary_action{/keybind} Use car wash');
```

Sandbox's info overlay: `Ui.infoShow(title, description?)` (title 1–64, description up to 600 characters, line breaks
kept) shows a panel on the left without the cursor; `infoClose()`, `infoIsOpen()`.

Both are hidden when the resource that showed them stops, on logout (the prompt) and on `Ui.reset()`.

## Input dialog

Sandbox's `Input:Show`. `await Ui.input({ title, label?, fields, submit?, cancel? })` resolves with the answers by
field id, or `null` when cancelled, closed or the caller stops. Up to 8 fields:

| Field option | Rules |
| :--- | :--- |
| `id` | `[a-z][a-zA-Z0-9_]{0,31}` |
| `type` | `text`, `number`, `multiline`, `select` (an in-page list, never a native popup) |
| `label`, `placeholder` | optional |
| `value` | starting value |
| `disabled` | shown, not editable: the answer is always the starting value |
| `required` | an empty answer is refused |
| `min`, `max`, `decimals` | number fields: inclusive bounds; whole numbers unless `decimals` |
| `maxLength` | text (default 255) and multiline (default 1 000) |
| `options` | select: 1–50 `{ value, label }` |

Answers are numbers for `number` fields and strings otherwise (`''` when an optional field is left empty). The
page shows problems as you type, and `openv-ui` checks the answers against the fields again before the caller sees
them (an answer that breaks a rule resolves `null`). They are still player input: a server handler validates them
again.

## List menu

Sandbox's `ListMenu:Show`. `await Ui.listMenu(menus)` takes menus by id, opens `main`, and resolves with the chosen
item's `value`, or `null` when closed. Items: `label`, `description?`, `icon?` (the notification icons),
`disabled?`, and either `value` (chooses) or `submenu` (opens that menu; a back arrow and Backspace return). Arrow
keys move, Enter chooses, Escape closes. Only an enabled item's value counts. At most 50 items per menu.

## Settings menu

Sandbox's `sandbox-menu`: a builder for menus whose items change things as the player uses them (vehicle
customs, clothing, staff tools).

```ts
const extras = Ui.menu('extras', 'Extras');
extras.checkbox('Roof rack', { checked: false }, (on) => setRack(on));
extras.back('Back');

const menu = Ui.menu('customs', 'Customs', { onClose: () => restore() }, { canLoseFocus: true });
menu.slider('Tint', { min: 0, max: 100, step: 5, value: 40 }, (v) => preview(v));
const repair = menu.advanced('Repair', { secondary: '$250' }, () => repairVehicle());
menu.submenu('Extras', extras);
menu.show();
menu.update(repair, { secondary: '$300' }); // shown at once while open
```

| Item | Options | Callback hears |
| :--- | :--- | :--- |
| `button(label, { tone?, disabled? }, onSelect)` | `tone`: `success`, `danger` | — |
| `advanced(label, { secondary }, onSelect)` | a second label on the right (a price) | — |
| `checkbox(label, { checked }, onChange)` | | `boolean` |
| `slider(label, { min, max, step?, value }, onChange)` | applied with the check mark, like Sandbox | `number` (snapped to `step`) |
| `ticker(label, { min, max, value, choices? }, onChange)` | arrows wrap around; `choices[value - min]` names a value | `number` |
| `colorPicker({ value: { r, g, b } }, onChange)` | in-page red/green/blue, applied with the check mark | `{ r, g, b }` |
| `colorList({ label?, colors: [{ label, hex }], value }, onChange)` | swatches | the colour's index |
| `input(label, { maxLength, value? }, onChange)` | every change is sent, like Sandbox | `string` |
| `number(label, { min?, max?, value? }, onChange)` | | `number` |
| `select(label, { options: [{ value, label }], value }, onChange)` | in-page list | the option's `value` |
| `text(text, style?)` | `heading`, `large`, `center`, `pad`; plain text, never HTML | — |
| `submenu(label, menu)` | opens another `UiMenu` (its `onOpen` runs) | — |
| `back(label, {}, onSelect?)` | returns to the previous menu | — |

Every item takes `disabled`. Item ids are `<menu id>-item<n>` (Sandbox's), returned by each add. `show()` sends the
menu and every submenu it reaches (up to 20 menus of 100 items) and replaces any open menu; `close()` closes it.
`handlers.onOpen(back)` runs when the player enters that menu, `onClose` for every menu in the tree when it closes
(Escape, `close()`, a new menu, logout, the resource stopping). `update(itemId, patch)` and `remove(itemId)` change
the open menu at once; only the resource that opened a menu can change or close it.

`openv-ui` checks every value against its item before the callback runs (in range, an existing option, a whole
number where needed, not disabled), and keeps the item's current value. It is still player input: anything that
costs money or changes saved state is validated on the server.

**Look around** (Sandbox's `canFocusBeLost`): with `{ canLoseFocus: true }`, releasing Shift in the menu hands mouse
and keyboard back to the game while the menu stays on screen (dimmed); the `ui_menu_look` bind (Left Shift by
default, [Keybinds](/reference/keybinds/)) takes the menu back.

## Character screen

The `ui:characters` view (`system` layer, not closable) is Sandbox's character select over the
[character service](/reference/characters/). It opens when the server sends `characters:selecting` (joining, or after
logout), or when `openv-ui` starts while no character is being played, and closes once the character spawns.

- **Opening view:** while the select scene shows its opening view, the page shows "Press any key to continue"; any key
  or click skips it (`Ui.selectIntro`, below).
- **Choose:** slim cards along the bottom over the select scene, one per character (state id, name, date of birth,
  gender, when last played), and a "New character" slot while slots are free (`characters.rules` `maxCharacters`).
  No card is picked at first; moving to one turns the scene's camera to that character (`Characters.focus`).
  Continue asks the server for that character's spawn points (`characters:select`); "Last Location" is among them
  when the rules allow it.
- **Spawn:** the character waits at the bus stop and the spawn screen is drawn onto the bus stop poster (below); the
  page steps aside and the game takes the mouse. Until it appears the page says "Heading to the bus stop…"; if it
  hasn't appeared after 6 seconds (no scene, or no such object nearby) the page shows a Spawn At panel instead: pick a point, then Play (or double-click, or Enter); Back or Esc returns. The
  server checks the spawn point either way.
- **Create:** first and last name, date of birth (day, an in-page month list, year) and gender. The server applies the
  name pattern and the age rules and answers why it refuses.
- **Delete:** asks first. A deleted character's state id is never reused.
- **Idle warning:** `characters:afkWarning` shows a countdown before the AFK kick.
- **Keys:** ← → move between cards, Enter continues (or creates), Delete deletes.

Every action is a character RPC from the player's client; the page never decides anything itself. The 3D scene is
`openv-player`'s ([Player](/reference/player/)).

### Pages in the world

`Ui.screen.open({ screen, model, texture, width, height, from, speed, fadeMs })` draws one of `openv-ui`'s own pages onto a
world object: the page is loaded as `index.html#screen=<name>` in its own browser (a DUI) and replaces `texture` on
`model`. One at a time; the caller moves its cursor with `Ui.screen.pointer(x, y)` (page pixels),
`Ui.screen.button(down)` and `Ui.screen.scroll(delta)`, and closes it with `Ui.screen.close()` (also when the caller
stops). Its requests go to the same handlers as the main page. The only page so far is `spawn`: Sandbox's bus stop
ticket machine, in OpenV's look, listing each offered spawn point with a travel time from `from` at `speed` metres per
second, and a Back button (`characters:deselect`), which first fades to black over `fadeMs`.

`Ui.selectIntro(active, onSkip)` tells the character screen the opening view is showing; any key or click calls
`onSkip`.

## Progress

Sandbox's progress actions: a bar at the bottom centre while the player does something.

```ts
// client: a local action
const result = await Ui.progress({ label: 'Repairing engine', duration: 8000, controls: { movement: true } });
// server: an action the server can trust
const done = await Ui.progress(source, { label: 'Picking lock', duration: 6000 });
```

| Option | Rules |
| :--- | :--- |
| `label` | 1–64 characters |
| `duration` | 100–600 000 ms |
| `name` | optional id, read back with `progressCurrent()` (Sandbox's `CurrentAction`) |
| `canCancel` | default `true`: releasing the cancel key (`cancel_action`, Escape) cancels, and Escape doesn't open the pause menu |
| `useWhileDead` | default `false`: dying cancels it, and it can't start while dead |
| `disarm` | default `true`: holsters the weapon |
| `vehicle` | the player must be in a vehicle; leaving it fails the action |
| `controls` | `movement`, `carMovement`, `mouse`, `combat`: Sandbox's control groups, disabled while it runs |
| `animation` | `{ dict, clip, flags? }` (restarted if interrupted) or `{ scenario }` (not in a vehicle) |
| `props` | up to 2 `{ model, bone?, offset?, rotation? }` held on a ped bone (default 60309); created networked, so a `strict` routing bucket refuses them |
| `ignoreModifier` | the speed modifier (below) doesn't change this action |

It ends `done`, `cancel` (cancel key, death, logout, the starting resource stopping, `Ui.reset()`) or `fail`
(left the vehicle, or another action is already running: "Already Doing An Action"). `progressCancel(force?)`
(cancelable ones only unless forced), `progressFail()` and `progressFinish()` end it from code. The client SDK also
takes `{ onStart, onTick, tickRate? }` callbacks (Sandbox's start and tick events).

**Server-started** (`ui:progress`): `Ui.progress(source, options)` returns `done` only when the player's game
reports it finished **and** the full duration has passed on the server's clock; a report that comes early returns
`fail` and is recorded as `ui:progressRejected` (`security_telemetry`). A client-started action is UX only:
anything that matters is started from the server or checked with a timed action ([RPC](/reference/rpc/)).

**Speed modifier** (Sandbox's `Progress:Modifier`): `Ui.progressModifier(percent, ms)` makes client-started actions
take `percent` (10–1000) of their duration for `ms` (1 s to 1 hour) and shows the `prog_mod` buff while it lasts.
One at a time: it returns `false` while one runs. It never changes a server-started action, whose time the server
checks on its own clock. Logging out ends it.

## Status HUD

Sandbox's Default status layout, in OpenV's look, sized as Sandbox's (they grow with the screen's resolution):
armour (five parts, only above 0) and health bars with their numbers, then a row of statuses and running buffs, each
an icon beside a thin upright bar (a buff with a label shows the label). The block sits on the minimap's bottom edge:
right of the minimap while the radar shows, at its left edge otherwise (Sandbox's `GetMinimapAnchor`, from the
screen's aspect ratio and safe zone). Health is the game's health minus 100, as Sandbox; red and blinking under 10 %. It shows while a character is in play and hides while
the pause menu is open; `ui_toggle` (F11, [Keybinds](/reference/keybinds/)) hides and shows it. Health and armour are
read every 200 ms. Other layouts (center, condensed, minimap; bars or numbers) and the player's HUD settings come
with the player settings.

### Location, compass and minimap

Sandbox's location every 200 ms, in a panel over the bars: the street ("A x B" with a cross street), the zone's name,
the game clock, the direction faced (N, NE, …) and, with a waypoint set, its distance in miles (updated every 100 ms).
In a vehicle a compass tape shows at the top centre: the 120° ahead, the bearing below it and the waypoint marked on
it. The radar shows in a vehicle; on foot it shows only with a phone or GPS item, which
come later ([Sandbox parity](/sandbox-parity/)). On each spawn the minimap is placed bottom left with Sandbox's
component positions, at radar zoom 1200, north blip hidden. `openv-ui` streams Sandbox's minimap tiles and scaleforms
(`stream/`, as in github.com/AutLaaw/sandbox-fivem; `int3232302352.gfx` is a `SCALEFORM_DLC_FILE` data file; licence
unknown, not MIT: `licenses/NOTICE-minimap.txt`). Street or area names and anchoring options come with the player settings.

### Statuses

`Hud.setStatus(status)` (Sandbox's `Hud:RegisterStatus`) adds a status, or replaces the one of that name this resource
added; `Hud.statusValue(name, value)` changes its value; `Hud.removeStatus(name)` removes it. A name belongs to the
resource that added it.

| Field | Rules |
| :--- | :--- |
| `name` | `[a-z][a-z0-9_-]{0,31}` |
| `value`, `max` | the bar is `value / max` full; the number shown is `value` rounded; `max` above 0 |
| `icon` | `heart`, `shield`, `food`, `drink`, `brain`, `wind`, `radio`, `timer`, `hourglass`, `coffee`, `cigarette`, `stethoscope`, `dumbbell`, `muscle`, `pulse`, `zap`, `pill`, `skull`, `mic` |
| `color` | `#rrggbb`, the bar's colour |
| `flash` | blinks at 10 % or less |
| `order` | lower first; 999 when omitted |
| `hideZero`, `hideHigh` | hidden at 0, or at 90 % or more |
| `visibleWhileDead` | statuses hide while dead unless set |
| `inverted` | high is bad (stress): never blinks when low |

```ts
Hud.setStatus({ name: 'hunger', value: 100, max: 100, icon: 'food', color: '#f2a72e', flash: true, order: 1 });
Hud.statusValue('hunger', 42);
```

### Buffs

`Hud.defineBuff({ id, icon, color, type })` (Sandbox's `Buffs:RegisterBuff`) defines a buff; any resource may then
show it with `Hud.applyBuff({ id, value?, label?, max?, unique? })`:

| Type | Ring |
| :--- | :--- |
| `timed` | counts down `value` seconds (drawn against `max` seconds when given), blinks in its last 5 seconds and goes when it runs out; without a `value` it just shows its icon |
| `value` | `value` from 0 to 100 |
| `permanent` | its icon until removed |

`label` (up to 6 characters, Sandbox's `override`, e.g. `S+`) shows instead of the icon. `unique: true` replaces a
running buff of that id (Sandbox's `ApplyUniqueBuff`). `Hud.updateBuff(id, { value?, label? })` changes every running
buff of that id (`label: null` removes the label); `Hud.removeBuff(id)` removes them (Sandbox's `RemoveBuffType`).
Buffs hide while dead. `openv-ui` defines Sandbox's four, removed on logout: `prog_mod` (coffee), `stress_ticks`
(cigarette), `heal_ticks` (stethoscope), `armor_ticks` (dumbbell). Definitions, statuses and buffs a resource added go
when it stops.

### Busy check

`Hud.isDisabled()` is Sandbox's `Hud:IsDisabled()`: true while the player is dead, in a progress action, or busy for any
reason a resource holds with `Hud.busy(reason, true)` (inventory open, cuffed, …; `Hud.busy(reason, false)` releases
it, and it is released when that resource stops). `Hud.isDisabled({ allowDead: true })` is `IsDisabledAllowDead()`:
it ignores death, the action, and reasons set with `{ countsWhenDead: false }` (escorted). It is a client-side hint for
whether to open something; the server still decides. Which systems set which reasons:
[Sandbox parity](/sandbox-parity/).

## Design tokens

One file, `ui/src/tokens.css`; views never hard-code colours. The look comes from the owner's moodboard (mood
only, docs/03 §A.6): flat near-black surfaces, square corners, hairline borders, condensed italic uppercase titles
over a plain sans body, one teal accent; amber warns, coral is danger; a selected item turns light with dark text;
key prompts are light key caps.

**Themes.** Dark is the default; `data-theme="light"` on the page's `#root` swaps every colour token for the light
palette (light surfaces, dark text, a deeper teal so it reads on white). Sizes, type and layout never change. Text
that sits straight on the game world (menu titles) stays light in both themes. In the preview, **Light mode** /
**Dark mode** at the bottom of the menu switches it. Players can't pick a theme in game yet: that comes with the
player settings (see the [Feature catalogue](/feature-catalogue/)).

| Token | Use |
| :--- | :--- |
| `--ov-surface`, `--ov-surface-2`, `--ov-surface-3` | panels, items, hover |
| `--ov-line`, `--ov-line-strong` | hairline borders |
| `--ov-text`, `--ov-text-muted`, `--ov-text-faint` | text |
| `--ov-accent` (+ `--ov-accent-text`) | primary actions, success |
| `--ov-warn`, `--ov-danger`, `--ov-info` | states |
| `--ov-inverse` (+ `--ov-inverse-text`) | selected items, key caps |
| `--ov-font-display`, `--ov-font-body` | Barlow Condensed (italic 600/700), Inter (400–600) |
| `--ov-space-1` … `--ov-space-7`, `--ov-text-xs` … `--ov-text-2xl` | spacing and type scale (rem) |
| `--ov-fast`, `--ov-slow`, `--ov-ease` | motion (0 ms with reduced motion) |

The root font size follows the game resolution (16 px at 1080 lines, 12–32 px), so everything sized in `rem`
scales. Fonts (OFL-1.1, `@fontsource`) and icons (Lucide, ISC) are bundled with their licences in `licenses/`; the
page never loads anything from the network. No `backdrop-filter` (refused by `pnpm check`). Scrollbars are themed
once for the whole page (thin, on the panel colours, no arrow buttons), so every scrolling view matches.

## Page protocol

Client → page pushes (`SendNUIMessage`, queued until the page is ready) and page → client requests (a POST to
`https://openv-ui/request`, always answered) are typed in `src/shared/protocol.ts`:

| Push | Request |
| :--- | :--- |
| `notify:add`, `notify:remove`, `notify:clear`, `views:open`, `views:close`, `progress:start`, `progress:end`, `action:show`, `action:hide`, `info:show`, `info:close`, `views:suspend`, `menu:update`, `menu:remove`, `characters:afk`, `ui:reset`, `hud:visible`, `hud:vitals`, `hud:state`, `hud:minimap`, `hud:location`, `hud:waypoint` | `ui:ready` (with the page's user agent), `views:answer`, `views:close`, `views:escape`, `menu:select`, `menu:open`, `menu:look`, `characters:list`, `characters:create`, `characters:delete`, `characters:select`, `characters:spawn` |

## Dev preview

```sh
pnpm ui:dev
```

serves the page in a browser with a mock client, over a backdrop from `design/ui-backdrops/` on the owner's disk.
Backdrops are served by the preview only: never built, bundled or committed.

A menu docked on the left, styled like the staff sidebar, opens every screen, grouped: **Notifications** (each type, persistent, remove, clear),
**Progress**, **Status HUD** (show or hide, take damage, sample buffs), **Prompts and overlays** (action prompt, info overlay, idle warning), **Dialogs** (confirm, input, list
menu, settings menu) and **Screens** (character screen, Control Plane with a sample doctor report and a sample
Tax rules and Character rules kept in memory). **Close all views** closes everything open. While the menu shows, the
game screen sits to its right so the menu never covers a view; **Hide** folds it into a tab.

## Not built yet

The other HUD layouts, the vehicle HUD, the voice indicator, player settings (with the
in-game theme switch) and the pause menu: [HUD and player settings](/inventory/phase-4/hud-and-settings/).
