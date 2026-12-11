---
title: OpenV
description: OpenV is a public, MIT-licensed, server-authoritative FiveM framework written in TypeScript, and the complete roleplay server built on it.
---

# OpenV

OpenV is a public, MIT-licensed FiveM framework written in TypeScript, and the complete roleplay server built on it.
The server is the authority: clients only send requests, and the server checks every one of them.

> **Status:** Phases 1 (core kernel) and 2 (SDKs, characters, jobs) signed off; Phase 3 (UI and Control Plane)
> in progress. Nothing is released or playable yet.

## What is built

The kernel resource `openv-core`, driven from the server console:

- **Database layer:** every query has a deadline, failures trip a circuit breaker, and migrations run at boot.
- **Sessions and RPC:** every client request is validated, rate limited and permission checked.
- **Double-entry ledger:** money is whole cents, every transfer balances to zero and carries a category, and taxes
  come from published tax rules.
- **Permissions:** roles, per-account overrides and expiring grants.
- **Versioned config:** Draft → Publish with a reason, and one-step rollback.
- **Zones:** the server decides who is inside a zone, per routing bucket.
- **State-bag guard:** client writes to server-owned keys are reverted.
- **Telemetry:** four streams in the database, plus Discord logs in production.
- **Diagnostics:** `doctor` and `support-bundle`.
- **`openv-devtest`:** plays a cheating client so you can watch the kernel refuse it.

## Where to start

- [Feature catalogue](/feature-catalogue/): every system the finished server ships, and its phase.
- [Roadmap](/05-roadmap/): the phases and their exit criteria.
- [Vision and architecture](/00-vision-and-architecture/), then [workspace and tooling](/01-workspace-and-tooling/).
- [Console commands](/reference/commands/): what you can run today.
- [Decisions log](/decisions/): every owner decision, newest first.

The source is on [GitHub](https://github.com/OpenV-FiveM/openv). Each resource has its own repository, stitched into
the hub as git submodules.
