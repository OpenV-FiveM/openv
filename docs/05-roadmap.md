---
title: Roadmap
description: The phased build plan for OpenV, with deliverables and exit criteria for each phase.
sidebar:
  order: 5
---

# Roadmap

A phase unlocks only when **every** exit criterion of the previous phase is met **and** the owner confirms it.
Each phase ends with a server that boots cleanly and passes `doctor`.

## Gate S0 — Architecture sign-off (signed off 2026-12-10)

**Deliverables:** `AGENTS.md`, `CLAUDE.md`, `docs/00`–`05`, `docs/decisions.md`, `docs/reference/fxserver-apis.md`.

**Exit criteria:**
- [x] Owner has reviewed and signed off `docs/00`–`05` (2026-12-10).
- [x] Owner has decided what happens to the old doc drafts (deleted, 2026-12-10).
- [x] `README.md` no longer claims unbuilt features (rewrite approved by the owner, 2026-12-10).
- [x] Open questions in `docs/decisions.md` that block Phase 1 are answered.

## Phase 1 — Core Kernel & Runtime Foundation

**Deliverables**
1. `framework/` workspace: `pnpm` workspace, strict TS, oxlint/oxfmt, vitest, `@openv/tooling` (build, watch, new,
   server, server-deps, manifest generator), `check-invariants`, `server-data/` sibling with `server.cfg.example`.
2. `@openv/contracts`: Result, ids (`SessionId`, `AccountId`, `CharacterId`, `PrincipalId`, `CorrelationId`),
   ledger types and categories, RBAC nodes with risk tiers, RPC/event definitions, telemetry event names, config
   record types, transport error codes, kernel console commands.
3. `@openv/shared`: money maths, geometry, ULIDs, cron/duration helpers.
4. `openv-core`:
   - `oxmysql` adapter with deadlines, circuit breaker, slow-query log; migration runner with checksums.
   - Kernel migrations for the tables in `02` §2.1.
   - Sessions and identity binding; teardown registry.
   - RPC multiplexer with validation, rate limits, timeouts, latent sends, server-checked clocks.
   - State-bag guard.
   - Ledger engine (double-entry, idempotency, ordered locking) and tax rule engine.
   - RBAC engine with overrides, expiry sweeps and risk tiers.
   - Spatial registry (geometry, server checks, client mirror without UI).
   - Config record engine (draft/publish/rollback) driven by console commands.
   - Telemetry (four streams, ring buffer, batched sink) and `/bug`.
   - `doctor`, `support-bundle`, `ledger verify`.
5. `openv-devtest`: console/F8 commands exercising each subsystem.
6. `framework/apps/docs` building `docs/`; `docs:gen` and `docs:check`; reference pages for everything above;
   `docs/reference/fxserver-apis.md` covering every native used.

**Exit criteria** (all met; signed off by the owner 2026-12-10)
- [x] `pnpm check`, `pnpm test`, `pnpm build`, `pnpm docs:build` pass in CI.
- [x] Domain engines have unit tests: ledger (balance, overdraft, idempotent replay, tax rounding, reversal), RBAC
      (precedence, wildcards, expiry), rate limiter, spatial geometry, config publish/rollback, migration ordering. *(Config: the pure merge, diff and
      versioning are unit-tested; the database publish/rollback flow was tested from the console and in game.)*
- [x] On a clean MariaDB, the server boots, migrations apply, and `doctor` is all PASS.
- [x] In game via devtest: RPC round trip; invalid payload rejected and logged; rate limit triggers; forbidden node
      rejected; client state-bag write reverted and logged; ledger transfer with tax visible end-to-end by one
      `correlationId`; DB stopped → transfers fail fast with `db_unavailable`, recovery after restart; resource
      restart leaves no stale handlers/zones/buckets.
- [x] Trial balance is zero after a scripted stress run of concurrent transfers.
- [x] Zero `UNVERIFIED` APIs in code.

## Phase 2 — SDKs & Foundational Modules (signed off 2026-12-11)

**Deliverables**
1. `@openv/sdk-server`, `@openv/sdk-client`: typed wrappers over kernel exports (RPC, ledger, RBAC, spatial, config,
   telemetry, state, routing, scheduler, hooks). Module template and `pnpm new` support.
2. Character service inside `openv-core` (create, list, select, delete, spawn binding; `ov_characters` migration;
   `characters:*` hooks for modules) — headless, devtest-driven. Pattern: Framework-V `fv-core`
   (`migrations/0007_create_characters.sql`, `src/server/characters/`).
