---
title: Config Records Reference
description: Versioned config records in OpenV, from draft to publish and rollback, plus the namespaces openv-core owns.
---

# Config Records Reference

> **Status:** Phase 1. The record engine (draft, diff, publish, discard, rollback), the `economy.taxRules` and
> `spatial.zones` namespaces
> and the `config` console command are built; modules register their own namespaces through the SDK
> ([Module namespaces](#module-namespaces)). The Control Plane edits records in game ([Control Plane: Config](/reference/control-plane/#config)), with
> forms generated from each schema's JSON Schema; change sets and client delta pushes come later in Phase 3. Design:
> [Control Plane & UI §B.2–B.3](/03-control-plane-and-ui/).

Everything that would otherwise be hard-coded (prices, tax rates, toggles, zones, tunables) is a **config record**:
a schema-checked value with a full version history. Nothing changes for players until someone publishes.

## Records

| Field | Meaning |
| :--- | :--- |
| `namespace` | `<domain>.<name>`, e.g. `economy.taxRules` |
| `key` | Record id in the namespace: lowercase letters, digits, `_` and `-`, at most 64 characters |
| `version` | Counts up per key and is never reused |
| `status` | `draft`, `published`, `superseded` or `discarded` |
| `payload` | Only what differs from the key's seed default (the whole value when there is no default) |
| `schemaVersion` | Schema version the payload was written against |
| `author`, `correlationId`, `reason`, `createdAt`, `publishedAt` | Audit fields |

## Lifecycle

1. **Draft.** Each key has at most one open draft. Editing it replaces the fields you give: objects merge field by
   field, arrays and plain values replace. The draft starts from the published value, or from the seed default if
   nothing is published yet. The result is checked against the namespace's schema on every edit.
2. **Diff.** A field-by-field comparison of the draft against what is published now.
3. **Publish.** Needs the namespace's permission node and a reason. The namespace's own checks run first (for tax
   rules: the treasury must be a `treasury` account and no two enabled rules may tie). One database transaction
   marks the old version `superseded` and the draft `published`, then the new value applies immediately.
4. **Rollback.** Publishes a **new** version that copies an earlier one. History is never rewritten.
5. **Discard.** Throws the open draft away; it stays in the history as `discarded`.

Publishing a draft identical to what is already published is refused with `unchanged`. If the draft changed between
the checks and the commit, the publish is refused with `conflict` and nothing changes.

At boot every published record is read and checked against its current schema. A record that no longer matches is
skipped (its seed default applies instead), logged, and reported by `doctor`.

## Failure reasons

| Reason | When |
| :--- | :--- |
| `unknown_namespace` | No resource registered that namespace |
| `invalid_key` | The key doesn't match the key format |
| `invalid_payload` | The value fails the schema; the message says which field and why |
| `too_large` | The stored payload would be over 65 536 characters |
| `rejected` | The namespace's own checks failed; the message lists the problems |
| `no_draft` | Publish, diff or discard with no open draft |
| `not_found` | Rollback to a version that doesn't exist, or was only ever a draft |
| `unchanged` | The draft equals what is published |
| `reason_required` | Publish or rollback without a reason |
| `forbidden` | The caller lacks the namespace's permission node |
| `conflict` | The draft changed while publishing |
| `db_unavailable`, `db_timeout_unknown`, `db_error` | The database failed; nothing was published |

## Audit

`config:drafted`, `config:published` (with the field changes, `rolledBackFrom` for a rollback, and `set` listing a
change set's records, which share one correlation id) and
`config:discarded` are recorded in the `config_audit` stream. Publishes and discards also go to the Discord `admin`
channel in production ([Telemetry Reference](/reference/telemetry/)).

## Field names

Staff never see schema field names. Each field gets plain words with `fieldInfo` from `@openv/contracts`, attached
as a check; the kernel's JSON Schema carries them to the [Control Plane](/reference/control-plane/#config):

```ts
rateBps: basisPointsSchema.check(
  fieldInfo({ title: 'Tax rate', description: 'The share of each payment taken as tax.', unit: 'percent' }),
),
```

| Key | What the Control Plane does with it |
| :--- | :--- |
| `title` | The field's name (required) |
| `description` | A help line under the name |
| `options` | Names for each choice of an enum: `{ 'payroll.wage': 'Wages' }` |
| `unit` | `money` (stored in cents, typed in dollars), `percent` (stored in basis points, typed as %), `minutes`, `metres`, `degrees` |
| `picker` | Pick the value from a list instead of typing an id: `treasury` (treasury accounts), `role` (roles; on a map, its keys) |
| `empty` | What leaving an optional or nullable field empty means, e.g. "Anyone", "No limit" |
| `inWorld` | The value is drawn in the world with **Edit in world**, not typed |

`fieldInfo` changes nothing about validation or what is stored.

## Module namespaces

A module declares its namespace in `@openv/contracts` with `defineConfigNamespace`: name, owning resource, schema,
schema version, permission node (declared in the module's permission group), seed defaults and, optionally,
`info` (`group`, `label`, `description`): the plain names the [Control Plane](/reference/control-plane/#config) shows. The kernel keeps the
schema; the module registers by name when it starts and gets every published value back:

```ts
import { EXAMPLE_CONFIG } from '@openv/contracts';
import { Config } from '@openv/sdk-server';

await Config.register(EXAMPLE_CONFIG.settings, (values) => {
  greeting = values.get('default')?.greeting ?? greeting;
});
```

Only the owning resource may register it (`not_owner`); it is unregistered when that resource stops. Records are
drafted, published and rolled back with the same `config` commands and audit as the kernel's.

### `example.settings` (`openv-example`)

One record, key `default`: `{ greeting }` (1–64 characters), printed by `example greeting`. Permission:
`world.example.settings.publish` (elevated).

### `player.selectScenes` (`openv-player`)

One record per character select scene; the key is the scene id. Seeded with Sandbox's three: `lodge`, `rooftop`,
`casino`. Fields: `label`, `enabled` (one enabled scene is picked at random), `intro` (the blurred opening view),
`introMs` (how long it stays; any key skips it; 0 skips it always), `introStandAt`, `standAt` (where the hidden
player stands so the scene streams in), `cameras` (1–8 views the camera drifts between), `moveMs` and `pauseMs`,
`departure` (where the chosen character waits, Sandbox's bus stop: `x, y, z, heading` and a `scenario` or an
animation `dict` and `clip`), `departureCamera`, `departureStandAt`, `departureFadeMs` (the fade to and from the waiting spot, each way; the
screen is held on black that long again so the spawn screen has drawn), and `screen` (optional: the spawn screen drawn
onto the `model` nearest the camera (within 50 m), replacing `texture`; `width` × `height` page pixels; where
the page sits on the object, `left`/`right` across it and `top`/`bottom` above its base, in metres; `curve`, Sandbox's
height correction; `speed` for travel times, metres per second). Permission: `world.player.scenes.publish`
(elevated). See [Player](/reference/player/).

### `player.selectSpots` (`openv-player`)

One record per place a character's ped stands in a select scene; the key is free (seeds use `<scene>-<order>`, e.g.
`lodge-1`). Fields: `scene` (the scene id), `order` (characters fill places from the lowest up; at most 8 are used),
`x, y, z, heading` (placed with **Edit in world**), and a `scenario` or an animation `dict` and `clip`. Add a record to
add a place; remove one to take it away. Permission: `world.player.scenes.publish` (elevated).

### `player.hudTools` (`openv-player`)

One record, `default`, seeded with Sandbox's values. Fields: `idsRange` (metres within which state ids show; 25),
`idsShowMs` (how long they show; 6000), `idsCooldownMs` (wait before they can show again; 10000), `zoomFov` (the
camera's field of view while zoom is held; 20), `resetCooldownMs` (wait between `/uir` resets, per account; 300000).
Permission: `world.player.hudTools.publish` (low). See [Player](/reference/player/#hud-tools).

## Namespaces owned by `openv-core`

### `spatial.zones`

One record per zone; the key is the zone id. Permission: `world.spatial.zones.publish` (critical). Fields and
shapes: [Zones Reference](/reference/spatial/).

### `access.rules`

One record, key `default`: `whitelist` (default `false`). Permission: `players.access.rules.publish` (critical).
See the [Access Reference](/reference/access/).

### `access.queue`

One record, key `default`: reconnect priority, role priority, the cap, saved place, held slots and closing before a
restart. Permission: `players.access.rules.publish` (critical). Fields:
[Access Reference](/reference/access/#queue-accessqueue).

### `characters.rules`

One record, key `default`: character limit, first state id and age range. Defaults ship in code. Permission:
`players.characters.rules.publish` (critical). Fields: [Characters Reference](/reference/characters/#rules-charactersrules).

### `characters.spawnPoints`

One record per default spawn point; the key is its id (not `last`). Fields `label`, `x`, `y`, `z`, `heading`,
`enabled`. Seed defaults: `lsia`, `alta`, `sandy`, `paleto`. Permission: `players.characters.spawns.publish`
(critical).

### `rbac.roles`

One record per role; the key is the role name (lowercase letters, digits and `_`, starting with a letter, at most 32
characters). Fields `label`, `parent` (a role name or null), `enabled`, `grants` (up to 200 of
`{ pattern, effect }`, effect `allow` or `deny`). Seed defaults: `moderator`, `admin`, `owner`. Permission:
`system.rbac.roles.publish` (critical). The checks run on publish and rollback:
[Permissions Reference](/reference/permissions/#roles).

### `economy.taxRules`

One record per boundary tax rule; the key is the rule id. No defaults ship: there is no tax until an operator
publishes a rule. Permission: `economy.ledger.taxes.publish` (critical). Arithmetic and rule selection:
[Ledger Reference](/reference/ledger/#tax-arithmetic).

| Field | Type | Notes |
| :--- | :--- | :--- |
| `category` "Which payments" | `TransactionCategory` | Which transfers the rule taxes (`TRANSACTION_CATEGORY_LABELS` names them) |
| `payerType` "Only when paid by" | principal type, optional | e.g. `character`; omitted ("Anyone") matches any payer |
| `payeeType` "Only when paid to" | principal type, optional | omitted matches any payee |
| `rateBps` "Tax rate" | integer 0–10 000 | Basis points: 500 = 5 %; typed as a percent |
| `minTax`, `maxTax` "Smallest / Largest tax" | cents, optional | Clamp the computed tax; typed in dollars |
| `treasury` "Paid into" | ledger account id | Must be a `treasury` account (the state treasury is seeded at boot); picked from `controlPlane:treasuries` |
| `enabled` | boolean | Disabled rules never apply |

Example (console):

```text
config set economy.taxRules p2p {"category":"transfer.p2p","rateBps":1000,"treasury":3,"enabled":true}
config publish economy.taxRules p2p ten percent on player transfers
```
