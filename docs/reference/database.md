---
title: Database Reference
description: How OpenV talks to MariaDB through oxmysql, its timeout and circuit-breaker rules, migrations, and every table openv-core owns.
---

# Database Reference

> **Status:** Phase 1, in progress. The adapter, the migration runner, the ledger tables and the account/session tables exist
> (`openv-core` `src/runtime/db/`, `src/domain/db/`, `src/domain/migrations/`, `migrations/`). Other kernel tables
> from [Core Kernel Specification §2.1](/02-core-kernel-spec/) are added by later migrations as their subsystems land.
> Design: [Workspace & Tooling §6](/01-workspace-and-tooling/).

## Requirements

- MariaDB with the upstream [`oxmysql`](https://overextended.dev/oxmysql) resource started **before** `openv-core`.
- `set mysql_connection_string "mysql://user:password@host/database?charset=utf8mb4"` in `server.cfg`.
- Database charset `utf8mb4`. Recommended: MariaDB time zone UTC (`default-time-zone = '+00:00'`). OpenV writes UTC
  times itself either way; the setting only affects `NOW()` in manual queries.

## The adapter

All SQL goes through `openv-core`'s `DbAdapter`. No resource calls `exports.oxmysql` directly, and `pnpm check`
rejects SQL strings outside `openv-core/src/runtime/db/` and `src/server/**/services/` folders.

| Call kind | Methods | Default deadline |
| :--- | :--- | :--- |
| read | `query`, `single`, `scalar` | 2 s |
| write | `insert` (returns the insert id), `update` (returns affected rows) | 3 s |
| transaction | `transaction(label, fn)`; `fn` returns `true` to commit, `false` to roll back | 5 s |
| migration | DDL run by the migration runner | 60 s |

Every call returns a `Result`. Expected failures never throw:

| Reason | Meaning |
| :--- | :--- |
| `db_unavailable` | The circuit breaker is open; the call was not attempted. |
| `db_timeout_unknown` | The deadline passed. `oxmysql` cannot cancel a query, so the call was **abandoned**: it may still complete. If it does, the console logs a late result. Writes that must not run twice (ledger) use idempotency keys. |
| `db_error` | The database returned an error; `message` has its text. |

**Circuit breaker.** After `openv_db_breaker_threshold` consecutive failures or timeouts (default 5) the breaker
opens and every call fails with `db_unavailable` for `openv_db_breaker_cooldown_ms` (default 10 s). Then one probe
call is let through: success closes the breaker, failure re-opens it. Transitions are logged to the console.

**Slow-query log.** A call slower than `openv_db_slow_query_ms` (default 500 ms) is logged as a warning with its SQL
template (whitespace collapsed, first 160 characters) and the `correlationId`. **Parameter values are never
logged.** All tuning convars are listed in the [Convars Reference](/reference/convars/).

## Migrations

- A resource ships `migrations/NNNN_snake_case.sql`. The build copies them next to the manifest and writes
  `migrations/index.json`, the sorted list of files.
- On start, `openv-core` creates `ov_schema_migrations`, then applies the files that are not yet recorded, in order,
  one statement at a time. Each file is recorded with the SHA-256 of its contents (line endings normalised to LF).
  Resources migrate one at a time.
- **Forward only.** The runner stops the resource and `doctor` reports FAIL when:
  - an applied file's checksum changed (`checksum_drift`): add a new migration instead of editing one;
  - an applied file is no longer shipped (`unknown_applied`);
  - a new file sorts before one that is already applied (`out_of_order`): renumber it.
- **Write every statement idempotently** (`CREATE TABLE IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`, …). MariaDB
  commits DDL immediately, so a file that fails halfway is re-run from the top on the next start.
- One statement per query: no `DELIMITER`, stored procedures or triggers. Comments (`--`, `#`, `/* */`) are fine.
- Every table is prefixed `ov_`, owned by exactly one resource, `InnoDB`, `utf8mb4`, with times as `DATETIME(3)` UTC.

## Module tables

Modules create their own tables through `Db.migrate()` ([SDK: Database](/reference/sdk/#database)), named
`ov_<module>_*`. The kernel refuses module SQL that names a table the module doesn't own.

### `ov_example_greetings` (`openv-example`, migration `0001_create_example_greetings.sql`)

| Column | Type | Notes |
| :--- | :--- | :--- |
| `account_id` | `INT UNSIGNED` | Primary key; the account that greeted |
| `greetings` | `INT UNSIGNED` | How many times |
| `last_at` | `DATETIME(3)` | Last greeting (UTC) |

### `ov_gov_jobs` (`openv-gov`, migration `0001_create_jobs.sql`)

| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | `VARCHAR(32)` | Primary key, e.g. `police`; ledger principal `society:<id>` |
| `type` | `ENUM` | `government` or `company` |
| `name` | `VARCHAR(64)` | Shown to players |
| `salary` | `BIGINT` | Minor units, per job (not per grade) |
| `salary_tier` | `INT UNSIGNED` | Multiplier, default 1 |
| `owner_state_id` | `INT UNSIGNED` | A company's owner, or `NULL` |
| `created_at`, `updated_at` | `DATETIME(3)` | UTC |

### `ov_gov_workplaces` (`openv-gov`, migration `0001_create_jobs.sql`)

| Column | Type | Notes |
| :--- | :--- | :--- |
| `job_id`, `id` | `VARCHAR(32)` | Primary key; deleted with the job |
| `name` | `VARCHAR(64)` | e.g. "Los Santos Police Department" |

### `ov_gov_grades` (`openv-gov`, migration `0001_create_jobs.sql`)

| Column | Type | Notes |
| :--- | :--- | :--- |
| `job_id`, `workplace_id`, `id` | `VARCHAR(32)` | Primary key; `workplace_id` is `''` for a job without workplaces |
| `name` | `VARCHAR(64)` | e.g. "Chief of Police" |
| `level` | `SMALLINT UNSIGNED` | 0–100 |
| `permissions` | `TEXT` | JSON array of `JOB_PERMISSIONS` flags |

### `ov_gov_members` (`openv-gov`, migration `0001_create_jobs.sql`)

| Column | Type | Notes |
| :--- | :--- | :--- |
| `state_id`, `job_id` | | Primary key: one entry per job per character |
| `workplace_id`, `grade_id` | `VARCHAR(32)` | Where and at which grade |
| `joined_at` | `DATETIME(3)` | UTC |

## Tables owned by `openv-core`

### `ov_schema_migrations`

| Column | Type | Notes |
| :--- | :--- | :--- |
| `resource` | `VARCHAR(64)` | Primary key with `name` |
| `name` | `VARCHAR(128)` | File name, e.g. `0001_create_ledger.sql` |
| `checksum` | `CHAR(64)` | SHA-256 hex of the file (LF line endings) |
| `applied_at` | `DATETIME(3)` | UTC |

### `ov_ledger_accounts` (migration `0001_create_ledger.sql`)

| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` auto-increment | `LedgerAccountId` |
| `owner` | `VARCHAR(80)` | `PrincipalId`, e.g. `character:42`. Indexed with `kind` |
| `kind` | `VARCHAR(16)` | A ledger account kind ([Ledger Reference](/reference/ledger/)) |
| `currency` | `CHAR(3)` | |
| `balance` | `BIGINT` | Minor units. Cache of the sum of the account's entries |
| `overdraft_limit` | `BIGINT` | Default 0 |
| `frozen` | `TINYINT(1)` | Default 0 |
| `created_at`, `updated_at` | `DATETIME(3)` | UTC |

### `ov_ledger_transactions`

| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` auto-increment | `LedgerTransactionId` |
| `idempotency_key` | `VARCHAR(128)` | **Unique.** A retry with the same key returns the original receipt |
| `correlation_id` | `CHAR(26)` | ULID. Indexed |
| `category` | `VARCHAR(32)` | A transaction category |
| `actor` | `VARCHAR(80)` | `PrincipalId` that caused it |
| `gross`, `tax` | `BIGINT` | Minor units; `tax` defaults to 0 |
| `tax_rule_id` | `VARCHAR(64)` NULL | The tax rule applied |
| `reverses` | `BIGINT UNSIGNED` NULL | Only on `reversal` transactions. **Unique** (a transaction can be reversed once). Foreign key to `id` |
| `memo` | `VARCHAR(255)` NULL | |
| `created_at` | `DATETIME(3)` | UTC. Indexed |

### `ov_ledger_entries`

| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` auto-increment | |
| `transaction_id` | `BIGINT UNSIGNED` | Foreign key to `ov_ledger_transactions.id` |
| `account_id` | `BIGINT UNSIGNED` | Foreign key to `ov_ledger_accounts.id`. Indexed with `id` for statements |
| `delta` | `BIGINT` | Signed minor units. The entries of one transaction sum to 0 |
| `balance_after` | `BIGINT` | The account balance after this entry |

Entries and transactions are never updated or deleted; corrections are `reversal` transactions.

### `ov_accounts` (migration `0002_create_sessions.sql`)

One row per human, keyed by their `license:` identifier.

| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` auto-increment | `AccountId` |
| `license` | `VARCHAR(160)` | **Unique** |
| `name` | `VARCHAR(64)` | Last player name seen (display only, control characters removed) |
| `created_at`, `last_seen_at` | `DATETIME(3)` | UTC |

### `ov_account_identifiers`

Every identifier and hardware token an account has connected with. **IP addresses are never stored.**

| Column | Type | Notes |
| :--- | :--- | :--- |
| `account_id` | `BIGINT UNSIGNED` | Primary key with `value`. Foreign key to `ov_accounts.id` |
| `value` | `VARCHAR(160)` | e.g. `discord:123`, or a token. Indexed (find accounts by identifier) |
| `kind` | `VARCHAR(10)` | `identifier` or `token` |
| `first_seen_at`, `last_seen_at` | `DATETIME(3)` | UTC |

### `ov_sessions`

One row per connection, for forensics. FXServer's `source` is **not** stored: it is reused.

| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | `CHAR(26)` | `SessionId` (ULID) |
| `account_id` | `BIGINT UNSIGNED` | Foreign key to `ov_accounts.id` |
| `correlation_id` | `CHAR(26)` | Ties the connect, join and drop log lines together |
| `name` | `VARCHAR(64)` | Player name at connect |
| `started_at` | `DATETIME(3)` | UTC |
| `ended_at` | `DATETIME(3)` NULL | UTC; `NULL` while the session is live. Indexed |
| `end_reason` | `VARCHAR(16)` NULL | `dropped`, `replaced` (same account joined again), `kernel_stopped` (openv-core stopped), `not_closed` (left open by a crash; closed at the next boot) |
| `drop_message` | `VARCHAR(255)` NULL | FXServer's drop reason text |
| `last_x`, `last_y`, `last_z` | `DECIMAL(9,2)` NULL | Where the player was when they left, if known |

### `ov_telemetry_events` (migration `0003_create_telemetry.sql`)

| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` auto-increment | |
| `stream` | `VARCHAR(32)` | One of the four streams. Indexed with `created_at` |
| `name` | `VARCHAR(64)` | e.g. `session:started` ([Telemetry Reference](/reference/telemetry/)) |
| `correlation_id` | `CHAR(26)` | ULID. Indexed |
| `actor` | `VARCHAR(80)` NULL | `PrincipalId` |
| `subject` | `VARCHAR(80)` NULL | What it happened to, e.g. a call name |
| `session_id` | `CHAR(26)` NULL | Indexed with `created_at` |
| `data` | `LONGTEXT` NULL | JSON, at most 16 000 characters |
| `created_at` | `DATETIME(3)` | UTC |

Also indexed by `(actor, id)` and `(subject, id)` (migration `0011_index_telemetry_people.sql`) for a player's
Activity in the Control Plane.

### `ov_logs`

| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` auto-increment | |
| `level` | `VARCHAR(8)` | `debug`, `info`, `warn` or `error`. Indexed with `created_at` |
| `scope` | `VARCHAR(64)` | e.g. `db`, `session`, `client:rpc` |
| `message` | `VARCHAR(1024)` | |
| `fields` | `LONGTEXT` NULL | JSON |
| `session_id` | `CHAR(26)` NULL | Set for players' script errors. Indexed with `created_at` |
| `created_at` | `DATETIME(3)` | UTC |

### `ov_rbac_roles` (migration `0004_create_rbac.sql`)

No longer read once a role record is published: roles are `rbac.roles` [config records](/reference/config/#rbacroles).
This table and `ov_rbac_role_nodes` stay only so roles edited here before are imported once at boot.

| Column | Type | Notes |
| :--- | :--- | :--- |
| `name` | `VARCHAR(32)` | Primary key, e.g. `admin` |
| `label` | `VARCHAR(64)` | Display name |
| `parent` | `VARCHAR(32)` NULL | Role whose patterns this one inherits |
| `created_at` | `DATETIME(3)` | UTC |

### `ov_rbac_role_nodes`

| Column | Type | Notes |
| :--- | :--- | :--- |
| `role` | `VARCHAR(32)` | Primary key with `pattern`; deleted with the role |
| `pattern` | `VARCHAR(96)` | Node, `prefix.*` or `*` |
| `effect` | `VARCHAR(5)` | `allow` or `deny` |

### `ov_rbac_role_members`

| Column | Type | Notes |
| :--- | :--- | :--- |
| `account_id` | `BIGINT UNSIGNED` | Primary key with `role` |
| `role` | `VARCHAR(32)` | Indexed; an `rbac.roles` record key (no foreign key since migration `0010_roles_as_config.sql`) |
| `granted_by` | `VARCHAR(80)` | `PrincipalId` |
| `created_at` | `DATETIME(3)` | UTC |

### `ov_rbac_overrides`

| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` auto-increment | |
| `account_id` | `BIGINT UNSIGNED` | **Unique** with `pattern` |
| `pattern` | `VARCHAR(96)` | |
| `effect` | `VARCHAR(5)` | `allow` or `deny` |
| `expires_at` | `DATETIME(3)` NULL | UTC; NULL never expires. Indexed |
| `granted_by` | `VARCHAR(80)` | `PrincipalId` |
| `reason` | `VARCHAR(255)` | |
| `created_at` | `DATETIME(3)` | UTC |

### `ov_config_records` (migration `0005_create_config_records.sql`)

Append-only history of [config records](/reference/config/). A row's payload never changes after it leaves `draft`.

| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` auto-increment | |
| `namespace` | `VARCHAR(64)` | Indexed with `status` |
| `record_key` | `VARCHAR(64)` | **Unique** with `namespace` and `version` |
| `version` | `INT UNSIGNED` | Counts up per key |
| `status` | `VARCHAR(10)` | `draft`, `published`, `superseded`, `discarded` |
| `payload` | `LONGTEXT` | JSON: what differs from the seed default |
| `schema_version` | `SMALLINT UNSIGNED` | |
| `author` | `VARCHAR(80)` | `PrincipalId` |
| `correlation_id` | `CHAR(26)` | Indexed |
| `reason` | `VARCHAR(255)` NULL | Required to publish |
| `created_at` | `DATETIME(3)` | UTC |
| `published_at` | `DATETIME(3)` NULL | UTC |

### `ov_support_bundles` (migration `0006_create_support_bundles.sql`)

| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | `CHAR(26)` | ULID, primary key |
| `created_by` | `VARCHAR(80)` | `PrincipalId` |
| `with_config` | `TINYINT(1)` | Whether config payloads are included |
| `size_bytes` | `INT UNSIGNED` | |
| `content` | `LONGTEXT` | Redacted JSON |
| `created_at` | `DATETIME(3)` | UTC, indexed |

### `ov_bug_reports` (migration `0007_create_bug_reports.sql`)

| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | Auto-increment primary key: the number the player gives to staff |
| `session_id` | `CHAR(26)` | The reporter's session |
| `account_id` | `BIGINT UNSIGNED` | The reporter's account; indexed with `created_at` |
| `correlation_id` | `CHAR(26)` | The `kernel:reportBug` call; also on the `diagnostics:bugReported` event |
| `description` | `VARCHAR(1000)` | The player's text |
| `snapshot` | `LONGTEXT` | Redacted JSON: position, routing bucket, zones, the session's last 20 telemetry events, started resources and versions. No IP addresses |
| `created_at` | `DATETIME(3)` | UTC, indexed |

### `ov_characters` (migration `0008_create_characters.sql`)

| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | Auto-increment primary key |
| `account_id` | `BIGINT UNSIGNED` | Owner; foreign key to `ov_accounts`; indexed with `deleted_at` |
| `state_id` | `INT UNSIGNED` | Player-facing, unique, never reused |
| `first_name`, `last_name` | `VARCHAR(32)` | Capitalised on create |
| `dob` | `DATE` | |
| `gender` | `ENUM('male','female')` | |
| `position` | `JSON NULL` | `{x, y, z, heading}` in the shared world (written from part 2) |
| `health`, `armour` | `SMALLINT` | Defaults 200 and 0 (written from part 2) |
| `metadata` | `JSON NULL` | Kernel-owned extras |
| `created_at` | `DATETIME(3)` | UTC |
| `last_played_at` | `DATETIME(3) NULL` | Last spawn |
| `deleted_at` | `DATETIME(3) NULL` | Soft delete |

### `ov_bans` (migration `0009_create_bans.sql`)

| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | Auto-increment primary key: the ban number players quote |
| `account_id` | `BIGINT UNSIGNED NULL` | The banned account; null for a ban on a raw identifier |
| `reason` | `VARCHAR(255)` | Shown to the player |
| `issued_by` | `VARCHAR(80)` | Principal, e.g. `system:console` |
| `correlation_id` | `CHAR(26)` | Also on `access:banned` |
| `created_at` | `DATETIME(3)` | UTC |
| `expires_at` | `DATETIME(3) NULL` | Null = permanent |
| `revoked_at`, `revoked_by` | `DATETIME(3) NULL`, `VARCHAR(80) NULL` | Set when lifted; bans are never deleted |

### `ov_ban_identifiers` (migration `0009_create_bans.sql`)

| Column | Type | Notes |
| :--- | :--- | :--- |
| `ban_id` | `BIGINT UNSIGNED` | Part of the primary key; foreign key to `ov_bans` |
| `value` | `VARCHAR(160)` | An identifier or hardware token the ban matches; indexed |
