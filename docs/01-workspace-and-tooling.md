---
title: Workspace & Tooling
description: Monorepo layout, server-data isolation, the oxmysql fail-fast rules, generated fxmanifest.lua, and the pnpm + vitest workflow.
sidebar:
  order: 1
---

# Workspace & Tooling

> **Status:** Signed off 2026-12-10 (Gate S0). Layout and commands are the target for Phase 1.

## 1. Repositories and layout

### 1.1 GitHub organisation (`github.com/OpenV-FiveM`)

Like WHIPFX, every resource has **its own source repository** (owner decision 2026-12-10). The shared pieces live in
one hub repository that stitches the resource repos back into a single workspace with git submodules. All repos are
public and MIT-licensed.

| Repo | Contents | Created |
| :--- | :--- | :--- |
| `.github` | Organisation profile page, contributing guide, security policy, code of conduct, issue and PR templates shared by every repo | Phase 1 |
| `openv` (the hub) | `AGENTS.md`, `docs/` (published to GitHub Pages), the `framework/` workspace: tooling, `@openv/contracts`, `@openv/shared` (later the SDKs), the docs site; `server-data/` examples. Every resource repo is a submodule under `framework/resources/[group]/` | Phase 1 |
| `openv-core` | The kernel resource | Phase 1 |
| `openv-devtest` | Console/F8 test commands; never run in production | Phase 1 |
| `openv-ui`, `openv-control-plane` | One repo each | Phase 3 |
| `openv-gov`, other `openv-*` modules | One repo each, created when the module's phase opens | Phase 2 / 4 |
| `txAdmin-recipe` | One-click installs, Legacy and Enhanced | Phase 4 |

Rules:

1. **A resource repo is the resource folder.** Its root holds `resource.config.ts`, `package.json`, `src/`,
   `migrations/`, `README.md`, `LICENSE`. Its packages depend on `@openv/*` with `workspace:*`, which resolves inside
   the hub workspace.
2. **The hub pins exact versions.** Each submodule pointer is an exact resource commit. A resource change reaches
   OpenV through a hub commit that bumps the pointer, and **any docs change that resource change needs goes into
   that same hub commit** (AGENTS.md §4).
3. **Cross-resource checks run in the hub.** Hub CI checks out every submodule and runs `pnpm check`, `pnpm test`,
   `pnpm build` and `pnpm docs:build`, so table ownership, the single NUI host and the docs rules see the whole
   framework.
4. **Each resource repo has its own CI.** It checks out the hub at `main`, puts itself in place of its submodule,
   and runs the same commands for that resource. A resource with module views (`views: true`) also fetches the
   `openv-ui` submodule, whose kit its views use. On a version tag it attaches a built zip (`fxmanifest.lua`, `dist/`,
   `migrations/`) to a GitHub release: what server owners download.
5. **New resource repos are created only when their phase opens**; never as placeholders.

Clone for development: `git clone --recurse-submodules https://github.com/OpenV-FiveM/openv`.

### 1.2 Hub layout

