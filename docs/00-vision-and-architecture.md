---
title: Vision & Architecture
description: What OpenV is, the invariants it never breaks, and how it builds on Framework-V's engineering and WHIP's operator UX.
sidebar:
  order: 0
---

# OpenV — Vision & Architecture

> **Status:** Signed off 2026-12-10 (Gate S0). Phase 1 is in progress; see the roadmap for what exists.

## 1. Vision

OpenV is a **public, MIT-licensed, server-authoritative FiveM framework written in TypeScript, and a complete,
ready-to-run roleplay server built on it**. Owners can run the whole server as shipped (characters, jobs, police,
EMS, vehicles, housing, phone, crime and the rest: see the [Feature Catalogue](/feature-catalogue/)), or turn
modules off and bring their own. It aims to be the server an owner can trust with real money-like economies and real
staff teams:

- **Correct by construction.** Money is a balanced double-entry ledger, not a number on a row. Every change is
  traceable by one `correlationId` across every module.
- **Operable live.** Every location, price, toggle and tunable is a versioned config record, edited in game through
  a Control Plane with `Draft → Publish` and one-click rollback.
- **Safe by default.** The client is a display and an input device. The server validates, authorises, rate-limits,
  times and records everything.
- **Diagnosable.** `doctor` tells an owner exactly what is wrong with their setup and how to fix it;
  `support-bundle` gives maintainers a redacted snapshot instead of guesswork.
- **Documented in public.** The `docs/` folder is the website. A change that alters public behaviour ships its docs
  in the same commit.

### Audiences

| Audience | Needs |
| :--- | :--- |
| **Server owners** | Install, configure, diagnose, operate live, upgrade safely. |
| **Module developers** | A typed SDK, clear contracts, rules that stop them breaking the economy or the UI. |
| **Contributors** | Architecture rationale, conventions, a fast test loop, a phase plan. |

### Non-goals

- Copying any existing server or framework: every system in the Feature Catalogue is designed and written for
  OpenV. Other servers are a checklist of what a complete server needs, never a source of code, markup or look.
- ESX/QBCore bridges.
- Gameplay content before the kernel is proven (see `05-roadmap.md`).
- Supporting databases other than MariaDB/MySQL through `oxmysql`.

## 2. System shape

```
┌──────────────────────────── packages (bundled into resources) ───────────────────────────┐
│ @openv/contracts  →  @openv/shared  →  (openv-core)  →  @openv/sdk-server / sdk-client    │
└──────────────────────────────────────────────────────────────────────────────────────────┘
                     │                         │
          resources/[core]/openv-core   resources/[ui]/openv-ui   resources/[core]/openv-control-plane
          (kernel: sessions, RPC, DB,   (the ONLY NUI host)       (Draft → Publish, gizmos, rollback;
           ledger, RBAC, spatial,                                   screens rendered by openv-ui)
           state guard, telemetry,
           diagnostics)
                     │
          resources/[modules]/openv-gov, openv-finance, openv-world, … (domain modules, via SDK only)
```

- **`@openv/contracts`**: types, `zod/mini` schemas, event/RPC names, permission nodes, telemetry event names,
  config schemas. No runtime behaviour.
- **`@openv/shared`**: pure helpers (Result, money maths, geometry, cron, ids). No FiveM globals.
- **`openv-core`**: the kernel. `src/domain/` is pure and unit-tested; `src/runtime/` adapts it to FXServer and
  `oxmysql`.
- **`@openv/sdk-server` / `@openv/sdk-client`**: the only API modules use. Typed wrappers over `openv-core` exports.
- **`openv-ui`**: the single NUI page and focus stack. Other resources ask it to show views; they never touch NUI.
- **`openv-control-plane`**: operator workflows over config records; its screens are views inside `openv-ui`.
- **Domain modules**: few, large, consolidated resources that own their tables and talk to each other only through
  exports and hooks.

## 3. Core invariants

These are enforced by code review, lint, the manifest generator, `pnpm check` and `doctor`.

### 3.1 Server authority, zero client trust
Clients send **intents** (`"I want to buy item X at shop Y"`), never outcomes. At the boundary the server:
validates the payload with the contract's `zod/mini` schema → resolves `source → sessionId → characterId` →
checks RBAC → applies the rate limit → checks spatial/ownership preconditions on server-side data → runs the action →
records telemetry. Timed actions (progress bars, minigames, crafting) record a server-side start time and reject
completion before the authoritative duration has elapsed.

### 3.2 Double-entry ledger with integer minor units and automatic boundary taxes
- Every balance is a **ledger account** owned by a principal (character cash, character bank, society, government
  treasury, system mint/sink). Cash is an account. The inventory shows it as a `money` item backed by the ledger
  (owner, 2026-12-11): every drop, stash or trunk holding cash has its own ledger account, and moving the item is a
  ledger transfer, so cash can still never be duplicated or lost.
