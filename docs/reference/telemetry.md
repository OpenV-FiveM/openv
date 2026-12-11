---
title: Telemetry and Logging Reference
description: What OpenV records, where it is stored, which Discord channels it posts to and how to set them up.
---

# Telemetry and Logging Reference

OpenV keeps two records, both written by `openv-core` in batches every 2 seconds:

- **Telemetry events** (`ov_telemetry_events`): every state change, in one of four streams, with the
  `correlationId` that ties it to whatever caused it.
- **Log lines** (`ov_logs`): server console lines at or above `openv_log_db_level`, plus players' script errors.

Names and shapes live in `@openv/contracts` (`telemetry.ts`).

## Streams

| Stream | Holds |
| :--- | :--- |
| `ledger` | money movements (with the ledger slice) |
| `config_audit` | config and permission changes (with their slices) |
| `world_activity` | sessions and world changes |
| `security_telemetry` | rejected calls, forged state, timing violations |

## Events

| Event | Stream | Recorded when | Data |
| :--- | :--- | :--- | :--- |
| `ledger:accountOpened` | `ledger` | an account is opened | `owner`, `kind`; `subject` is `account:<id>` |
| `ledger:transferred` | `ledger` | a transfer or reversal commits | `transactionId`, `category`, `gross`, `net`, `tax`, `entries`, `memo` |
| `ledger:taxed` | `ledger` | a transfer took tax | `taxRuleId`, `tax` |
| `config:drafted` | `config_audit` | a config draft is created or edited | `namespace`, `key`, `version`, `changes` (count) |
| `config:published` | `config_audit` | a record is published or rolled back | `namespace`, `key`, `version`, `reason`, `changes`, `rolledBackFrom?`, `set?` (every `namespace:key` of its change set) |
| `config:discarded` | `config_audit` | a draft is thrown away | `namespace`, `key` |
| `rbac:granted` | `config_audit` | a personal override is granted | `pattern`, `effect`, `expiresAt`, `riskTier`, `reason` |
| `rbac:revoked` | `config_audit` | an override is revoked | `pattern`, `reason` |
| `rbac:roleAssigned` / `rbac:roleRemoved` | `config_audit` | someone joins or leaves a role | `role` |
| `rbac:overrideExpired` | `config_audit` | an override expired and was removed | `pattern`, `effect`, `grantedBy` |
| `command:used` | `world_activity` | any server-console command is run (before it runs) | `command`, `args` |
| `diagnostics:bundleCreated` | `world_activity` | a support bundle is stored | `withConfig`, `bytes` |
| `characters:created` | `world_activity` | a player created a character; `subject` is `character:<id>` | `stateId`, `name` |
| `characters:deleted` | `world_activity` | a player deleted a character | none |
| `characters:spawned` | `world_activity` | a character entered play | `stateId`, `spawn` |
| `characters:loggedOut` | `world_activity` | a character left play; `actor` is the player, a staff account, the console or `system:characters` | `stateId`, `reason` |
| `characters:afkKicked` | `world_activity` | a player idled on character selection too long and was kicked; `subject` is the account | `minutes` |
| `access:banned` | `security_telemetry` | a ban was issued; `subject` is the account or the identifier | `banId`, `reason`, `expiresAt`, `identifiers` |
| `access:unbanned` | `security_telemetry` | bans were lifted | `banIds` |
| `access:refused` | `security_telemetry` | a connection was refused; `subject` is the license | `name`, `reason` (`banned`, `whitelist`), `banId` |
| `jobs:created` | `config_audit` | `openv-gov` created a job; `subject` is `society:<job>` | `job`, `type`, `name`, `salary` |
| `jobs:changed` | `config_audit` | a job's name, salary, tier, owner, workplace, grade or flag changed; `subject` is `society:<job>` | `job`, `change`, and what changed |
| `jobs:given` | `world_activity` | a character was given a job (or a new grade); `subject` is the character | `stateId`, `job`, `workplace`, `grade` |
| `jobs:removed` | `world_activity` | a character lost a job | `stateId`, `job` |
| `example:greeted` | `world_activity` | `openv-example` answered `example:greet`; `actor` is `resource:openv-example` | `zones`, `note` |
| `diagnostics:bugReported` | `world_activity` | a player files a bug report; `subject` is `bug:<number>` | `length` |
| `session:started` | `world_activity` | a player joins | `name` |
| `routing:playerMoved` | `world_activity` | a player changed routing bucket through the kernel; `actor` is the resource, `system:console` or `system:routing` | `from`, `to` |
| `routing:bucketReleased` | `world_activity` | a managed bucket was released (by its owner, auto-release, its owner stopping, or the console) | `label`, `owner`, `players`, `deleted` |
| `session:ended` | `world_activity` | a player leaves or `openv-core` stops | `name`, `reason`, `minutes`, `dropMessage` |
| `realtime:ticketRefused` | `security_telemetry` | the realtime sidecar refused screen connections ([Realtime](/reference/realtime/#tickets)) | `reason` (`malformed`, `unknown`, `reused`, `expired`, `late`), `count` since the last report |
| `rpc:rejected` | `security_telemetry` | a call is refused ([RPC Reference](/reference/rpc/)) | `failure`, `suppressed`; `subject` is the call name |
| `state:reverted` | `security_telemetry` | a player's game changed guarded state ([Replicated State](/reference/state/)) | `subject` is `<bag> <key>` |
| `ui:progressRejected` | `security_telemetry` | a player's game reported a server-started progress action done before the server's clock allowed; `actor` is the calling resource | `source`, `label`, `durationMs`, `elapsedMs` |
| `state:refused` | `security_telemetry` | a second resource tried to write a key it doesn't own | `resource`; `subject` is the key |

Rejections are recorded at most once per 10 seconds per player, failure and call name; `suppressed` counts the ones in
between.

## Names staff see

Staff screens never show event names. Each event has a plain name in `TELEMETRY_EVENT_LABELS` (e.g.
`rbac:roleAssigned` → "Given a role") and each stream one in `TELEMETRY_STREAM_LABELS` (`world_activity` → "In
the city", `security_telemetry` → "Security", `config_audit` → "Settings and permissions", `ledger` → "Money").
A new event gets its plain name in the same change; the type check fails until it has one.

## If the database is down

Events and log lines wait in memory and are written once the database is back. A failed batch is put back in order.
Only beyond 50 000 waiting events (5 000 log lines) are the oldest dropped, and `doctor` reports how many
(`telemetry.storage` FAIL). Entries still waiting when `openv-core` stops are flushed once, best effort.

## Players' script errors

Error lines from `openv-core`'s client are sent to the server (event `kernel:clientError`), at most 5 a minute per
player, and stored as `error` log lines with scope `client:<scope>` and the player's session id.

## Discord

Posts go out only when `openv_environment` is `production`. Each channel has its own webhook convar; a channel
without one falls back to `openv_webhook_log`. Each webhook gets at most one message every 2 seconds (Discord's limit);
up to 200 wait, then the oldest are dropped and the doctor warns.

| Channel | Convar | Receives |
| :--- | :--- | :--- |
| `log` | `openv_webhook_log` | fallback for every channel below |
| `error` | `openv_webhook_error` | every `error` log line, including players' script errors |
| `admin` | `openv_webhook_admin` | `rbac:*` events, `config:published`, `config:discarded` |
| `connection` | `openv_webhook_connection` | `session:started`, `session:ended` |
| `security` | `openv_webhook_security` | `rpc:rejected`, `state:reverted`, `state:refused` |

Webhook URLs are secrets: put them in `server.cfg` only, never in a committed file or a bug report.

```cfg
set openv_environment "production"
set openv_webhook_log "https://discord.com/api/webhooks/…"
set openv_webhook_error "https://discord.com/api/webhooks/…"
```

## Not built yet

`/bug` snapshots, per-stream retention and partitioning by day arrive in later steps (docs/02 §8).