```
openv/                                  # hub git root (no package.json here)
├── AGENTS.md, CLAUDE.md, README.md, LICENSE (MIT)
├── docs/                               # source of truth AND public website content
│   ├── 00-…05-*.md                     # architecture set (this document is 01)
│   ├── decisions.md                    # owner decisions, dated, newest first
│   ├── guides/                         # task-oriented pages for owners and module developers
│   └── reference/                      # exact facts: APIs, permissions, commands, tables, config schemas
│
├── design/
│   └── moodboard/                      # UI inspiration images for Phase 3; images gitignored (local only)
│
├── framework/                          # the pnpm workspace; run every pnpm command here
│   ├── package.json, pnpm-workspace.yaml, tsconfig.base.json, vitest.config.ts
│   ├── .oxlintrc.json, .oxfmtrc.json, .env(.example)   # FXSERVER_DIR, never committed
│   ├── apps/
│   │   └── docs/                       # Astro Starlight site; reads ../../../docs
│   ├── packages/
│   │   ├── contracts/                  # @openv/contracts: types, zod/mini schemas, names, nodes
│   │   ├── shared/                     # @openv/shared: pure helpers, zero FiveM globals
│   │   ├── sdk-server/                 # @openv/sdk-server (Phase 2)
│   │   └── sdk-client/                 # @openv/sdk-client (Phase 2)
│   ├── resources/                      # every resource is a git submodule (its own repo, §1.1)
│   │   ├── [core]/openv-core/          # kernel (Phase 1)
│   │   ├── [core]/openv-control-plane/ # Phase 3
│   │   ├── [ui]/openv-ui/              # the only NUI host (Phase 3)
│   │   ├── [modules]/openv-*/          # domain modules (Phase 2 foundational, Phase 4 gameplay)
│   │   └── [dev]/openv-devtest/        # console/F8 test commands, never shipped to production
│   ├── database/
│   │   ├── docker-compose.yml          # local MariaDB for contributors (UTC, utf8mb4)
│   │   ├── fixtures/                   # dev-only seed data, never run in production
│   │   └── schema.snapshot.sql         # generated: full schema after all migrations, diffed in CI
│   ├── scripts/                        # sync-media.ps1/.sh (Phase 4)
│   └── tooling/                        # @openv/tooling: build, watch, new, server, server-deps, manifest,
│                                       # check-invariants, docs-check
│
└── server-data/                        # FXServer data folder: SIBLING of framework/, never inside it
    ├── server.cfg.example              # copy to server.cfg (gitignored)
    ├── config/                         # resources.cfg (ensures [core], [ui], [modules], [dev]), permissions.cfg
    └── resources/                      # build output + third-party ([ox])
```

**Migrations live with the resource that owns the tables** (`resources/<group>/<name>/migrations/0001_*.sql`), as in
Framework-V. `framework/database/` holds only cross-cutting developer assets: the local database, dev fixtures and the
generated schema snapshot.

## 2. Why `server-data/` sits outside the workspace

FXServer's embedded Node lets a resource read only its own folder. When Node walks up from a resource and finds a
`package.json` (or `node_modules`) above it, resources fail to load (Framework-V hit this with `ox_lib`) and module
resolution leaks into the workspace.
Source: `E:\Framework-V\README.md` ("Repository layout"), `E:\Framework-V\docs\ARCHITECTURE.md` §3.

Rules:

1. No `package.json` and no `node_modules` at the git root or anywhere above `server-data/`.
2. Every first-party resource is bundled into self-contained `dist/` files; nothing resolves from the workspace at
   runtime.
3. `pnpm server` removes `NODE_OPTIONS`, `NODE_PATH`, `TSX_*`, `npm_*` and `PNPM_*` from FXServer's environment
   (source: `E:\Framework-V\framework\tooling\src\server.ts`, `serverEnv()`).
4. `doctor` reports a FAIL if it detects a `package.json` above the resources folder (exact detection API to be
   verified in Phase 1, see §8).

## 3. Toolchain

| Area | Choice | Notes |
| :--- | :--- | :--- |
| Language | TypeScript, strict | One `tsconfig` per side so client and server native typings never clash |
| Package manager | `pnpm` workspaces | No Turborepo until builds are slow |
| Bundler | esbuild via `@openv/tooling` | Client: IIFE, browser platform, no Node APIs. Server: CommonJS, Node 22 |
| Validation | `zod/mini` | Classic `zod` banned by lint (bundle size) |
| Lint / format | oxlint + oxfmt | `pnpm check` = lint + format check + typecheck + invariant checks + `docs:check` |
| Tests | vitest | Pure logic only: `packages/*` and every `src/domain/` |
| FiveM typings | `@citizenfx/client`, `@citizenfx/server` | Versions pinned |
| Database | MariaDB via upstream `overextended/oxmysql` | Downloaded by `pnpm server:deps` |
| `ox_lib` | **Not a dependency** | Added only when a concrete need appears that OpenV cannot reasonably cover itself; logged in `decisions.md` first |
| Docs | Astro Starlight in `framework/apps/docs` | See `04-public-docs-site.md` |