- Every money movement is a **transaction** of ≥ 2 entries whose deltas sum to zero, in integer minor units
  (`BIGINT` cents). Each carries a `TransactionCategory`, a server-generated `correlationId` and an idempotency key.
- **Boundary taxes** are applied by the ledger itself. A tax rule matches `(category, payer principal type, payee
  principal type)` and splits the gross into net + tax entries to the treasury in the same transaction. Callers
  never compute tax.
- Money enters and leaves the economy only through explicit `system:mint` / `system:sink` accounts, so the whole
  economy always reconciles (`doctor` runs a trial balance).

### 3.3 Memory-first state, batched fail-fast persistence
Hot state (sessions, characters, zones, config snapshots) lives in server memory. Dirty records flush in batches on
an interval, on player drop and on shutdown. **Money is the exception**: each ledger transaction commits
synchronously in one `oxmysql` transaction before the caller sees success. Every query goes through a
timeout-enforced adapter with a circuit breaker; when the database is unhealthy, OpenV **fails fast** with a typed
`Result` (`db_unavailable`) instead of queueing writes that might never land.

### 3.4 Unified principals and a central spatial graph
Every owner or actor is a `PrincipalId` string `<type>:<id>` (`character:42`, `society:12`, `government:state`,
`vehicle:7`, `property:3`, `system:mint`, and `resource:openv-gov` for a module acting through the SDK). Ownership, accounts, permissions and telemetry all reference principals,
so one vocabulary covers players, companies, the state and the world. All zones (box, sphere, polygon) are config
records in one **spatial registry** in `openv-core`; the server is authoritative for "is X inside Y", clients mirror
zones only for UX.

### 3.5 Granular dotted-node RBAC with staff overrides
Permissions are dotted nodes `domain.category.module.action` with `.*` wildcards. Resolution order:
**personal deny > personal allow > role (deny > allow) > default deny**. Personal overrides can expire automatically.
Every node has a **risk tier** (`low`, `elevated`, `critical`); critical actions require a reason and are always
recorded. Granting requires holding the node yourself.

### 3.6 Exclusive single NUI host
Only `openv-ui` declares `ui_page` and calls NUI focus natives. A focus stack decides cursor and input:
`keepGameInput` is true only if **every** open view asks for it. Views close deterministically on resource stop and
player drop. This removes the classic FiveM bugs of stolen cursors, stacked invisible iframes and duplicate UI
bundles.

### 3.7 Four-stream forensic telemetry with `correlationId`
Every state change emits an event into exactly one stream:

| Stream | Examples |
| :--- | :--- |
| `ledger` | transfers, taxes, mints, sinks, reversals |
| `config_audit` | drafts, publishes, rollbacks, RBAC grants/revokes |
| `world_activity` | sessions, character select, zone entry for gated zones, entity spawns by modules |
| `security_telemetry` | invalid payloads, rate-limit hits, forbidden calls, state-bag reverts, timing violations |

A `correlationId` is generated by the server at the boundary of every intent and propagated through every call it
causes, so one id reconstructs an incident end to end. A per-player ring buffer powers `/bug` context snapshots.

## 4. What OpenV takes, and what it fixes

### 4.1 From Framework-V (engineering spine)

| Adopted | Framework-V source |
| :--- | :--- |
| `pnpm` workspace in `framework/`, `server-data/` as a sibling (Node permission model) | `E:\Framework-V\README.md`, `docs/ARCHITECTURE.md` §3 |
| esbuild bundles per side, `fxmanifest.lua` generated from `resource.config.ts` | `framework/tooling/src/manifest.ts`, `build.ts` |
| `pnpm new` scaffolder, `pnpm server` launcher that strips `NODE_OPTIONS`/`tsx` env | `framework/tooling/src/scaffold.ts`, `server.ts` |
| `pnpm server:deps` downloading upstream `oxmysql` / `ox_lib` releases | `framework/tooling/src/server.ts` |
| One RPC/event registry in core, schemas validated in the owning resource, central rate limits, auto cleanup | `docs/ARCHITECTURE.md` §6 |
| Lint ban on raw `onNet`/`emitNet`/`Trigger*Event` outside core | `framework/.oxlintrc.json` |
| Per-resource numbered SQL migrations with checksums, statement splitter | `fv-core/src/server/db/services/migrations.ts`, `sql.ts` |
| State-bag guard that reverts client writes to server-owned keys | `fv-core/src/server/state/managers/guard.ts` |
| Reference-counted NUI focus with `every(Boolean)` keep-input | `fv-ui/src/client/nui/services/focus.ts` |
| Characters owned by core ("who is this source playing"); modules join via `characters:*` hooks | `fv-core/migrations/0007_create_characters.sql`, `fv-core/src/server/characters/`, `docs/ARCHITECTURE.md` (Characters) |
| Routing buckets owned by resources and released on stop | `fv-core/src/server/routing/managers/buckets.ts` |
| Typed hooks, `Result` returns, `zod/mini`, controllers/services/managers/exports, UTC `DATETIME(3)` | `docs/ARCHITECTURE.md` §4, §11 |
| Decisions log written the same turn; agent memory discipline | `docs/DECISIONS.md`, `docs/memory/README.md` |
| Secure network convars in `server.cfg.example` | `server-data/server.cfg.example` |

