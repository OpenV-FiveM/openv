---
title: Core Kernel Specification
description: The openv-core subsystems — sessions, persistence, ledger and taxes, RBAC, spatial registry, state-bag guard, RPC, telemetry and diagnostics.
sidebar:
  order: 2
---

# Core Kernel Specification (`openv-core`)

> **Status:** Signed off 2026-12-10 (Gate S0). Names of tables, events, nodes and commands below become binding
> once they are written into `@openv/contracts` in Phase 1. Anything marked `UNVERIFIED` must be verified before use.

## 0. Structure

```
resources/[core]/openv-core/
├── resource.config.ts
├── migrations/                     # ov_* tables owned by the kernel
└── src/
    ├── domain/                     # PURE: no FiveM globals, no oxmysql; unit-tested
    │   ├── session/  ledger/  tax/  rbac/  spatial/  ratelimit/  config/  telemetry/  doctor/  migrations/
    ├── runtime/                    # FXServer + oxmysql adapters that feed the domain engines
    │   ├── db/  rpc/  session/  state-guard/  telemetry-sink/  diagnostics/
    ├── server/<module>/{controllers,services,managers,exports}
    └── client/<module>/…           # client halves: RPC transport, zone mirror, thread manager
```

Every domain engine takes its dependencies (clock, id generator, repository, logger) as interfaces. Runtime adapters
implement them. This is what keeps `src/domain/` testable in CI.

**Boot order** (each step is a doctor check): config convars parsed → `oxmysql` connection
(`awaitConnection`) → kernel migrations → module migrations as modules start → caches warmed (RBAC roles, published
config, spatial registry, tax rules) → RPC transport opens → `doctor` summary printed. A FAIL in a critical step
stops the kernel and every dependent resource refuses to start (dependencies in the manifest).

---

## 1. Session lifecycle

### 1.1 Identifiers

| Id | Scope | Source |
| :--- | :--- | :--- |
| `source` | One connection, reusable by FXServer | Engine |
| `sessionId` | One connection, never reused (ULID) | `openv-core` at join |
| `accountId` | The human, one per `license:` identifier | `ov_accounts` |
| `characterId` | The character being played | `ov_characters`, owned by `openv-core` (table and service land in Phase 2; pattern: Framework-V `fv-core`) |

**Rule:** async work (DB flushes, timers, jobs) is keyed by `sessionId` / `characterId`, never by `source`. A `source`
is only resolved at the network boundary, and every handler receives a resolved `ctx`:

```ts
interface RequestContext {
  source: number;            // for replying only
  sessionId: SessionId;
  accountId: AccountId;
  characterId: CharacterId | null;
  principal: PrincipalId;    // character:<id> when playing, account:<id> otherwise
  correlationId: CorrelationId;
}
```

### 1.2 States

`connecting → joined → selecting → active → dropping → closed`

| Transition | Trigger (verified in Framework-V `fv-core` identity / characters) |
| :--- | :--- |
| `→ connecting` | `playerConnecting` with deferrals (temporary source) |
| `→ joined` | `playerJoining` (final source; session row created; identifiers loaded with `GetPlayerIdentifierByType`) |
| `→ selecting` | Character list sent; player in a private routing bucket |
| `→ active` | Character bound (`characterId` set); `characters:loaded` hook |
| `→ dropping` | `playerDropped`: dirty state flushed, owned buckets/zones/threads/views released |
| `→ closed` | Flush acknowledged or timed out (logged) |

A second connection on the same account drops the first. Sessions are persisted in `ov_sessions` (start, end,
reason, last position) for forensics.

**Built (Phase 1):** `connecting → joined → dropping → closed`, account and identifier storage, `ov_sessions`,
and the teardown registry (§10). Tables: `docs/reference/database.md`; command `sessions`:
`docs/reference/commands.md`.

---

## 2. Persistence (`oxmysql` adapter and migrations)

Rules are in `01-workspace-and-tooling.md` §6. Kernel-specific behaviour:

- **Repositories, not SQL in controllers.** Each kernel module has a repository in `runtime/db/` implementing the
  domain's port interface.
- **Write classes.**
  - *Atomic*: ledger transactions, config publishes, RBAC grants. One `startTransaction`, synchronous to the caller.
  - *Batched*: session heartbeats, character state, telemetry. Dirty sets flushed every N seconds (config), on drop
    and on shutdown (`txAdmin:events:scheduledRestart` warnings and `onResourceStop`). Failed batches are retried with backoff; after K
    failures the set is marked stuck, surfaced by the doctor, and never silently discarded.