## 4. Commands (from `framework/`)

Requirements: Node 22 or newer, and pnpm (the version pinned in `framework/package.json`'s `packageManager`; run
`corepack enable` once if `pnpm` is not on your PATH).

| Command | What it does |
| :--- | :--- |
| `pnpm install` | Install the workspace |
| `pnpm build [name…]` | Bundle resources into `../server-data/resources/<group>/<name>` and generate manifests |
| `pnpm build:prod` | Minified build without source maps |
| `pnpm dev [name…]` | Rebuild on change; `ensure <name>` in the server console to reload |
| `pnpm ui:dev` | Preview `openv-ui` in a browser with a mock client over a local `design/ui-backdrops/` image ([UI](/reference/ui/)) |
| `pnpm new openv-<name> --group core\|dev\|modules` | Scaffold a resource from the template, then run `pnpm install`. `modules` get the SDK template (`tooling/templates/module`) and the `module-imports` check |
| `pnpm server:deps [--force]` | Download `oxmysql` (`ox_lib` only if ever adopted, see §3). OpenV spawns players itself, so no cfx default resources |
| `pnpm server` | Start FXServer from `server-data` (`FXSERVER_DIR` in `framework/.env`), forwarding console input. Downloads missing `server:deps` first, so `pnpm build` then `pnpm server` is the whole local loop |
| `pnpm check` | `lint`, `format:check`, `typecheck`, `check:invariants`, `docs:check` |
| `pnpm lint` / `pnpm format` | oxlint / oxfmt (`format:check` only reports) |
| `pnpm typecheck` | `tsc` per package and per side (`src/domain`, `src/server`, `src/client` separately) |
| `pnpm check:invariants` | The static checks in §5 |
| `pnpm test` | vitest |
| `pnpm docs:gen` | Regenerate `docs/reference/generated/*` from `@openv/contracts`; run it after changing a contract |
| `pnpm docs:check` | Every docs check from `04-public-docs-site.md` §4 (part of `pnpm check`) |
| `pnpm docs:dev` / `pnpm docs:build` | Docs site dev server / static build |

## 5. Resource configuration and the generated manifest

Each resource has a `resource.config.ts`; `fxmanifest.lua` is **generated by the build and never edited by hand**
(pattern: `E:\Framework-V\framework\tooling\src\manifest.ts`, `index.ts`).

```ts
// resources/[core]/openv-core/resource.config.ts
import { defineResource } from '@openv/tooling';

export default defineResource({
  description: 'OpenV kernel: sessions, RPC, database, ledger and taxes, RBAC, spatial, state guard, telemetry',
  version: '0.1.0',
  dependencies: ['oxmysql'],
});
```

Options (`ResourceConfig` in `framework/tooling/src/index.ts`): `description`, `version`, `dependencies`, `client` /
`server` (set `false` to skip a side), `files` (globs copied to the output and listed in `files {}`), `stream` (copy `stream/` to the output, never listed in
`files`; FXServer streams it to players), `dataFiles` (`data_file` entries, e.g. `{ type: 'SCALEFORM_DLC_FILE', path }`; the build fails unless `files` lists each path), `nodeVersion`.
A side is built when `src/client/index.ts` / `src/server/index.ts` exists.

Generated manifest rules:

- Header comment `-- Generated by @openv/tooling from resource.config.ts. Do not edit.`, `fx_version 'cerulean'`,
  `game 'gta5'`.
