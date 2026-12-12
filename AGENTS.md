# OpenV — AI Agent Operating Rules

OpenV is a public, MIT-licensed, server-authoritative FiveM framework written in TypeScript, and the complete roleplay
server built on it (every system in `docs/feature-catalogue.md`). This file is the contract
every AI agent (Claude Code, Cursor, Codex, …) and every human contributor follows. **Read it in full at the start of
every task, and obey it on every turn.** If anything here conflicts with a request, stop and ask the owner.

---

## 0. Phase Locks (read first)

| Phase | Status | Scope |
| :--- | :--- | :--- |
| **Gate S0 — Architecture sign-off** | **SIGNED OFF 2026-12-10** | `docs/00`–`docs/05` accepted by the owner. |
| **Phase 1 — Core Kernel & Runtime Foundation** | **SIGNED OFF 2026-12-10** | All exit criteria met; maintenance and fixes only. |
| **Phase 2 — SDKs & Foundational Modules** | **SIGNED OFF 2026-12-11** | All exit criteria met; maintenance and fixes only. |
| **Phase 3 — `openv-ui` & `openv-control-plane`** | **SIGNED OFF 2026-12-11** | All exit criteria met; maintenance and fixes only. |
| **Phase 4 — Playable Base** | **ACTIVE** | See below. |
| **Phase 5 — Services & Jobs** | LOCKED until Phase 4 exit criteria pass | See below. |
| **Phase 6 — The Living City** | LOCKED until Phase 5 exit criteria pass | See below. |

**Phase 1 — Core Kernel & Runtime Foundation (signed off 2026-12-10).** Allowed:
`framework/` workspace + tooling (build, manifest generator, `pnpm check`), `packages/contracts`, `packages/shared`,
MariaDB schema and migrations owned by `openv-core`, `resources/[core]/openv-core` (pure `src/domain/` engines and
FXServer runtime adapters), the `oxmysql` timeout / fail-fast adapter, session / RPC / spatial / state-bag guardrails,
the double-entry ledger engine and tax rules, RBAC engine, 4-stream telemetry, diagnostics (`doctor`,
`support-bundle`), `resources/[dev]/openv-devtest` (console/F8 test commands only), and `apps/docs`.
**Forbidden in Phase 1: any NUI page, React, CSS, `ui_page`, `SetNuiFocus`, any `openv-ui` screen, any gameplay module.**

