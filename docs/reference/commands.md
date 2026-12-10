---
title: Console Commands Reference
description: Server console commands provided by OpenV, what they print and who may run them.
---

# Console Commands Reference

Command names are defined in `@openv/contracts` (`KERNEL_COMMANDS`).

## `openv:doctor`

```text
openv:doctor
openv:doctor --json
```

**Who:** the server console only (txAdmin's live console counts). Players get no output in Phase 1. Staff access
through RBAC arrives with RBAC storage.

Prints one line per check as `PASS`, `WARN` or `FAIL`. Each non-PASS line is followed by a `FIX:` line, and the last
line is a summary. `--json` prints the same report as JSON for tools. It also runs once when `openv-core` boots.

Checks today (more join as subsystems are built; full list in
[Core Kernel Specification §9.1](/02-core-kernel-spec/)):

| Area | Check |
| :--- | :--- |
| `kernel` | FAIL if `openv-core` did not finish booting, with the reason |
| `database` | a probe query succeeds; server and database clocks within 2 s; session time zone UTC; database charset `utf8mb4` |
| `database` | circuit breaker closed; query count, p50 / p95 latency, timeouts, errors and slow queries since start |
| `migrations` | per resource: applied, none pending, no checksum drift |
| `convars` | the [network security convars](/reference/convars/) |

Example:

```text
PASS database   connected, probe 2 ms
PASS database   clocks agree (14 ms apart)
WARN database   session time zone is UTC+1h
     FIX: set default-time-zone = '+00:00' in the MariaDB config (OpenV writes UTC; this only affects manual queries)
PASS database   database charset is utf8mb4
PASS database   4 queries, p50 1 ms, p95 3 ms, 0 timeouts, 0 errors, 0 slow
PASS migrations openv-core: 1 applied, none pending
PASS convars    server-authoritative network convars set
WARN: 6 pass, 1 warn, 0 fail
```

## `openv:sessions`

```text
openv:sessions
```

**Who:** the server console only.

Lists every live session: the player's current server id (`source`), account id, session state, minutes online,
session id and name.

```text
source  account  state     minutes  session                     name
1       1        joined    3        01KC0Q4M3V7X8Y9Z0A1B2C3D4E  Bob
1 live session
```

## `openv:ping`

```text
openv:ping <source>      (server console)
openv:ping [count]       (F8 console in game)
```

**Who:** the server console, or any player from their own F8 console.

From the server console it calls the player with that server id (`kernel:probe`) and prints how long the answer
took, or why it failed (`timeout`, `dropped`). From F8 it sends `count` calls (1 to 50, default 1) to the server
(`kernel:ping`) at once and prints how they ended. More than 10 at once shows `rate_limited` answers, which also
appear once in the server console.

```text
ping x15 in 48 ms: ok 10, rate_limited 5 | session 01KC0Q4M3V7X8Y9Z0A1B2C3D4E, account 1
```

## `openv:state`

```text
openv:state <source>               show a player's guarded state
openv:state <source> <key> <value> set a key on that player (for testing)
```

**Who:** the server console only.

The value is read as JSON when it parses (`5`, `true`, `"text"`, `{"a":1}`), otherwise as plain text. Keys follow
the rules in the [Replicated State Reference](/reference/state/); a refused write prints the reason.

```text
openv:state 1 ov:job police
set ov:job = "police"
```
