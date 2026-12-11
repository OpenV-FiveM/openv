---
title: Permissions Reference
description: Permission node format, wildcards, resolution order, risk tiers, grant rules and every node OpenV declares.
---

# Permissions Reference

> **Status:** Phase 1. Roles, personal overrides with expiry, the `role` and `perm` console commands and
> permission checks on RPC calls are built. Other resources check permissions through the SDK in Phase 2. Design:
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

## Roles

Roles hold allow and deny patterns and may inherit a parent role's patterns. Accounts can hold several roles.
OpenV starts with:

| Role | Inherits | Patterns |
| :--- | :--- | :--- |
| `moderator` | | none yet |
| `admin` | `moderator` | `system.rbac.grants.manage` |
| `owner` | `admin` | `*` (everything) |

Adding or removing someone needs `system.rbac.roles.assign` and every pattern the role (with its parents) gives.
`doctor` warns while nobody holds `owner`. The Control Plane's [Roles section](/reference/control-plane/#roles) does
the same as the `role` and `perm` commands, under the same rules. Editing what a role itself holds is still done in
the database; it moves to versioned config records later in Phase 3.

## Personal overrides

An override allows or denies one pattern for one account, with an optional expiry. Granting the same pattern again
replaces the earlier override. Rules on top of the refusals above:

- `*` can't be granted to a person (`reserved_pattern`); only the `owner` role holds it.
- An exact node must be declared below (`unknown_node`). A wildcard counts as `critical`.
- Critical overrides last at most `openv_rbac_max_critical_override_hours` (default 24) unless the granter holds
  `system.rbac.grants.critical`.
- Expired overrides are removed within a minute and recorded as `rbac:overrideExpired`.

Every grant, revoke and role change is recorded in `config_audit` and posted to the Discord `admin` channel in
production ([Telemetry Reference](/reference/telemetry/)).

## Calls that need a permission

An RPC or client event declared with `permission` is refused with `forbidden` (and recorded as `rpc:rejected`) when
the caller's account doesn't hold the node ([RPC Reference](/reference/rpc/)).

## Nodes

| Node | Risk tier | Resource | Description |
| :--- | :--- | :--- | :--- |
| `system.rbac.grants.manage` | `critical` | `openv-core` | Grant and revoke personal permission overrides (only for nodes you hold yourself). |
| `system.rbac.roles.assign` | `critical` | `openv-core` | Add people to roles and remove them (only roles whose nodes you hold yourself). |
| `system.rbac.grants.critical` | `critical` | `openv-core` | Grant critical-tier overrides longer than the configured maximum duration, or permanently. |
| `economy.ledger.taxes.publish` | `critical` | `openv-core` | Draft, publish, discard and roll back boundary tax rules (economy.taxRules config records). |
| `world.spatial.zones.publish` | `critical` | `openv-core` | Draft, publish, discard and roll back zones (spatial.zones config records). |
| `players.access.server.join` | `low` | `openv-core` | Join the server while the whitelist (access.rules) is on. |
| `players.access.rules.publish` | `critical` | `openv-core` | Draft, publish, discard and roll back access rules (access.rules: the whitelist switch). |
| `players.characters.rules.publish` | `critical` | `openv-core` | Draft, publish, discard and roll back character rules (characters.rules config records). |
| `players.characters.spawns.publish` | `critical` | `openv-core` | Draft, publish, discard and roll back default spawn points (characters.spawnPoints config records). |
| `players.characters.afk.exempt` | `low` | `openv-core` | Never be kicked for idling on character selection. |
| `players.characters.limit.bypass` | `low` | `openv-core` | Have up to 100 characters instead of the characters.rules limit. |
| `system.kernel.diagnostics.probe` | `low` | `openv-core` | Call kernel:permissionProbe (used by openv-devtest to prove permission checks on RPCs). |
| `system.diagnostics.doctor.read` | `low` | `openv-control-plane` | See the Doctor section of the Control Plane (the doctor checks). |
| `system.rbac.roles.read` | `low` | `openv-control-plane` | See the Roles section: roles, and the roles and personal overrides of any account. Changing them needs the RBAC nodes as well. |
| `system.players.sessions.read` | `low` | `openv-control-plane` | See the Players section: who is online, their account, character and session (read-only). |
| `world.example.settings.publish` | `elevated` | `openv-example` | Draft, publish and roll back openv-example settings (example.settings). |