**Phase 2 — SDKs & Foundational Modules (signed off 2026-12-11).** `packages/sdk-server`, `packages/sdk-client`, the module template, and
headless foundational modules (`openv-gov`: treasury, tax policy, societies) and the character service inside
`openv-core` (as Framework-V's `fv-core` owns characters). Driven by
console and `openv-devtest` commands. Still no NUI.

**Phase 3 — `openv-ui` & `openv-control-plane` (signed off 2026-12-11).** `resources/[ui]/openv-ui` (component kit, focus stack, HUD
primitives), `resources/[core]/openv-control-plane` (Draft → Publish, 3D gizmos, versioned config records, 1-click
rollback), screens for Phase 1–2 systems. The hub's `design/moodboard/` and `design/moodboard-new/` (images gitignored, local only) are **visual
inspiration only — look, never copy**.

**Phase 4 — Playable Base (ACTIVE since 2026-12-11).** Starts with the inventory of every Phase 4 catalogue row
(roadmap deliverable 1) before any building. Characters and appearance, HUD, chat, staff panel and anticheat, inventory and crafting,
finance and shops, vehicles, garages and fuel, needs, medical, weapons, animations, interaction, doors, world sync,
voice and the loading screen.

**Phase 5 — Services & Jobs.** Jobs and duty, police, evidence, jail, MDT, licences, EMS, dispatch, mechanics and
customs, businesses, restaurants and civilian jobs.

**Phase 6 — The Living City.** Phone and laptop, housing, crime and heists, gangs, casino and the remaining rows of
`docs/feature-catalogue.md`.

**Feature Catalogue.** `docs/feature-catalogue.md` lists every system the complete server ships, its resource, phase
and status. Nothing is removed from it without the owner. Before a phase starts, its rows are inventoried in detail;
when a row is built and tested in game it is marked Done in the same task.

A phase unlocks **only** when every exit criterion in `docs/05-roadmap.md` is met **and** the owner confirms it in the
conversation. Agents never self-promote, never "get a head start" on a locked phase, and never write placeholder code
for a locked phase.

### Earlier starter-pack drafts (removed)

Doc drafts from an earlier starter pack (`docs/architecture/`, `docs/adr/`, old `docs/guides/*.md`,
`docs/reference/contracts-and-sdk.md`, `docs/reference/permissions-matrix.md`) were deleted on 2026-12-10 (see
`docs/decisions.md`). They described code that was never committed. If you meet their names, APIs or permission nodes
anywhere (old prompts, chats, forks), they are **not** a source of truth: `docs/00`–`05` supersede them.

All code paths in this file (`packages/…`, `resources/…`, `apps/docs`) are relative to `framework/`.

---

## 1. Sources of Truth (priority order)

1. **The owner's explicit instructions** in the current conversation.
2. **`docs/`**: `00-vision-and-architecture.md` … `05-roadmap.md`, `docs/decisions.md`, `docs/guides/`,
   `docs/reference/` (especially `docs/reference/fxserver-apis.md`).
3. **`framework/packages/contracts`** (once it exists): the only place public types, event/RPC names, permission
   nodes, telemetry event names and config schemas are defined.
4. **`E:\Framework-V`**: read-only reference for *proven* build, FXServer, `oxmysql`, events, state-bag, routing and
   migration patterns, and (with its `docs/sandbox/` inventories) the checklist of what the owner's previous server
   did. Cite the exact file. OpenV builds every catalogue system with its own design: never copy gameplay code, UI or
   look from Framework-V or the previous server.
5. **`E:\FiveM\Sandbox-Ox-Componant`** (the owner's previous server, `server/resources/[sandbox]/sandbox-*`): the
   **main lookup guide for how every gameplay system behaves** (owner, 2026-12-11). Before designing a system, read
   how Sandbox does it and follow that behaviour (limits, formulas, flows, permission flags, ids). Do not invent a
   different behaviour or an interim variant: when Sandbox's way depends on a system OpenV hasn't built yet, build
   only what fits and log the rest in `docs/sandbox-parity.md` under the system it waits on. Read behaviour only:
   never copy its code, UI or assets.
6. **WHIPFX (`github.com/WHIPFX`, `whipfx.net/docs`)**: reference for *behaviour, workflows and UX only*. Never copy
   code, markup, CSS or assets (see §6).

If two sources disagree, **stop and ask**. Never resolve a conflict silently.

---

## 2. Anti-Guessing & Anti-Drift Rules

- **Never invent** an FXServer native, FXServer event, convar, `oxmysql` export or signature, permission node, SQL
  table or column, event/RPC name, telemetry event, config key or console command. Each one must already exist in
  `docs/`, `docs/reference/fxserver-apis.md` or `packages/contracts`, or be added there **first** in the same task.
- Every native, FXServer event, convar and `oxmysql` export must be verified against **one** of:
  - `docs/reference/fxserver-apis.md` (the verified API ledger),
  - a cited file in `E:\Framework-V` that uses it successfully,
  - official Cfx.re docs (`docs.fivem.net`) or `overextended` docs (`overextended.dev`), linked.
  When verified a new way, add it to the ledger in the same task.
- If you cannot verify it, **do not use it**. Write `UNVERIFIED: <api>` in the Task Gate and ask the owner.
- An invented export or event name is a silent no-op that passes typecheck and fails in game. **Grep the target
  before calling it.**
- If a requirement is ambiguous, ask one precise question instead of guessing. If you notice the docs are wrong or
  incomplete, propose the doc fix before writing code against your assumption.
- Do not widen scope: no "while I'm here" features, no extra modules, no speculative abstractions.

---

## 3. Non-Negotiable Architecture Invariants

Full rationale in `docs/00-vision-and-architecture.md` and `docs/02-core-kernel-spec.md`.

1. **Server authority, zero client trust.** Clients send *intents*. The server validates every payload
   (`zod/mini`), resolves `source → sessionId → characterId` at the boundary, checks RBAC, rate-limits, and verifies
   timed actions against its own clock. Client-sent amounts, prices, coordinates, item names, durations and
   `correlationId`s are never trusted.
2. **Money only moves through the ledger.** Integer minor units (cents) in `BIGINT`. Balanced double-entry
   (`sum(deltas) === 0`). Every transfer carries a `TransactionCategory`, a server-generated `correlationId` and an
   idempotency key. Taxes are applied by the ledger's tax rules, never by callers. No `AddMoney` / `RemoveMoney`
   helpers. **Cash is a ledger account.** It shows in the inventory as a `money` item backed by the ledger (owner,
   2026-12-11): the item is only a view of a ledger balance, and every move of it (give, drop, stash, steal) is a ledger
   transfer; no code changes a money item count directly. Every commit is one `oxmysql` transaction.
3. **`openv-ui` is the only NUI host.** Only `resources/[ui]/openv-ui` may declare `ui_page` or call `SetNuiFocus`,
   `SetNuiFocusKeepInput` or `SendNUIMessage`, or host a page drawn onto a world object (`CreateDui`,
   `SendDuiMessage`). The manifest generator and `pnpm check` enforce this.
   (`openv-loadscreen` may use the `loadscreen` directive only.)
4. **No hardcoded world data, no flat-file config writes.** Locations, prices, toggles, tunables and zones are
   schema-backed config records with `Draft → Publish` and versioned rollback. No `SaveResourceFile` config, no
   coordinate tables in code (code may ship *seed defaults* only).
5. **One-way dependencies.** `contracts → shared → openv-core → sdk-* → openv-ui / openv-control-plane / modules`.
   `openv-core` never imports a module. A module never queries another module's tables.
6. **All SQL goes through `openv-core`'s timeout-enforced `oxmysql` adapter**, parameterised (`?`) only.
7. **Every state change carries a `correlationId`** and lands in one of four telemetry streams: `ledger`,
   `config_audit`, `world_activity`, `security_telemetry`. Security rejections are logged (rate-limited), never
   silently dropped.
8. **Pure domain logic is headless.** `src/domain/` and `packages/shared` contain zero FiveM globals, so `vitest`
   runs them in CI.
9. **Deterministic teardown.** Everything a resource creates (handlers, zones, buckets, timers, threads, UI views,
   state-bag keys, entities) is tracked and released on resource stop and player drop.
10. **`server-data/` never has a `package.json` or `node_modules` above it.** See `docs/01-workspace-and-tooling.md`.

---

## 4. Living Public Documentation Rule

`docs/` is both the agents' source of truth **and** the content of the public website (`framework/apps/docs`).
Docs are part of the change, not a follow-up.

Any change that adds, removes or alters **any** of the following must update `docs/guides/` and/or
`docs/reference/` **in the same task**:

- a public SDK function, export, event or RPC;
- a permission node or its risk tier;
- a config schema, setting, price key or content toggle;
- a console or chat command (`doctor`, `/…`);
- a SQL table owned by a public resource;
- a telemetry event name;
- a Control Plane or operator workflow;
- an FXServer API newly used (→ `docs/reference/fxserver-apis.md`).

A task that changes public behaviour without a docs diff is **incomplete**. Every page needs Starlight frontmatter
(`title`, `description`). See `docs/04-public-docs-site.md`.

---

## 5. Decisions Log

Every decision, preference or idea the owner gives goes into `docs/decisions.md` **in the same turn**, dated
(`YYYY-MM-DD`), newest first. Read it before starting work.

---

## 6. Licensing & Reference Hygiene

- OpenV is **MIT**. Never copy code, CSS, markup or assets from LGPL/GPL sources. WHIP's `whip_core`,
  `txAdmin-recipe` and its `oxmysql` fork are **LGPL-3.0**; WHIP's `shared/emote_list.lua` is **GPL-3.0**;
  `ox_inventory`'s web UI is **GPL-3.0**.
- From WHIP and other (L)GPL projects take **ideas, behaviour and workflows only**, re-implemented from scratch
  without reading their source while writing ours.
- Framework-V patterns may be re-implemented; name the file that inspired the design in the Task Gate.
- Use upstream `overextended/oxmysql`, not a fork.
- Fonts, icons and third-party assets need a compatible licence file committed alongside them.
- `moodboard/` images are for mood only: never trace, slice or ship them.

---

## 7. Conventions (adopted from Framework-V)

| Topic | Convention |
| :--- | :--- |
| Repositories | One GitHub repo per resource in `OpenV-FiveM`, stitched into the hub repo `openv` as submodules under `framework/resources/[group]/` (`docs/01-workspace-and-tooling.md` §1.1). Commit resource changes in the resource repo, then bump the pointer **and** the docs in one hub commit. Never create a repo for a locked phase |
| Resource names | `openv-<domain>` (few, large, consolidated resources); the repo has the same name |
| Package names | `@openv/<name>` |
| Event / RPC names | `<module>:<action>` camelCase, e.g. `ledger:transfer` |
| Telemetry event names | `<module>:<pastTenseVerb>`, e.g. `ledger:transferred` |
| Permission nodes | `domain.category.module.action`, wildcard `.*` |
| Console commands | plain `<verb>`, no `openv:` or other prefix, e.g. `doctor`, `sessions` |
| Module folders | `src/{client,server,shared}/<module>/{controllers,services,managers,exports}`; pure logic in `src/domain/` |
| Entry files | `index.ts` only imports; named exports only (except `resource.config.ts`) |
| Money | Integer minor units, never floats |
| Time | UTC everywhere (`DATETIME(3)`), server clock is authoritative |
| Results | Expected failures return `Result` (`{ ok: false, reason }`); throw only for bugs |
| Manifests | `fxmanifest.lua` is generated from `resource.config.ts`, never hand-edited |
| Validation | `zod/mini` only (classic `zod` is banned by lint) |

---

## 8. Verification Habits

- The owner tests in game. Give short numbered steps. Do not commit until the owner says so.
- Never print or commit `server-data/server.cfg`, `framework/.env`, connection strings, license keys or webhooks.
- Client log: `%LOCALAPPDATA%\FiveM\FiveM.app\logs\CitizenFX_log_*.log`. Server output: the owner's `pnpm server`
  terminal.
- In PowerShell use `-LiteralPath` for bracketed folders such as `resources/[core]`.

---

## 9. Mandatory Task Gate (end of every task)

Report, in this order:

1. **Phase & scope:** current phase, and confirmation nothing outside it was touched.
2. **Sources consulted:** exact `docs/` files, contract files, and Framework-V / official doc references (paths or
   links).
3. **Unverified APIs:** every `UNVERIFIED:` item (must be empty to proceed).
4. **Invariant check:** zero raw money mutations; zero unauthorised `ui_page` / `SetNuiFocus` / `SendNUIMessage`;
   zero cross-module SQL; zero FiveM globals in `src/domain/` or `packages/shared`; zero copied LGPL/GPL code;
   every state change carries a `correlationId`.
5. **Public docs sync:** pages updated in `docs/guides/` / `docs/reference/` (and `docs/decisions.md`), or why none
   were needed.
6. **Verification:** results of `pnpm check`, `pnpm test`, `pnpm build`, `pnpm docs:build` (Phase 1+), with any
   failure output quoted, not summarised away.
7. **What the owner should test in game** (numbered, short), when applicable.
