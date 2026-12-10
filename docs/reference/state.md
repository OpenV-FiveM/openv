---
title: Replicated State Reference
description: How OpenV writes state bags, and how it stops players' games from forging them.
---

# Replicated State Reference

State bags copy small values (a job name, an on-duty flag) from the server to every player's game. In OpenV only the
server writes them, through `openv-core`'s guard. They are a **copy** for display: server decisions always use the
owning resource's own data.

## Rules

- **Keys** look like `<module>:<name>` in camelCase, e.g. `jobs:current`, `police:onDuty` (`invalid_key` otherwise).
- **Values** are small: at most 4 096 characters as JSON (`too_large`). Never store big JSON blobs.
- **One writer per key.** The first resource to write a key owns it. Another resource writing it is refused
  (`not_owner`), logged, and recorded as `state:refused`. When the owner stops, the key can be claimed again.
- **Targets:** a player with a live session, an existing entity, or global state (`no_target` otherwise).

## Forged writes

A player's game can write its own player bag and entities it controls, and the engine can't refuse it. OpenV watches
every key it has written: a value the server didn't write is put back on the next tick, logged at most once per
10 seconds per bag and key, and recorded as `state:reverted` in `security_telemetry` with the offending player's
session ([Telemetry Reference](/reference/telemetry/)). Global state can only be written by the server, so it needs no
watcher.

Set `sv_stateBagStrictMode true` as well (`doctor` checks it): it blocks most client writes before they reach
the guard.

## Cleanup

A player's guarded values are forgotten when their session ends, an entity's when it is removed.

## Not built yet

Other resources write state through the SDK in Phase 2.