3. `openv-gov` (headless): government principal and treasury accounts, tax policy management on top of the kernel's
   tax mechanism (the kernel's `economy.taxRules` records and `config` commands; Sandbox had no taxes, so
   `openv-gov` adds no wrapper), jobs/societies (Sandbox's jobs: workplaces, grades, permission flags, members, accounts).
4. Guides: "Create a module", "Using the ledger", "Declaring permissions", "Config records", "Testing".

**Exit criteria**
- [x] A sample module built only on the SDK (no kernel imports) passes `pnpm check` and works in game (`openv-example`, tested by the owner 2026-12-10).
- [x] A player-to-society purchase runs through the ledger with correct taxes into the treasury (console, 2026-12-11).
      Payroll waits on duty (Phase 5) and member payments from a job account on finance (Phase 4); owner 2026-12-11.
- [x] Tax policy change published and rolled back from the console, with `config_audit` entries (2026-12-11).
- [x] SDK reference generated and complete (`pnpm docs:gen` → `reference/generated/sdk-*.md`; `docs:check` fails on a
      kernel export missing from `sdk.md`; 2026-12-11).

## Phase 3 — `openv-ui` & `openv-control-plane` (signed off 2026-12-11)

**Deliverables**
1. `openv-ui`: single NUI host, view registry, focus stack, cleanup, design tokens, component kit, notifications,
   progress (server-checked), dialogs, HUD primitives, character select.
2. `openv-control-plane`: sections in `03` §B.5, Draft → Validate → Diff → Publish → Rollback UI, change sets, 3D
   gizmo kit, zone and point builders, live monitor, correlation search.
3. Moodboard-driven visual language (original, documented in tokens).
4. Optional realtime sidecar service (Node, runs beside FXServer, never holds the database): live pushes to
   `openv-ui` without a round-trip through the game server (players connect with a single-use, short-lived ticket
   the game server mints from `source`), the Control Plane's web side, and the Discord bot. Design is written into
   `docs/` and signed off before any code (`docs/06-realtime-sidecar.md`, signed off 2026-12-11).

Moved to later by the owner (2026-12-11, `docs/decisions.md`): the web Control Plane and Discord bot (realtime
slices 3–4), and the entity placement and route builders (with the first Phase 4 system that needs them).

**Exit criteria**
- [x] Build fails if any other resource declares `ui_page` or calls focus natives (`pnpm check`, rule `nui-host`).
- [x] Opening/closing overlapping views never leaves a stuck cursor or leaked input; restarting any resource closes
      its views (owner, in game, 2026-12-11).
- [x] An operator creates a zone with gizmos, publishes it, sees it live for all players, and rolls it back in one
      click — all recorded in `config_audit` (owner, in game, 2026-12-11).
- [x] Owner guides for the Control Plane published (`docs/guides/owners/`, owner 2026-12-11).

## Phase 4 — Playable Base (active since 2026-12-11)

A server people can play on from start to finish: join, create a character, earn and spend money, own a car, get
hurt and treated, be moderated. Systems and their resources: [Feature Catalogue](/feature-catalogue/) §Phase 4.

**Deliverables**
1. Inventory of every Phase 4 catalogue row (every feature, command, setting, screen), written before building.
   **Done 2026-12-12:** [Phase 4 inventory](/inventory/phase-4/), every improvement decided by the owner.
2. `openv-player` (character scene and spawn, appearance, needs, medical, weapons, animations, interaction), `openv-voice`,
   `openv-admin` (staff panel, anticheat, screenshots), `openv-inventory` (items, stashes, crafting; the cash item is a
   view of a ledger balance), `openv-finance` (wallet, banking, ATMs, billing, loans, shops), `openv-vehicles` (ownership, keys,
   garages, impound, fuel; dealerships moved to Phase 5), `openv-world` (time/weather, doors, blips, interiors, NPCs, sounds),
   `openv-loadscreen`, chat in `openv-core`.
3. txAdmin recipe, CDN-first media with `sync-media` scripts (no streamed asset packs: owner, 2026-12-12).

**Exit criteria**
- [ ] Every Phase 4 catalogue row is Done or moved by the owner.
- [ ] A new player joins, creates a character, gets paid, buys an item, is given a car (dealerships are Phase 5,
      owner 2026-12-11), fuels and stores it, gets injured and treated, and logs out with everything saved; every step
      traceable by `correlationId`.
- [ ] Load test with a full server's worth of simulated players; trial balance stays zero.

## Phase 5 — Services & Jobs

Jobs and the services the city runs on: police (with evidence, jail, MDT, licences), EMS, dispatch, mechanics and
customs, businesses, restaurants and civilian jobs. Resources `openv-jobs`, `openv-gov`, `openv-vehicles`
([Feature Catalogue](/feature-catalogue/) §Phase 5).

**Exit criteria**
- [ ] Every Phase 5 catalogue row is Done or moved by the owner.
- [ ] A full police and EMS shift works end to end: clock on, respond to a call, arrest or treat, file the report,
      fine or bill through the ledger, get paid.

## Phase 6 — The Living City

Phone and laptop with apps, housing, crime and heists, gangs, casino and every remaining catalogue row. Resources
`openv-phone`, `openv-housing`, `openv-crime`, `openv-world` ([Feature Catalogue](/feature-catalogue/) §Phase 6).

**Exit criteria**
- [ ] Every catalogue row is Done or Cut by the owner.
- [ ] Security review of every RPC; versioned docs for the 1.0 release.

**Every gameplay phase also requires, per module:**
- [ ] Every tunable/location is a config record with seed defaults; zero hard-coded coordinates.
- [ ] Every money movement goes through the ledger with a category; every node and command documented.
- [ ] Module guide + reference pages published; owner test steps passed in game.