- **Health.** The adapter exposes `{ breaker, p50, p95, timeouts, slowQueries }` to the doctor and support bundle.

### 2.1 Kernel tables (owned by `openv-core`)

| Table | Purpose |
| :--- | :--- |
| `ov_schema_migrations` | Applied migrations per resource with checksum |
| `ov_accounts`, `ov_account_identifiers` | Humans and every identifier/token seen (no IP addresses) |
| `ov_sessions` | One row per connection |
| `ov_principals` | Registry of non-character principals (societies, government, system) |
| `ov_characters` | Characters per account (Phase 2 migration; modules extend characters through `characters:*` hooks and their own tables, never by querying this one) |
| `ov_ledger_accounts` | Accounts: owner principal, kind, currency, balance cache, overdraft limit, frozen flag |
| `ov_ledger_transactions` | Header: id, category, idempotency key (unique), `correlation_id`, actor principal, memo, created_at |
| `ov_ledger_entries` | Lines: transaction id, account id, delta (signed BIGINT), resulting balance |
| `ov_rbac_role_members` | Role membership. Roles themselves are `rbac.roles` config records; `ov_rbac_roles` and `ov_rbac_role_nodes` are kept only for a one-time import (migration `0010`) |
| `ov_rbac_overrides` | Personal allow/deny with `expires_at`, `granted_by`, reason |
| `ov_config_records` | Versioned config (namespace, key, version, status, payload, schema version, author, correlation id) |
| `ov_spatial_zones` | Cache of published zones (source of truth is `ov_config_records`) |
| `ov_telemetry_events` | Four streams, partitioned by stream and day |
| `ov_bug_reports` | `/bug` snapshots |
| `ov_support_bundles` | Generated bundles when file output is unavailable |

Exact columns, types and indexes are written as migrations in Phase 1 and documented in `docs/reference/database.md`
in the same task.

---

## 3. Double-entry ledger and taxes

### 3.1 Model

- **Account kinds:** `cash`, `bank`, `society`, `treasury`, `escrow`, `system_mint`, `system_sink`.
- **Balance rule:** non-system accounts may not go below `-overdraftLimit` (default 0). `system_mint` is allowed to be
  negative (it is where money comes from); `system_sink` only grows.
- **Transaction rule:** ≥ 2 entries, `sum(delta) === 0`, all integers, all same currency, no account twice
  (except the explicit tax path), none frozen.
- **Categories** (`TransactionCategory`, defined in contracts): e.g. `transfer.p2p`, `purchase.retail`,
  `payroll.wage`, `tax.collected`, `fee.service`, `fine.government`, `mint.admin`, `sink.admin`, `reversal`.
  Final list is fixed in Phase 1 contracts.

### 3.2 API (shape; final in contracts)

```ts
ledger.transfer({
  from: LedgerAccountId,
  to: LedgerAccountId,
  gross: MinorUnits,                // integer > 0
  category: TransactionCategory,
  idempotencyKey: string,           // unique per intent; retries reuse it
  correlationId: CorrelationId,
  actor: PrincipalId,
  memo?: string,
}): Promise<Result<TransferReceipt, 'insufficient_funds' | 'account_frozen' | 'invalid_amount'
                                   | 'duplicate' | 'db_unavailable' | 'db_timeout_unknown'>>
```

There is no `add`, `remove` or `setBalance`. Admin money creation is `transfer` from `system_mint` with category
`mint.admin`, gated by a `critical`-tier RBAC node (name fixed in contracts; reason required). Corrections are `reversal` transactions that reference the
original; entries are never updated or deleted.

### 3.3 Commit algorithm (one `oxmysql` transaction)

1. Pure step: build entries from the request + published tax rules; assert balance and invariants.
2. `INSERT` the transaction header (unique idempotency key: a duplicate returns the original receipt).
3. Lock the involved account rows in **ascending id order** (`SELECT … FOR UPDATE`) to avoid deadlocks.
4. Check balances / overdraft / frozen; abort with a typed reason if violated.
5. `INSERT` entries with resulting balances; `UPDATE` balance caches.
6. Commit. Only after commit: update the in-memory cache, replicate the owner's visible balances, emit
   `ledger:transferred` (and `ledger:taxed`) telemetry.

### 3.4 Boundary taxes

- A tax rule: `{ id, category, payerType?, payeeType?, rateBps, minTax?, maxTax?, treasury: LedgerAccountId, enabled }`
  (basis points; integer maths only).
