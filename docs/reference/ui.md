---
title: UI Reference
description: openv-ui, the only NUI host - views and the focus stack, notifications, confirm dialogs, the design tokens and the dev preview.
---

# UI Reference

`openv-ui` (`resources/[ui]/openv-ui`) is the only resource with a NUI page: the only `ui_page`, and the only code
calling `SetNuiFocus`, `SetNuiFocusKeepInput`, `SendNUIMessage` and `RegisterNuiCallback` (`pnpm check` and the build
refuse them anywhere else). Every other resource reaches the page through `Ui` in the SDK. The page is never a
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
top-most closable view only. One file calls the focus natives, after every open and close.

**Cleanup.** A resource's views close when it stops (or restarts: the SDK's `uiHello` token tells the new instance
from the old one). When `openv-ui` stops it releases focus first. Logging out (`characters:selecting`) closes every
view except `system` ones. `Ui.reset()` closes everything and clears notifications (Sandbox's UI reset).

Views today: `ui:confirm` (`cursor+keyboard`, `modal`, closable).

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

## Design tokens

One file, `ui/src/tokens.css`; views never hard-code colours. The look comes from the owner's moodboard (mood
only, docs/03 §A.6): flat near-black surfaces, square corners, hairline borders, condensed italic uppercase titles
over a plain sans body, one teal accent; amber warns, coral is danger; a selected item turns light with dark text;
key prompts are light key caps.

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
page never loads anything from the network. No `backdrop-filter` (refused by `pnpm check`).

## Page protocol

Client → page pushes (`SendNUIMessage`, queued until the page is ready) and page → client requests (a POST to
`https://openv-ui/request`, always answered) are typed in `src/shared/protocol.ts`:

| Push | Request |
| :--- | :--- |
| `notify:add`, `notify:remove`, `notify:clear`, `views:open`, `views:close`, `ui:reset` | `ui:ready` (with the page's user agent), `views:answer`, `views:escape` |

## Dev preview

```sh
pnpm ui:dev
```

serves the page in a browser with a mock client and a toolbar (each notification type, persistent, clear,
confirm), over a backdrop from `design/ui-backdrops/` on the owner's disk. Backdrops are served by the preview only:
never built, bundled or committed.

## Not built yet

The rest of the Phase 3 kit (progress, input, list and settings menus, action prompts, info overlay), module
views (`Ui.open`), character screens and UI sounds: [Feature catalogue](/feature-catalogue/).
