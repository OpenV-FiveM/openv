---
title: Convars Reference
description: Every server.cfg setting OpenV reads, its default, and the network-security convars doctor expects.
---

# Convars Reference

Set these in `server.cfg` with `set <name> <value>`. All are optional; an invalid or non-positive value falls back
to the default. The names are defined in `@openv/contracts` (`DB_CONVARS`).

## Database (`openv-core`)

See the [Database Reference](/reference/database/) for what each one does.

| Convar | Default | Unit |
| :--- | :--- | :--- |
| `openv_db_read_timeout_ms` | `2000` | ms, per read |
| `openv_db_write_timeout_ms` | `3000` | ms, per write |
| `openv_db_transaction_timeout_ms` | `5000` | ms, per transaction |
| `openv_db_migration_timeout_ms` | `60000` | ms, per migration statement |
| `openv_db_connect_timeout_ms` | `30000` | ms to wait for `oxmysql` to connect at boot |
| `openv_db_slow_query_ms` | `500` | ms; slower calls are logged |
| `openv_db_breaker_threshold` | `5` | consecutive failures that open the circuit breaker |
| `openv_db_breaker_cooldown_ms` | `10000` | ms the breaker stays open before a probe |

They are read when `openv-core` starts; restart it after changing one.

## Telemetry and logging (`openv-core`)

| Convar | Default | Notes |
| :--- | :--- | :--- |
| `openv_environment` | `development` | `production` turns on Discord posts |
| `openv_log_db_level` | `warn` | Lowest console level also stored in `ov_logs` |
| `openv_webhook_<channel>` | unset | Discord webhook per channel ([Telemetry Reference](/reference/telemetry/)). Secret |

## Realtime sidecar (`openv-core`)

Optional; unset means off. Details: [Realtime Reference](/reference/realtime/).

| Convar | Default | Notes |
| :--- | :--- | :--- |
| `openv_realtime_url` | unset | Where `openv-core` connects to the sidecar, e.g. `ws://127.0.0.1:30125` |
| `openv_realtime_secret` | unset | Shared with the sidecar's `OPENV_REALTIME_SECRET`. Secret |
| `openv_realtime_public_url` | `openv_realtime_url` | Where staff screens connect, e.g. `wss://live.example.com` |

## Permissions (`openv-core`)

| Convar | Default | Notes |
| :--- | :--- | :--- |
| `openv_rbac_max_critical_override_hours` | `24` | Longest personal override of a critical node (unless the granter holds `system.rbac.grants.critical`) |

## Required by OpenV

| Convar | Notes |
| :--- | :--- |
| `mysql_connection_string` | Read by `oxmysql`. Never share it or paste it into a bug report. |

## Network security (checked by `doctor`)

The doctor WARNs if any of these differ (`1`/`true` and `0`/`false` are treated alike). They make the server, not
clients, the authority over state bags, entities and sounds.

| Convar | Expected |
| :--- | :--- |
| `sv_stateBagStrictMode` | `true` |
| `sv_protectServerEntities` | `true` |
| `sv_filterRequestControl` | `2` |
| `sv_enableNetworkedSounds` | `false` |
| `sv_enableNetworkedScriptEntityStates` | `false` |

`server-data/server.cfg.example` already sets all of them.