- `client_script 'dist/client.js'` / `server_script 'dist/server.js'` and `node_version '22'` when the side exists.
- `dependencies` from config: start order comes from dependencies, never from polling or ready handshakes.
- `migrations/NNNN_name.sql` files are copied with a generated `migrations/index.json` (§6.3).
- **`ui_page`** only for `openv-ui` (`ui: true`; any other resource setting `ui` fails the build). A resource with
  `views: true` contributes `ui/views.tsx` to `openv-ui`'s page through the build-time registry
  (`virtual:openv-views`, with `@openv/ui-kit` aliased to `openv-ui`'s kit). `stream: true` copies `stream/` (Legacy GTA V; `openv-ui`'s minimap files first). `loadscreen` (for
  `openv-loadscreen`) and `stream_enhanced/` for Enhanced (selected per recipe) arrive later in Phase 4.

### `check-invariants` (part of `pnpm check`)

Static checks that fail CI (`framework/tooling/src/invariants.ts`, unit-tested). Names inside comments are ignored, so
documentation may mention a banned API.

1. **`nui-host`:** only `resources/[ui]/openv-ui` contains `SetNuiFocus`, `SetNuiFocusKeepInput`, `SendNUIMessage`,
   `RegisterNuiCallback`, `ui_page`, `CreateDui` or `SendDuiMessage`.
2. **`net-events`:** no `onNet` / `emitNet` / `RegisterNetEvent` / `TriggerClientEvent` / `TriggerServerEvent` /
   `TriggerLatent*Event` outside `openv-core`'s RPC module (`src/runtime/rpc/`, `src/client/rpc/`) and
   `resources/[dev]/`, whose test resources play a cheating client on purpose and stop themselves in production. Also an oxlint
   `no-restricted-globals` rule (pattern from `E:\Framework-V\framework\.oxlintrc.json`).
3. **`pure-domain`:** every `src/domain/` folder and `packages/contracts` / `packages/shared` has its own
   `tsconfig.json` with `types: []`, so a FiveM global fails `pnpm typecheck` there; and pure code may import only
   relative files, `@openv/contracts`, `@openv/shared` and `zod/mini` (`vitest` in tests).
