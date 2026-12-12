---
title: SDK Reference
description: How modules talk to openv-core through @openv/sdk-server and @openv/sdk-client, and every kernel export behind them.
---

# SDK Reference

> **Status:** Phase 2. RPC, permissions, ledger, config, zones, routing, state, hooks, the scheduler, telemetry,
> logs, keybinds, characters and module database access are built. Every function with its exact signature:
> [Server SDK (generated)](/reference/generated/sdk-server/) and [Client SDK (generated)](/reference/generated/sdk-client/).

Modules never import `openv-core` and never call its exports by hand. They use two packages:

- `@openv/sdk-server` in a resource's `src/server/`,
- `@openv/sdk-client` in a resource's `src/client/`.

Both are thin typed wrappers over **kernel exports**: functions `openv-core` registers with FXServer's `exports`
(`src/server/api/` and `src/client/api/`). `openv-core`'s own code uses its runtime directly.

The sample module `openv-example` (`resources/[modules]/openv-example`) is built only on the SDK: an RPC with
server-resolved identity, zones, a guarded state key, telemetry and ledger transfers. Its commands are in the
[Console Commands Reference](/reference/commands/).

## How a call crosses resources

Pattern: Framework-V `fv-core/src/server/api/install.ts` and `packages/core-server/src/core.ts`.

- `openv-core` registers every function in the export surface with `exports(name, fn)`. Each call is tagged with
  the calling resource (`GetInvokingResource()`), so everything a module registers (RPC handlers, event
  handlers, state keys) is released when that module stops.
- Export arguments are serialised between resources, so only plain data and functions cross. Zod schemas don't, and
  they don't need to: every RPC, event, permission node and telemetry name lives in `@openv/contracts`, which
  `openv-core` bundles too. A module passes a **name**; the kernel finds the definition, checks the rate limit and
  permission, and validates input and output with its own copy of the schema.
