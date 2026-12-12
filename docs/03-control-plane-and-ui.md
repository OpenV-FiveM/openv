---
title: Control Plane & UI
description: openv-ui as the sole NUI host (focus stack, cleanup, CEF-safe styling, moodboard rule) and the live Control Plane (Draft → Publish, gizmos, versioned records, rollback).
sidebar:
  order: 3
---

# Control Plane & UI

> **Status:** Signed off 2026-12-10 (Gate S0). **Implementation is Phase 3.** Phases 1–2 must not create NUI.

## Part A — `openv-ui`, the sole NUI host

### A.1 Responsibilities

`resources/[ui]/openv-ui` owns:

- the only `ui_page` (one HTML document, one bundle);
- the only calls to `SetNuiFocus`, `SetNuiFocusKeepInput`, `SendNUIMessage` and `RegisterNuiCallback`
  (all used by Framework-V's `fv-ui`: `src/client/nui/services/focus.ts`, `bridge.ts`);
- the only pages drawn onto world objects (DUI: `CreateDui`, `SendDuiMessage`), which are its own page with a
  `#screen=` address;
- the component kit (buttons, inputs, lists, sheets, dialogs, toasts, progress, HUD primitives);
- view hosting for every other resource, including `openv-control-plane`.

Other resources never touch NUI. They call the client SDK (`ui.open(viewId, props)`, `ui.close(handle)`,
`ui.notify(...)`), which talks to `openv-ui` through exports. The page is **never a trust boundary**: anything it asks
for becomes an intent RPC validated on the server.

### A.2 View registry

- A view is `{ viewId, owner resource, focus: 'none' | 'cursor' | 'cursor+keyboard', keepGameInput: boolean,
  layer: 'hud' | 'panel' | 'modal' | 'system' }`, declared in contracts.
- Bundles: views are compiled into `openv-ui`'s bundle at build time (module packages contribute view code through a
  build-time registry), so there is one document and one asset pipeline.
- Messages page ↔ client are typed maps (pattern: Framework-V `src/shared/protocol.ts`, `push`/`request`), every
  request always answers (including `{ ok: false, reason }`), and pushes sent before the page is ready are queued.

### A.3 Focus stack

```
open views (ordered by layer, then open time)
focused       = any view with focus != 'none'
cursor        = focused
keyboard      = any view with focus == 'cursor+keyboard'
keepGameInput = focused && views.filter(v => v.focus != 'none').every(v => v.keepGameInput)
```

- `keepGameInput` is true only if **every** focusing view asks for it (`every(Boolean)`, as in Framework-V's
  `focus.ts`), so one modal can never leak game input to the player.
- Focus is recomputed on every open/close; there is exactly one place that calls the focus natives.
- `Escape` closes the top-most closable view only.

### A.4 Cleanup

- When a resource stops, every view it owns is closed and focus recomputed (client `onClientResourceStop`).
- When `openv-ui` itself stops or restarts, focus is released first so the player is never left with a stuck cursor.
- On player logout / character switch, all non-`system` views close.
- Each view open/close is logged locally; failures to close are reported to `security_telemetry` on next contact.

### A.5 CEF-safe styling rules

FiveM renders NUI in an embedded Chromium; the exact Chromium version must be recorded in
`docs/reference/fxserver-apis.md` in Phase 3 before relying on newer CSS features.

