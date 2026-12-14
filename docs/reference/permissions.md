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
Roles are `rbac.roles` [config records](/reference/config/#rbacroles), one per role, so they are drafted, published,
rolled back and audited like any other config. OpenV ships these as seed defaults:

| Role | Inherits | Patterns |
| :--- | :--- | :--- |
| `moderator` | | none yet |
| `admin` | `moderator` | `system.rbac.grants.manage` |
| `owner` | `admin` | `*` (everything) |

Adding or removing someone needs `system.rbac.roles.assign` and every pattern the role (with its parents) gives.
`doctor` warns while nobody holds `owner`. The Control Plane's [Roles section](/reference/control-plane/#roles) does
the same as the `role` and `perm` commands, under the same rules.

Editing a role (its label, parent, patterns, or switching it off) needs `system.rbac.roles.publish`. A publish is
refused when:

- the role inherits itself, a role that doesn't exist, a disabled role, or makes a loop;
- a pattern is listed twice, or an exact node isn't declared;
- any role other than `owner` holds `*`, or `owner` loses `allow *` or is disabled;
- a role is disabled while an enabled role still inherits it;
- the change gives the role's members something **you** don't hold: every new allow (inherited ones included) and
  every removed deny must be a pattern you hold yourself.

A disabled role gives nothing and can't be assigned; its members keep the membership, so switching it back on
restores them. Before roles were config records they lived in `ov_rbac_roles` and `ov_rbac_role_nodes`: until a
role record is published, any role there that differs from the seeds is imported once at boot (as the console, with
the reason "Imported from the old role tables").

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

| Node | Name staff see | Risk tier | Resource | What it allows |
| :--- | :--- | :--- | :--- | :--- |
| `system.rbac.grants.manage` | Give people personal permissions | `critical` | `openv-core` | Give one person an extra permission, or block one, on top of their roles. You can only give what you have yourself. |
| `system.rbac.roles.publish` | Edit roles | `critical` | `openv-core` | Create roles and change what each one can do. You can only add permissions you have yourself. |
| `system.rbac.roles.assign` | Add people to roles | `critical` | `openv-core` | Put people in a staff role or take them out. Only roles whose permissions you have yourself. |
| `system.rbac.grants.critical` | Give high-risk permissions for longer | `critical` | `openv-core` | Give someone a high-risk permission for longer than the usual limit, or forever. |
| `economy.ledger.taxes.publish` | Edit tax rules | `critical` | `openv-core` | Change the taxes taken from payments. |
| `world.spatial.zones.publish` | Edit zones | `critical` | `openv-core` | Create and change areas of the map that other systems react to. |
| `players.access.server.join` | Join while the whitelist is on | `low` | `openv-core` | Join the server while only whitelisted players may. |
| `players.access.rules.publish` | Edit whitelist and join queue | `critical` | `openv-core` | Turn the whitelist on or off and change the join queue. |
| `players.characters.rules.publish` | Edit character rules | `critical` | `openv-core` | Change how many characters players may have and the rules for making them. |
| `players.characters.spawns.publish` | Edit spawn points | `critical` | `openv-core` | Change where characters can choose to spawn. |
| `players.characters.afk.exempt` | Never kicked for idling | `low` | `openv-core` | Never kicked for staying too long on the character screen. |
| `players.characters.limit.bypass` | Extra character slots | `low` | `openv-core` | Have up to 100 characters instead of the normal limit. |
| `system.kernel.diagnostics.probe` | Developer permission test | `low` | `openv-core` | Used by the developer test tools to prove permission checks work. Staff never need it. |
| `system.diagnostics.doctor.read` | See server health | `low` | `openv-control-plane` | Open the Doctor section: what is working on the server and how to fix what isn’t. |
| `system.rbac.roles.read` | See roles and permissions | `low` | `openv-control-plane` | Open the Roles section and look up anyone’s roles and personal permissions. Changing them needs more. |
| `economy.ledger.accounts.read` | See bank accounts | `low` | `openv-control-plane` | Open the Money section: every account’s balance and its full history of payments. |
| `economy.ledger.money.adjust` | Add or remove money | `critical` | `openv-control-plane` | Give money to an account or take it away. Every change needs a reason and is logged. |
| `economy.ledger.transactions.reverse` | Undo payments | `critical` | `openv-control-plane` | Undo a payment: the money goes back exactly as it came, tax included. Needs a reason. |
| `system.telemetry.events.read` | See server logs | `low` | `openv-control-plane` | Open the Logs section: search everything the server recorded, and watch security events as they happen. |
| `system.players.activity.read` | See player activity | `low` | `openv-control-plane` | Open the Activity tab on a player’s page: when they joined and left, what they did and what staff did to them. |
| `system.players.sessions.read` | See who is online | `low` | `openv-control-plane` | Open the Players section: who is online, their character and how long they have played. |
| `world.example.settings.publish` | Edit the example greeting | `elevated` | `openv-example` | Change the example module’s greeting. |
| `world.player.scenes.publish` | Edit character select scenes | `elevated` | `openv-player` | Change where characters stand on character select, the camera views and the waiting spot. |
| `world.player.hudTools.publish` | Edit HUD tools | `low` | `openv-player` | Change how far and how long state ids show, the zoom, and how often players may reset their screens. |