- The ledger picks the most specific enabled rule matching `(category, payer principal type, payee principal type)`.
  Default: no tax.
- Split: `tax = clamp(floor(gross × rateBps / 10 000), minTax, maxTax)`; payee receives `gross − tax`; treasury
  receives `tax`; payer pays `gross`. Rounding always favours the payer (floor).
- Tax rules are config records (`Draft → Publish`), so rate changes are versioned, audited and roll back cleanly.
  Phase 2's `openv-gov` owns the *policy* UI and treasury management; the kernel owns the *mechanism*.

### 3.5 Reconciliation

`doctor` runs a **trial balance**: the sum of all account balances must be 0 and every cached balance must equal
the sum of its entries (sampled on large databases, full on demand with `ledger verify`).

**Built (Phase 1):** transfers and reversals in one transaction with ordered row locks, idempotent retries, system
accounts seeded at boot, `ledger:*` telemetry, the doctor trial balance and the `ledger` console command (see
`docs/reference/ledger.md`). Tax rules are `economy.taxRules` config records, held in memory once published (no
separate cache table). The `critical` mint node is still console-only until the SDK exposes mints in Phase 2.

---

## 4. RBAC

### 4.1 Nodes

`domain.category.module.action`, lowercase, e.g. `economy.ledger.accounts.freeze`, `world.spatial.zones.publish`.
Wildcards only as a trailing `.*` (`economy.*`); a bare `*` is reserved for the console and the owner role. Every node
is declared in contracts with `{ node, description, riskTier }` and appears in
`docs/reference/permissions.md` (generated from contracts once `docs:gen` exists, see `04-public-docs-site.md` §4).

| Risk tier | Meaning | Extra requirements |
| :--- | :--- | :--- |
| `low` | Read-only or self-affecting | none |
| `elevated` | Affects other players or shared state | always recorded in `config_audit` / `security_telemetry` |
| `critical` | Money creation, RBAC changes, publishes, bans, destructive world edits | reason string required; a personal override of a `critical` node is capped at a configured max duration unless the granter also holds `system.rbac.grants.critical` |

### 4.2 Resolution

```
check(principal, node):
  1. active personal DENY matching node        → deny
  2. active personal ALLOW matching node       → allow
  3. role nodes (all roles of the account):
       any role DENY matching                  → deny
       any role ALLOW matching                 → allow
  4. default                                   → deny
```

"Matching" = exact node or a `.*` ancestor. "Active" = `expires_at` is null or in the future (checked against the
server clock; expired overrides are swept and recorded as `rbac:overrideExpired`). Source 0 (server console) is allowed
everything, and every console action is still recorded.

### 4.3 Grants

- Granting or revoking requires `system.rbac.grants.manage` **and** holding the node being granted (no escalation).
- Every change emits `rbac:granted` / `rbac:revoked` in `config_audit` with actor, target, node, expiry and reason.
- Roles are config records; membership changes are immediate and audited.
- Results are cached per session and invalidated on any change affecting that account.

**Built (Phase 1):** roles with parent inheritance (Framework-V `fv-core` permission groups), members, personal
overrides with expiry and sweep, no-escalation grants and role changes, `rbac:*` audit events, RPC/event
`permission` checks, the doctor owner check and the `role` / `perm` commands (see `docs/reference/permissions.md`).
Roles move to config records with the Control Plane.

---

## 5. Spatial registry