1. Transparent `html, body`; root has `pointer-events: none`; only visible view containers enable pointer events.
2. Animate only `transform` and `opacity`; avoid animating `filter`, `box-shadow` or layout properties.
3. **No `backdrop-filter`, ever** (owner decision, 2026-12-10: it is broken in FiveM's NUI). Build translucent
   surfaces from `rgba()` backgrounds, borders and hairlines instead. Lint / `check-invariants` rejects it in
   `openv-ui` styles.
4. No runtime network fetches for fonts, icons or scripts: everything bundled, each with its licence file.
5. Size with `rem` from one root scale computed from the game resolution; test 1280×720 to 3840×2160 and ultrawide.
6. No `100vh` scroll traps, no native `<select>` popups (render in-page), no `alert`/`confirm`.
7. Respect a reduced-motion setting; colours meet WCAG AA contrast on top of a bright game scene.
8. One design token file (colour, radius, spacing, type scale); views never hard-code colours.

### A.6 `moodboard/` rule

The hub's `design/moodboard/` and `design/moodboard-new/` (any `design/moodboard*` folder) hold reference images
for **mood and feel only**; the owner added `moodboard-new` on 2026-12-11 as further reference for the UI. `design/ui-backdrops/` holds
images used only as **backdrops behind UI previews in dev mode** (owner, 2026-12-11): loaded from the owner's disk by
the dev preview, never bundled into a resource and never published, under the same guards. The images are gitignored: they
stay on the owner's machine and are never published, since they are usually other people's work (only its
`README.md` and an optional `notes.md` are committed). Look, never copy: no tracing,
no slicing, no extracting assets, colours sampled only as inspiration for our own tokens, and nothing in `moodboard/`
is ever bundled or shipped. Third-party UIs (including WHIP's `/whip` panel and `ox_inventory`'s GPL web UI) are
never a source of markup or CSS.

### A.7 Visual language

Drawn from the owner's moodboard (mood only, §A.6) and written down as OpenV's own tokens in
`openv-ui/ui/src/tokens.css` ([UI Reference](/reference/ui/#design-tokens)):

- **Surfaces:** flat near-black panels, square corners, hairline borders; translucency from `rgba()` only.
- **Type:** condensed italic uppercase titles (Barlow Condensed) over a plain sans body (Inter).
- **Colour:** one teal accent for primary actions and success; amber warns; coral is danger; a selected item turns
  light with dark text.
- **Prompts:** light key caps followed by the action (`ENTER  CHOOSE`).
- **Stack:** React 19 and Vite (owner, 2026-12-11), as Framework-V's `fv-ui`.

---

## Part B — `openv-control-plane`

### B.1 Purpose

The live, in-game place where operators create and change everything that would otherwise be hard-coded: locations,
zones, prices, tax rules, toggles, tunables, roles. Inspired by WHIP's in-world creators and configurator
(`whipfx.net/docs/building-in-game`, `/docs/configuration`), but with staging, diffs and full version history.

### B.2 Config records

| Field | Meaning |
| :--- | :--- |
| `namespace` | e.g. `spatial.zones`, `economy.prices`, `economy.taxRules`, `world.toggles`, `rbac.roles` |
| `key` | record id within the namespace |
| `version` | monotonically increasing per `(namespace, key)` |
| `status` | `draft` \| `published` \| `superseded` \| `discarded` |
| `payload` | JSON validated by the namespace's `zod/mini` schema |
| `schemaVersion` | schema version the payload was validated against (with migrations for old payloads) |
| `author`, `correlationId`, `createdAt`, `publishedAt`, `reason` | audit fields |

Rules:

- **Exactly one `published` version** per key at a time; history is append-only, never updated in place.
- **Schemas live with the owning module** and are registered with the kernel; each exports a JSON Schema so forms
  are generated, not hand-built.
- **Bounded values:** prices and tunables declare `min` / `max`; a publish outside bounds is refused.
- **Diff-from-default:** modules ship seed defaults in code; a record stores only what differs, so improved defaults
  reach every untouched field.

**Built (Phase 1):** the record engine and the `config` console command (`docs/reference/config.md`). **Built
(Phase 3):** JSON Schema export and the generated forms of the Control Plane's Config section
(`docs/reference/control-plane.md`), and change sets (§B.3). Keyed client deltas: each namespace whose values
clients mirror sends one event per changed key from its `apply` (today `spatial.zones`, `spatial:zoneChanged`), so a
publish, rollback or change set sends only what changed.

### B.3 Workflow: `Draft → Validate → Diff → Publish → (Rollback)`

1. **Draft:** any edit (form or gizmo) creates or updates the operator's draft. Drafts are private to their author
   until shared; nothing affects players.
2. **Validate:** schema, bounds, cross-record checks (e.g. zone overlaps, missing references); results shown inline.
3. **Diff:** field-level diff against the current published version, with in-world preview for spatial records.
4. **Publish:** requires the namespace's `*.publish` node (`critical` tier, reason required). One `oxmysql`
   transaction swaps `published` → `superseded`, marks the draft `published`, writes `config:published` to
   `config_audit`; then the kernel applies it in memory and pushes **keyed deltas** to clients.
5. **Rollback:** one click on any previous version creates a **new** version whose payload equals the chosen one and
   publishes it through the same path. History is never rewritten.
6. **Change sets:** several drafts can be grouped and published atomically (e.g. move a garage zone and its spawn
   points together). **Built (Phase 3):** Config › Publish together; each draft is validated with the others of the
   set applied, then all publish in one transaction under one correlation id (`docs/reference/control-plane.md`).

### B.4 3D gizmos and in-world builders

- A shared builder kit: translate/rotate handles, polygon point placement, box/sphere sizing, snap-to-ground,
  heading arrows, ghost previews of the published vs. draft shape.
- Input model (idea from Framework-V `docs/DM_MENU.md` §4 and WHIP's editors): a key toggles between cursor-on-form and
  move/fly in the world; on-screen key hints always visible.
- Gizmos run on the client and only ever produce **draft payloads**; the server re-validates everything. The drawing,
  aim, key and fly-camera natives are in `docs/reference/fxserver-apis.md`.
- **Built (Phase 3):** the zone builder (`docs/reference/control-plane.md` §Zone builder): the Control Plane view
  docks to a sheet and suspends its focus while the staff member walks; Sandbox's zone creation keys plus aiming to
  place; draft and live outlines; a fly camera that moves only a script camera. The point builder (spawn points: position
  and heading). Still to come: entity placements, routes.
- Builders: zones, points (interaction spots, spawn points), entity placements, routes. Modules compose them for
  their own records (a garage = zone + spawn points + config).

### B.5 Control Plane sections (initial)

| Section | Backed by | Node prefix (proposed) |
| :--- | :--- | :--- |
| Overview / Doctor | `doctor` JSON | `system.diagnostics.doctor.*` |
| Live monitor | `security_telemetry` stream (calls, refusals, reverts) (built: Logs with Security and Watch live, `system.telemetry.events.read`) | `system.telemetry.events.read` |
| Players & sessions | sessions, accounts (built: read-only list, `system.players.sessions.read`) | `system.players.sessions.*` |
| Ledger explorer | ledger tables, read-only + reversal (built: Money, `economy.ledger.accounts.read`, `.money.adjust`, `.transactions.reverse`) | `economy.ledger.*` |
| Taxes | `economy.taxRules` records | `economy.tax.rules.*` |
| Zones & places | `spatial.zones` records | `world.spatial.zones.*` |
| Config | all registered namespaces | per namespace, declared with its schema |
| Roles & overrides | `rbac.roles` records, overrides (built: membership and overrides, `system.rbac.roles.read`; role records, `system.rbac.roles.publish`) | `system.rbac.*` |
| Audit / correlation search | all four streams by `correlationId` (built: Logs, `controlPlane:events`) | `system.telemetry.events.read` |

All nodes keep the four-segment `domain.category.module.action` form; the table lists prefixes, and the exact
nodes and risk tiers are fixed in contracts. Each section and action is hidden unless the viewer holds its node, and
the server re-checks every request.