4. **`sql-location` / `sql-params` / `table-ownership`:** SQL strings only in `openv-core`'s `src/runtime/db/` and in
   `src/server/**/services/` folders; no `${…}` interpolation in SQL (use `?`); no `ov_*` table referenced by a
   resource that did not create it (ownership read from every resource's migrations).
5. **`no-resource-file-writes`:** no `SaveResourceFile` (also an oxlint rule).
6. **`generated-manifest`:** no `fxmanifest.lua` in the source tree; manifests exist only in the build output.
7. **`server-data-isolation`:** no `package.json` or `node_modules` at the git root, in `server-data/` or in
   `server-data/resources/`.
8. **`no-backdrop-filter`:** no `backdrop-filter` in any stylesheet or inline style (broken in FiveM's NUI; owner
   decision 2026-12-10).
9. **`moodboard-private`:** nothing under the hub's `design/moodboard/` is tracked by git except `README.md` and
   `notes.md`. Moodboard images must never be pushed (owner decision 2026-12-10). The folder is also gitignored, and
   a local pre-commit hook refuses staged images.

## 6. `oxmysql` integration rules

### 6.1 Verified exports

OpenV uses only these upstream `oxmysql` exports, verified in
`E:\Framework-V\framework\packages\core-server\src\db.ts`:

| Export | Used for |
| :--- | :--- |
| `awaitConnection()` | Boot: wait for the pool before migrations |
| `query_async(sql, params)` | Reads returning rows, and DDL in migrations |
| `single_async(sql, params)` | One row or null |
| `scalar_async(sql, params)` | One value or null |
| `insert_async(sql, params)` | Insert, returns auto-increment id |
| `update_async(sql, params)` | Update/delete, returns affected rows |
| `startTransaction(fn)` | Ledger commits and multi-step writes; `fn(query)` returning `false` or throwing rolls back; resolves `true` when committed |

Anything else (`prepare`, `transaction` with a query array, `rawExecute`, convars such as `mysql_slow_query_warning`)
is **UNVERIFIED** and must be verified against `overextended.dev` and added to `docs/reference/fxserver-apis.md`
before use.

Known constraints (Framework-V): one statement per query (migrations are split into statements; no `DELIMITER` or
stored procedures); `oxmysql` may return `DATETIME` as number, `Date` or zone-less string, so all times are parsed as
UTC; transactions time out after about 30 s inside `oxmysql`
(source: `db.ts` comments and `fv-core/src/server/db/services/sql.ts`).

### 6.2 The timeout / fail-fast layer

All SQL goes through `openv-core`'s `DbAdapter`, never through `exports.oxmysql` directly:

- **Per-call deadline.** Every call has a deadline (defaults: reads 2 s, writes 3 s, transactions 5 s, migrations
  60 s; tunable by the `openv_db_*` convars in `reference/convars.md`, names fixed in contracts `DB_CONVARS`). The adapter races the `oxmysql` promise against the
  deadline. `oxmysql` cannot cancel a running query, so a timed-out call is **abandoned, not cancelled**: its late
  result is discarded and logged.
- **Ledger safety under timeouts.** Because an abandoned transaction may still commit, every ledger transaction has a
  unique idempotency key. A timed-out commit returns `{ ok: false, reason: 'db_timeout_unknown' }`; the ledger then
  reconciles by looking up the key before any retry, so money can never be posted twice.
- **Circuit breaker.** N consecutive failures or timeouts open the breaker: calls fail immediately with
  `db_unavailable` for a cool-down, then one probe query decides whether to close it. State changes go to
  `security_telemetry` and the console.
- **Fail fast, never queue money.** While the breaker is open, ledger transfers and config publishes are refused.
  Batched non-money flushes keep their dirty set in memory and retry after the breaker closes.
- **Slow-query log.** Calls over a threshold are logged with the SQL template (never parameter values) and the
  `correlationId`.
- **Parameters only.** `?` placeholders; identifiers (table/column names) only from constants.

### 6.3 Migrations

- Each resource ships `migrations/NNNN_snake_case.sql`; the build writes `migrations/index.json`
  (pattern: `E:\Framework-V\framework\resources\[core]\fv-core\src\server\db\services\migrations.ts`).
- `openv-core` applies pending files per resource on start, records `(resource, name, checksum, applied_at)` in
  `ov_schema_migrations`, and refuses to continue if an applied file's checksum changed.
- Migrations are forward-only and never edited after release. A failed migration stops that resource's start.
- Every OpenV table is prefixed `ov_` and owned by exactly one resource; `InnoDB`, `utf8mb4`, `DATETIME(3)` in UTC.

## 7. Testing workflow

- **Unit (vitest, CI):** `packages/*` and every `src/domain/` engine (ledger balancing and tax splits, RBAC
  resolution, rate limiter, spatial maths, config diff/rollback, migration ordering, doctor rules). Domain engines
  receive their I/O as injected interfaces, so tests use in-memory fakes.
- **Contract tests (CI):** every contract schema round-trips sample payloads; names are unique; every permission node
  has a risk tier and a docs entry.
- **Integration (local, Phase 1):** `pnpm server` with a local MariaDB; `openv-devtest` console commands drive each
  subsystem; `doctor` must be all PASS.
- **In-game (owner):** short numbered steps in each Task Gate.

## 8. Open items to verify in Phase 1

These are needed by the tooling or doctor but are **not yet verified**:

- `UNVERIFIED: OneSync / Node-version detection` for the doctor's runtime checks.
- `UNVERIFIED: GetResourcePath` (detect `package.json` above resources; inspect build output).
- `UNVERIFIED: oxmysql convars for slow-query logging`.
- `UNVERIFIED: Node fs write permissions for an output folder under server-data` (support bundle file output).
- `UNVERIFIED: GetResourceMetadata(resource, 'ui_page', 0)` runtime check. `GetResourceMetadata` itself is used in
  `E:\Framework-V\framework\resources\[domains]\fv-admin\src\server\admin\controllers\developer.ts`, but not with the
  `ui_page` key.