- An error thrown in a module's handler loses its message on the way back to `openv-core`, so the SDK catches it,
  logs it in the module (with the module's name) and returns a failure the kernel turns into `handler_error`.
- A module whose names are not in `@openv/contracts` cannot register them: the call returns `unknown_name`.
- **Restarts.** FXServer runs a restarted module's new scripts (and their calls into `openv-core`) before
  `openv-core` sees the old instance's stop event, so releasing by resource name would also drop what the new
  instance just registered. The SDK's first call per instance is `sdkHello` with an instance token (server and client): a new
  instance releases the previous one's registrations at once, and the late stop event is skipped. `restart` and
  `ensure` on a running module are safe.
- Restarting `openv-core` makes FXServer stop every resource that depends on it, and it does not start them again
  (seen on this server, 2026-12-10). Start them again with `ensure <name>` (or `ensure [modules]`). While the kernel
  is down, SDK log lines go to the module's console.

## Server SDK (`@openv/sdk-server`)

| Area | Functions | Kernel exports |
| :--- | :--- | :--- |
| RPC | `Rpc.register(def, handler)`, `Rpc.on(def, handler)`, `Rpc.call(def, source, input)`, `Rpc.emit(def, source, payload)` | `rpcRegister`, `rpcOn`, `rpcCall`, `rpcEmit` |
| Timed actions | `ctx.startTimedAction(key, ms)`, `ctx.completeTimedAction(key)` inside a handler | `rpcStartTimedAction`, `rpcCompleteTimedAction` |
| Permissions | `Permissions.has(source, node)` | `permHas` |
| Permission editing | `Permissions.edit.roles/account/explain/setRole/grant/revoke(source, …)`: roles and personal overrides for a player, with that player's permissions (they need `system.rbac.roles.read`, then the same rules as the `role` and `perm` commands). Only `openv-control-plane` may call them (others get `forbidden`). `publishSet(source, records, reason, correlationId)` is a change set: the drafts publish in one transaction or none do | `rbacRoles`, `rbacAccount`, `rbacExplain`, `rbacSetRole`, `rbacGrant`, `rbacRevoke` |
| Log search | `Telemetry.search(source, { stream, name, correlationId, who, before, after })` → up to 50 stored events matching every filter given, newest first, plus `more`. Only `openv-control-plane` may call it, for a player holding `system.telemetry.events.read` | `telemetrySearch` |
| Player activity | `Telemetry.ofAccount(source, { accountId, before, stream })` → up to 50 events the account or its characters caused, that happened to them (ledger subjects excluded), or that happened in their sessions, newest first, plus `more`. Only `openv-control-plane` may call it, for a player holding `system.players.activity.read` | `telemetryOfAccount` |
| Diagnostics | `Diagnostics.doctor()` → the doctor report (as the `doctor` command) | `diagnosticsDoctor` |
| Sessions | `Sessions.list()` → every live session: `source`, `sessionId`, `accountId`, `name`, `state`, `startedAt`, `characterId`, `correlationId` (as the `sessions` command; the licence is left out) | `sessionsList` |
| Ledger | `Ledger.transfer(request)`, `Ledger.reverse(request)`, `Ledger.openAccount(owner, kind)`, `Ledger.accounts(owner)`, `Ledger.treasuries(source)`, and for the Money section `Ledger.explore(source, { search, before })`, `Ledger.statement(source, { accountId, before })`, `Ledger.adjust(source, { accountId, adjustment, amount, reason })`, `Ledger.undo(source, { transactionId, reason })` (`openv-control-plane` only; the player's own permissions apply) (every treasury account; only `openv-control-plane` may call it, for a player holding `economy.ledger.taxes.publish`) | `ledgerTransfer`, `ledgerReverse`, `ledgerOpenAccount`, `ledgerAccounts`, `ledgerTreasuries`, `ledgerExplore`, `ledgerStatement`, `ledgerAdjust`, `ledgerUndo` |
| Config | `Config.register(def, onChange)` (a namespace this module declares), `Config.published(namespace)` | `configRegister`, `configPublished` |
| Config editing | `Config.edit.namespaces/state/draft/diff/history/publish/publishSet/rollback/discard(source, …)`: config records for a player, with that player's permissions. Only `openv-control-plane` may call them (others get `forbidden`) | `configEditable`, `configState`, `configDraft`, `configDiff`, `configHistory`, `configPublish`, `configPublishSet`, `configRollback`, `configDiscard` |
| Zones | `Zones.ofPlayer(source)`, `Zones.contains(source, id)`, `Zones.at(point, bucket)` | `zonesOfPlayer`, `zonesContain`, `zonesAt` |
| Routing | `Routing.create(options)`, `Routing.named(name, options)`, `Routing.find(name)`, `Routing.bucketOf(source)`, `Routing.movePlayer(source, bucket)`, `Routing.moveEntity(entity, bucket)`, `Routing.release(bucket)` | `routingCreate`, `routingNamed`, `routingFind`, `routingBucketOf`, `routingMovePlayer`, `routingMoveEntity`, `routingRelease` |
| State | `State.player(source, key, value)`, `State.entity(entity, key, value)`, `State.global(key, value)` | `stateSet` |
| Hooks | `Hooks.on(name, handler, priority)`, `Hooks.off(id)`, `Hooks.run(name, …args)`, `Hooks.collect(name, …args)` | `hookAdd`, `hookRemove`, `hookRun`, `hookCollect` |
| Scheduler | `Scheduler.cron(name, expression, fn)`, `Scheduler.every(name, ms, fn)`, `Scheduler.after(name, ms, fn)` | none: runs in the module |
| Telemetry | `Telemetry.record(name, input)` | `telemetryRecord` |
| Logs | `createLogger(scope)` | `logWrite` |
| Characters | `Characters.get(source)`, `Characters.sourceOf(stateId)`, `Characters.online()`, `Characters.find(stateId)` (online or offline) | `charactersGet`, `charactersSourceOf`, `charactersOnline`, `charactersFind` |
| Characters of an account | `Characters.ofAccount(accountId)` → every character on the account, deleted ones included (`deletedAt`), as the `characters <account id>` command | `charactersOfAccount` |
| Database | `Db.migrate()`, `Db.query(sql, params)`, `Db.single`, `Db.scalar`, `Db.insert`, `Db.update`, `Db.transaction(statements)` ([Database](#database)) | `dbMigrate`, `dbQuery`, `dbSingle`, `dbScalar`, `dbInsert`, `dbUpdate`, `dbTransaction` |
| UI | `Ui.notify(source, options)`, `Ui.notifyRemove(source, id)`, `Ui.notifyClear(source)`, `Ui.confirm(source, options)` → `Result<boolean>`, `Ui.progress(source, options)` → `Result<'done' \| 'cancel' \| 'fail'>` (checked on the server's clock) ([UI](/reference/ui/)) | `rpcEmit`, `rpcCall`, `telemetryRecord` (events `ui:notify*`, RPCs `ui:confirm`, `ui:progress`) |

Rules the kernel enforces on module calls:

- **Ledger:** the module is the `actor` (`resource:<name>`); the kernel generates the `correlationId` and the
  idempotency key unless the module passes its own idempotency key (for retries). `mint` and `sink` categories are
  refused from modules (`forbidden_category`).
- **State:** a key is owned by the first resource that writes it; another resource writing it gets `not_owner`.
- **Routing:** managed buckets start at 1000 (`FIRST_MANAGED_BUCKET`); 0 is the shared world. Options: `label`,
  `lockdown` (`strict` default: only the server creates entities; `relaxed`, `inactive`), `population` (ambient
  peds and traffic, default off), `autoRelease` (release when the last player leaves). A bucket belongs to the
  resource that created it: only it may release it, and it is released when that resource stops. Releasing sends
  the players inside back to bucket 0 (attached objects go with them) and deletes the entities left behind. Every
  player move records `routing:playerMoved`; a release records `routing:bucketReleased`.
- **Hooks:** every hook is named in `HOOKS` in `@openv/contracts` with the one resource that runs it; any
  resource may join it, others running it get `not_owner`. Handlers run one at a time, lower priority first. A
  handler that throws, or takes longer than 5 seconds (`HOOK_TIMEOUT_MS`), is logged and skipped. `collect`
  returns every non-null result. Handlers leave when their resource stops. Hooks today:

  | Hook | Run by | Arguments | Result |
  | :--- | :--- | :--- | :--- |
  | `routing:playerMoved` | `openv-core` | `source`, `from`, `to` | none |
  | `characters:created` | `openv-core` | `source`, `character` | none |
  | `characters:spawnOverride` | `openv-core` | `source`, `character` | `SpawnPoint[]`: the first non-empty list wins |
  | `characters:spawnPoints` | `openv-core` | `source`, `character` | `SpawnPoint[]` added to the offer |
  | `characters:spawnModel` | `openv-core` | `source`, `character` | model name; the first valid one wins |
  | `characters:loaded` | `openv-core` | `source`, `character` | none |
  | `characters:saving` | `openv-core` | `source`, `character` | none |
  | `characters:loggedOut` | `openv-core` | `source`, `character`, `reason` | none |

- **Scheduler:** jobs run in the module's own process and stop with it. `cron` takes five-field UTC cron
  (`'0 4 * * *'` = 04:00 UTC daily) and returns `invalid_cron` for a bad or never-matching expression. Every job can
  `pause`, `resume`, `skip` (the next run) and `cancel`; a run never starts while the previous one is still going,
  and a failure is logged. A job that must run once per server belongs in exactly one resource.
- **Telemetry:** the name must be in `TELEMETRY_EVENTS`; the stream comes from the contract, not the caller.

## Client SDK (`@openv/sdk-client`)

| Area | Functions | Kernel exports |
| :--- | :--- | :--- |
| RPC | `Rpc.call(def, input)`, `Rpc.emit(def, payload)`, `Rpc.register(def, handler)` (server → client), `Rpc.on(def, handler)` | `rpcCall`, `rpcEmit`, `rpcRegister`, `rpcOn` |
| Zones | `Zones.inside()`, `Zones.contains(id)` | `zonesInside`, `zonesContain` |
| State | `State.player(key)`, `State.global(key)` (read only: only the server writes) | none (FXServer state bags) |
| Characters | `Characters.local()`: `{ id, stateId, firstName, lastName }` of the character in play, or `null`. `Characters.focus(id \| null)`: on character select, the card the player has highlighted (a client-side hint the server never reads; `openv-ui` sends it). `Characters.onFocus(handler)`: runs now and on every change until the resource stops (the select scene turns its camera) | `characterFocus`, `characterOnFocus` (player state `characters:active` for `local()`) |
| Keybinds | `Keybinds.add(def, down, up)`, `Keybinds.on(def, edge, handler)`, `Keybinds.disable(ids)`, `Keybinds.enable()`, `Keybinds.keyOf(def)` | `keybindAdd`, `keybindOn`, `keybindsDisable`, `keybindsEnable`, `keybindKey` ([Keybinds](/reference/keybinds/)) |
| UI | `Ui.open(view, props?, { onRequest?, onClose? })` → `UiView` (`push`, `close`) for a view this resource owns ([Module views](/reference/ui/#module-views)), `Ui.notify(options)`, `Ui.notifyRemove(id)`, `Ui.notifyClear()`, `Ui.confirm(options)` → `Promise<boolean>`, `Ui.actionShow(id, message)`, `Ui.actionHide(id)`, `Ui.actionHideAll()`, `Ui.infoShow(title, description?)`, `Ui.infoClose()`, `Ui.infoIsOpen()`, `Ui.input(options)` → answers or `null`, `Ui.listMenu(menus)` → value or `null`, `Ui.menu(id, label, handlers?, { canLoseFocus? })` → `UiMenu` (items, `update`, `remove`, `show`, `close`), `Ui.menuIsOpen()`, `Ui.progress(options, callbacks?)`, `Ui.progressCancel(force?)`, `Ui.progressFail()`, `Ui.progressFinish()`, `Ui.progressCurrent()`, `Ui.progressModifier(percent, ms)`, `Ui.reset()`, `Ui.selectIntro(active, onSkip?)`, `Ui.screen.open/pointer/button/scroll/close` ([UI](/reference/ui/#pages-in-the-world)) | none: `openv-ui`'s exports (`uiHello`, `notify`, `notifyRemove`, `notifyClear`, `confirm`, `actionShow`, `actionHide`, `actionHideAll`, `infoShow`, `infoClose`, `infoIsOpen`, `input`, `listMenu`, `menuShow`, `menuUpdate`, `menuRemove`, `menuClose`, `menuIsOpen`, `progress`, `progressCancel`, `progressFail`, `progressFinish`, `progressCurrent`, `reset`, `viewOpen`, `viewPush`, `viewClose`, `viewSuspend`, `selectIntro`, `screenOpen`, `screenPointer`, `screenButton`, `screenScroll`, `screenClose`, `progressModifier`, `hud*`) |
| HUD | `Hud.setStatus(status)`, `Hud.statusValue(name, value)`, `Hud.removeStatus(name)`, `Hud.defineBuff(def)`, `Hud.applyBuff(buff)`, `Hud.updateBuff(id, patch)`, `Hud.removeBuff(id)`, `Hud.busy(reason, busy, { countsWhenDead? })`, `Hud.isDisabled({ allowDead? })`, `Hud.isShown()` ([Status HUD](/reference/ui/#status-hud)) | none: `openv-ui`'s exports (`hudStatusSet`, `hudStatusValue`, `hudStatusRemove`, `hudBuffDefine`, `hudBuffApply`, `hudBuffUpdate`, `hudBuffRemove`, `hudBusy`, `hudIsDisabled`, `hudIsShown`) |

## Database

A module keeps its data in its own `ov_<module>_*` tables, created by its own `migrations/NNNN_*.sql` (same rules as
[Migrations](/reference/database/#migrations)). Every call goes through `openv-core`'s adapter, so it gets the
same deadlines, circuit breaker and slow-query log as the kernel.

```ts
import { Db } from '@openv/sdk-server';

export const migrated = Db.migrate(); // once, at startup; await it before any query

const rows = await Db.query<{ id: number }>('SELECT id FROM ov_example_greetings WHERE account_id = ?', [42]);
if (!rows.ok) return; // rows.reason: a ModuleDbFailure
```

- **Ownership:** a module may only name `ov_*` tables its own migrations create. Anything else is refused with
  `foreign_table` (and fails `pnpm check`, `invariants: table-ownership`). Data from another resource comes through
  the SDK (hooks, RPCs, ledger), never SQL. A migration that creates or touches another resource's table stops
  that module's migrations.
- **Order:** queries before `Db.migrate()` has succeeded are refused with `not_migrated`.
- **Parameters:** `?` placeholders with strings, numbers, booleans or `null`; never build SQL from input. SQL strings
  live in `src/server/<module>/services/` (`invariants: sql-location`).
- **Transactions:** `Db.transaction([{ sql, params, requireRow }, …])` runs the statements in one `oxmysql`
  transaction. A statement with `requireRow: true` that changes (or selects) no row rolls everything back with
  `no_row`. Results come back per statement: rows for a `SELECT`, `{ insertId, affectedRows }` otherwise.
- **Failures** (`ModuleDbFailure`): `db_unavailable`, `db_timeout_unknown`, `db_error`, `not_migrated`,
  `foreign_table`, `no_row`. Nothing throws for a database failure.
- **Money** never goes in a module table: balances live in the ledger.

## Module rules

- A module imports `@openv/sdk-server` / `@openv/sdk-client`, `@openv/contracts` and `@openv/shared` only.
  `pnpm check` fails on any import that reaches into another resource (`invariants: module-imports`). Module view
  code (`ui/`) may also import `react`, `lucide-react` and `@openv/ui-kit`. `openv-control-plane` follows the same
  rules although it sits in `[core]`.
- A module's names (RPCs, events, permission nodes, telemetry events, config namespaces) are added to
  `@openv/contracts` in the same change, and documented like the kernel's. Permission nodes go in a
  `<MODULE>_PERMISSIONS` group listed in `ALL_PERMISSIONS`, config namespaces in `MODULE_CONFIG_NAMESPACES`
  (`packages/contracts/src/registry.ts`).
- `pnpm new <name> --group modules` scaffolds a module with the SDK already wired.