- **Shapes:** box (centre, size, heading), sphere/cylinder, polygon (2D points + min/max Z), combo. Pure geometry in
  `@openv/shared`, unit-tested (pattern: Framework-V's own PolyZone port in `framework/packages/shared/src/zones/`).
- **Source of truth:** published config records in namespace `spatial.zones`. Code may ship seed defaults only.
- **Server authority:** the server answers "is principal X in zone Y" from the server-side ped position
  (`GetPlayerPed` + `GetEntityCoords`, used server-side in
  `E:\Framework-V\framework\resources\[core]\fv-core\src\server\characters\services\play.ts`) and the bucket.
  Client enter/exit events are UX hints only and never authorise anything.
- **Client mirror:** clients receive the published zone set (keyed deltas, never one big blob) and run enter/exit
  checks in a managed thread that sleeps when no zone is near.
- **Ownership:** zones registered at runtime by a resource are released when it stops.
- **Index:** a grid index makes lookups O(zones in cell).

**Built (Phase 1):** shapes and the grid index in `@openv/shared` (written fresh; Framework-V's PolyZone port was the
pattern), the `spatial.zones` namespace with node `world.spatial.zones.publish`, server checks from the ped and
bucket, the paged client load plus `spatial:zoneChanged` deltas, and the `zone` / `zones` commands
(`docs/reference/spatial.md`). Zones registered at runtime by other resources (released on stop) come with the SDK.

---

## 6. Server-owned state-bag guard

Pattern from `E:\Framework-V\framework\resources\[core]\fv-core\src\server\state\managers\guard.ts`:

- Only the server writes replicated state, through `State.player/entity/global.set`. The client SDK has no `set`.
- **One writer per key:** the first resource to write a key owns it; a second writer is refused and logged.
- The guard registers one `AddStateBagChangeHandler` per guarded key. A value that differs from the last server
  write is put back on the next tick (the handler runs before the value is stored) and recorded in
  `security_telemetry` (`state:reverted`, rate-limited per bag) with the offending player from
  `GetPlayerFromStateBagName`.
- Keys are granular (`bank:cash`, `jobs:current`), never large JSON blobs. State bags are a replicated **copy**: server
  decisions always use the owning resource's in-memory data.
- Recommended convars (`server.cfg.example`, from `E:\Framework-V\server-data\server.cfg.example`):
  `sv_stateBagStrictMode true`, `sv_protectServerEntities true`, `sv_filterRequestControl 2`,
  `sv_enableNetworkedSounds false`, `sv_enableNetworkedScriptEntityStates false`. The doctor WARNs if they differ.
- **Built (Phase 1):** key and size rules, one writer per key (refused + `state:refused`), revert with
  `state:reverted`, cleanup on session end and `entityRemoved`, `state` (see `docs/reference/state.md`).

---

## 7. RPC multiplexer and rate limits

Pattern: `E:\Framework-V\docs\ARCHITECTURE.md` §6 and `fv-core/src/server/events/`.

- **One transport pair** of net events owned by `openv-core` (names fixed in contracts; proposed `openv:rpc` and
  `openv:evt`). Raw net events anywhere else fail `pnpm check`.
- **Envelope:** `{ id, name, payload, clientRef? }`. The server **always generates** the `correlationId`; a
  client-supplied ref is stored as `clientRef` for debugging only.
- **Contracts:** `defineRpc(name, { input, output, permission?, rateLimit?, timeoutMs? })` and
  `defineEvent(name, schema)` in the owning module's `shared/` folder; both sides import the same definition.
- **Pipeline per call:** size check → resolve session → rate limit → RBAC node → `zod/mini` parse in the owning
  resource → handler with `ctx` → validate output → reply. Each rejection returns a transport code
  (`rate_limited`, `forbidden`, `invalid_input`, `no_handler`, `handler_error`, `timeout`, `dropped`,
  `invalid_output`, `payload_too_large`, `no_session`, `invalid_request`) and is recorded in `security_telemetry`.
- **Rate limits:** token bucket per `(sessionId, name)` (defaults: 10/s RPC, 20/s events) plus a global per-session
  bucket (100/s); handler overrides allowed. Repeated violations escalate per a config policy (warn → kick), never
  silently.
- **Large payloads:** sent as latent events above a threshold (`TriggerLatentClientEvent`, used in
  `fv-core/src/server/events/services/transport.ts`).
- **Cleanup:** handlers are recorded with `GetInvokingResource` and removed when that resource stops; pending calls to
  a dropped player fail with `dropped`.
- **Server → server** never uses events; it uses typed exports through the SDK.
- **Built (Phase 1):** transport, envelopes, session resolution, size and token-bucket limits, schema checks, server
  correlation ids, server → client calls with `timeout` / `dropped`, timed actions, `ping` (see
  `docs/reference/rpc.md`). Per-call RBAC, `security_telemetry` and escalation land with their slices.
- **Server-checked clocks:** `ctx.startTimedAction(key, durationMs)` / `ctx.completeTimedAction(key)` returns
  `too_early` if the server-side duration has not elapsed.
- **Built (Phase 1):** transport, envelopes, session resolution, size and token-bucket limits, schema checks, server
  correlation ids, server → client calls with `timeout` / `dropped`, timed actions, `ping` (see
  `docs/reference/rpc.md`). Per-call RBAC, `security_telemetry` and escalation land with their slices.

---

## 8. Telemetry and `/bug`

- **API:** `telemetry.record(stream, name, { correlationId, actor, subject?, data })`. Names are
  `<module>:<pastTenseVerb>` and must be declared in contracts.
- **Pipeline:** in-memory ring buffer per stream → batched insert into `ov_telemetry_events` → optional sinks (console,
  webhook) configured per stream. Under DB failure the buffer keeps the newest N events and counts the dropped ones
  (reported by the doctor); `ledger` events are never dropped because the ledger tables themselves are the record.
- **Retention:** per-stream retention in config; `ledger` events are kept as long as the ledger.
- **`/bug`:** a player command that stores a snapshot: session, character, position, bucket, last N events from the
  player's ring buffer (with `correlationId`s), resource versions, and the player's free-text description. Returns a
  short bug id to give to staff. Rate-limited.
- **Privacy:** no IP addresses; identifiers in exports and bundles are hashed.
- **Stored log lines** (Framework-V `fv-core/src/server/logger/services/sink.ts`): console lines at or above a
  convar-set level (default `warn`) are batched into an `openv-core` table every few seconds, clipped and capped, so
  they survive a restart. A failing sink reports to the console only and never feeds itself.
- **Client error reports** (Framework-V `logger/controllers/client-errors.ts`): players' script errors arrive as a
  kernel RPC event, rate-limited per session, and are stored as `error` log lines with the session id.
- **Discord channels** (Framework-V `logger/services/discord.ts`): named channels (general log, errors, admin,
  connections, security, plus channels modules add later), one webhook convar each in `server.cfg` (never
  committed), falling back to the general log webhook. Posts are queued and paced to Discord's limit and sent in
  production only.
- **Built (Phase 1):** `ov_telemetry_events`, `ov_logs`, batched writes with put-back and counted drops, the stored
  log sink, client error reports, Discord channels, doctor checks (see `docs/reference/telemetry.md`), and `/bug`
  (F8 `bug <text>` through the `kernel:reportBug` RPC; staff read reports with `bugs`). Not yet:
  per-stream retention, partitioning by day (indexed by stream and time until retention lands).

---

## 9. Diagnostics

### 9.1 `doctor` (server console; also runs at boot)

Prints one line per check as `PASS` / `WARN` / `FAIL`, each non-PASS followed by a `FIX:` line. Initial checks:

| Area | Check |
| :--- | :--- |
| Runtime | Node 22 server runtime; game build enforced; OneSync on (detection APIs `UNVERIFIED`, see `reference/fxserver-apis.md`) |
| Convars | recommended security convars (§6); required OpenV convars present and valid |
| Database | `oxmysql` started and connected; server and DB clocks within 2 s; DB time zone UTC; `utf8mb4` |
| Migrations | every resource's migrations applied; no checksum drift; schema matches snapshot |
| Isolation | no `package.json`/`node_modules` above resources (`UNVERIFIED`, see `01` §8) |
| NUI | only `openv-ui` declares `ui_page` (`UNVERIFIED` runtime method; always enforced at build) |
| Dependencies | first-party resources started in dependency order; no unknown `openv-*` resource |
| Ledger | trial balance zero; no stuck batches |
| Config | every published record validates against its current schema |
| RBAC | at least one owner role member; no orphaned overrides |
| Telemetry | buffer healthy; dropped-event count |

`doctor --json` prints the same report as JSON for tools. Phase 1 runs it from the server console only; usage and current checks: `docs/reference/commands.md`.

### 9.2 `support-bundle`

Produces one redacted JSON document: OpenV and resource versions, FXServer build, doctor report, adapter health, last
N errors and `security_telemetry` events, migration state, config record versions (not payloads unless
`--with-config`). **Never included:** `mysql_connection_string`, `sv_licenseKey`, webhooks, tokens, IPs, raw
identifiers. Output goes to a file under `server-data/` if writable (`UNVERIFIED`, see `01` §8), otherwise into
`ov_support_bundles` with the console printing the bundle id.

**Built (Phase 1):** `support-bundle` stores bundles in `ov_support_bundles` (file output waits on the Node `fs`
verification) and prints them with `support-bundle show <id>`; redaction is pure and unit-tested
(`src/domain/diagnostics/redact.ts`). The FXServer build is not included until a way to read it is verified.

---

## 10. Teardown

Every handler, zone, bucket, timer, thread, state key, UI view and entity is registered with its owning resource
(`GetInvokingResource`) and session. On resource stop (`onResourceStop` on the server, `onClientResourceStop` on the
client) and player drop (`playerDropped`), the kernel releases what that owner created, in reverse creation order, and records anything that failed to release.
