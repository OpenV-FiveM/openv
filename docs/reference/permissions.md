---
title: Permissions Reference
description: Permission node format, wildcards, resolution order, risk tiers, grant rules and every node OpenV declares.
---

# Permissions Reference

> **Status:** Phase 1, in progress. The resolution and grant rules exist and are unit-tested
> (`openv-core` `src/domain/rbac/`); storage, commands and exports are not built yet. Design:
> [Core Kernel Specification §4](/02-core-kernel-spec/). Once `pnpm docs:gen` exists, the node table below is
> generated from `@openv/contracts`.

## Node format

- A node is exactly four dot-separated segments, `domain.category.module.action`, each starting with a lowercase
  letter (camelCase allowed): `economy.ledger.accounts.freeze`.
- Roles and personal overrides hold **patterns**: an exact node, a trailing wildcard of one to three segments
  (`economy.*`, `economy.ledger.*`, `economy.ledger.accounts.*`), or `*` (everything; console and owner role only).
- Anything else (`economy.ledger`, `*.ledger`, `economy.*.freeze`) is invalid and is always denied.

## Resolution order

1. Server console (source 0) → **allow** (still recorded).
2. Any active personal **deny** that matches → deny.
3. Any active personal **allow** that matches → allow.
4. Any role **deny** that matches → deny.
5. Any role **allow** that matches → allow.
6. Otherwise → **deny**.

"Active" means the override has no expiry or expires in the future (server clock). Expired overrides are removed and
recorded as `rbac:overrideExpired`.

## Risk tiers

| Tier | Meaning | Extra requirements |
| :--- | :--- | :--- |
| `low` | Read-only or self-affecting | none |
| `elevated` | Affects other players or shared state | always recorded |
| `critical` | Money creation, RBAC changes, publishes, bans, destructive world edits | reason required; personal overrides capped in duration |

## Granting personal overrides

A grant (or revoke) is refused with:

| Refusal | When |
| :--- | :--- |
| `invalid_pattern` | the pattern is not a valid node or wildcard |
| `already_expired` | the expiry is not in the future |
| `forbidden` | the granter lacks `system.rbac.grants.manage` |
| `escalation` | the granter does not hold the whole pattern themselves (an allow must cover it and no deny may reach into it) |
| `reason_required` | a critical grant has no reason |
| `duration_exceeded` | a critical grant is permanent or longer than the configured maximum, and the granter lacks `system.rbac.grants.critical` |

## Nodes

| Node | Risk tier | Resource | Description |
| :--- | :--- | :--- | :--- |
| `system.rbac.grants.manage` | `critical` | `openv-core` | Grant and revoke personal permission overrides (only for nodes you hold yourself). |
| `system.rbac.grants.critical` | `critical` | `openv-core` | Grant critical-tier overrides longer than the configured maximum duration, or permanently. |