**Framework-V weak spots OpenV fixes**

| Framework-V | OpenV |
| :--- | :--- |
| Cash is the inventory's `money` item; balances are plain columns updated in `UPDATE … SET balance = balance - ?` | Double-entry ledger, cash as an account, balanced transactions, built-in tax rules, trial balance |
| Taxes planned as a later module that callers must remember to call | Taxes applied by the ledger on matching categories; impossible to forget |
| Group-only permissions with levels; no per-staff allow/deny, no expiring grants, no risk tiers | Dotted nodes, personal deny/allow overrides, auto-expiring grants, risk tiers, reason-required critical actions |
| Settings apply immediately on edit; history only in the audit trail | Versioned config records with `Draft → Validate → Diff → Publish` and one-click rollback |
| Audit trail without causality; no request ids | `correlationId` generated at every boundary, propagated through every call, across four streams |
| `oxmysql` calls without a per-query timeout or circuit breaker | Timeout-enforced adapter, circuit breaker, fail-fast `db_unavailable` |
| Large NUI pages allowed in other resources (phone, MDT) | Exactly one NUI host, enforced by the build |
| No boot diagnostics or support tooling | `doctor`, `support-bundle`, `/bug` snapshots |
| Docs are internal agent notes | `docs/` is a public website with a docs-in-the-same-commit rule |

### 4.2 From WHIPFX (operator UX and tooling ideas, re-implemented, never copied)

| Idea | WHIP reference | OpenV form |
| :--- | :--- | :--- |
| In-world creators (zone editor, door editor, garage wizard, room scan) | `whipfx.net/docs/building-in-game`, `/docs/guide-zones` | Control Plane gizmos that produce **drafts**, validated server-side |
| In-game configurator overriding file defaults, checked as you type | `/docs/configuration` | Schema-driven config records; forms generated from `zod/mini` → JSON Schema |
| Boot "WHIP setup" report with `FIX` lines, `whipsetup`, `whipsupport`, `whiperrors` | `/docs/running-whip`, `/docs/quickstart` | `doctor` (PASS/WARN/FAIL + FIX), `support-bundle` (redacted, structured) |
| CDN-first media with `get-whip-media.ps1/.sh` local sync | `/docs/guide-devtools#media-packs` | Configurable media base URL + `scripts/sync-media.*`, checksummed manifest |
| txAdmin recipes split Legacy / Enhanced | `github.com/WHIPFX/txAdmin-recipe` | `recipes/openv-legacy.yaml`, `recipes/openv-enhanced.yaml` (Phase 4) |
| `/whip` panel with live monitor of secure calls and refusals | `/docs/guide-devtools` | Control Plane live view over `security_telemetry` |
| Sentinel reverting forged state-bag keys with strikes | `/docs/guide-sentinel` | State-bag guard → `security_telemetry`; strike policy is config |
| Docs tagged by side (server / client / API) | `whipfx.net/docs` | Starlight badges `server` / `client` / `shared` on reference pages |

**What not to copy from WHIP**

- **Code, markup, CSS, assets**: `whip_core`, its recipe and its `oxmysql` fork are LGPL-3.0; its emote list is
  GPL-3.0. Ideas only.
- **Cash as a free-standing item** (banknotes whose count is the money itself) and bank exports that skip permission
  checks. OpenV's `money` item is only a view of a ledger account.
- **Two sources of truth for settings** (`config.lua` plus DB overrides mirrored to JSON files) and rollback limited
  to per-row "reset to default".
- **A monolithic core** bundling economy, jobs, housing, admin and UI, with satellites that cannot run alone.
- **Hidden network calls** (update checks to `api.github.com` sending the server address) and a mandatory vendor CDN.
- **A forked `oxmysql`**: OpenV uses upstream.

## 5. Glossary

| Term | Meaning |
| :--- | :--- |
| `source` | FXServer's transient player handle. Valid only for the current connection. |
| `sessionId` | OpenV's id for one connection, created at join, never reused. |
| `accountId` | One per license identifier (the human). |
| `characterId` | Database id of the character being played. |
| `PrincipalId` | `<type>:<id>` owner/actor reference. |
| `correlationId` | Server-generated id tying together everything caused by one intent. |
| Config record | A versioned, schema-validated row holding locations, prices, toggles or tunables. |
| Intent | A client request describing what the player wants, never what happened. |
