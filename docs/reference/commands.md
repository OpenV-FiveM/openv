---
title: Console Commands Reference
description: Server console commands provided by OpenV, what they print and who may run them.
---

# Console Commands Reference

Command names are defined in `@openv/contracts` (`KERNEL_COMMANDS`).

## `doctor`

```text
doctor
doctor --json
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
| `realtime` | the optional [realtime sidecar](/reference/realtime/#doctor): off, connected, or why it can't be reached |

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

## `sessions`

```text
sessions
```

**Who:** the server console only.

Lists every live session: the player's current server id (`source`), account id, session state, minutes online,
session id and name.

```text
source  account  state     minutes  session                     name
1       1        joined    3        01KC0Q4M3V7X8Y9Z0A1B2C3D4E  Bob
1 live session
```

## `ping`

```text
ping <source>      (server console)
ping [count]       (F8 console in game)
```

**Who:** the server console, or any player from their own F8 console.

From the server console it calls the player with that server id (`kernel:probe`) and prints how long the answer
took, or why it failed (`timeout`, `dropped`). From F8 it sends `count` calls (1 to 50, default 1) to the server
(`kernel:ping`) at once and prints how they ended. More than 10 at once shows `rate_limited` answers, which also
appear once in the server console.

```text
ping x15 in 48 ms: ok 10, rate_limited 5 | session 01KC0Q4M3V7X8Y9Z0A1B2C3D4E, account 1
```

## `state`

```text
state <source>               show a player's guarded state
state <source> <key> <value> set a key on that player (for testing)
```

**Who:** the server console only.

The value is read as JSON when it parses (`5`, `true`, `"text"`, `{"a":1}`), otherwise as plain text. Keys follow
the rules in the [Replicated State Reference](/reference/state/); a refused write prints the reason.

```text
state 1 jobs:current police
set jobs:current = "police"
```

## `ledger`

```text
ledger accounts <owner>                          list an owner's accounts, e.g. ledger accounts account:1
ledger open <owner> <kind>                       open an account (cash, bank, society, treasury, escrow)
ledger mint <account> <amount> <reason…>         create money from system:mint (mint.admin)
ledger sink <account> <amount> <reason…>         remove money to system:sink (sink.admin)
ledger transfer <from> <to> <amount> [category]  move money; category defaults to transfer.p2p
ledger reverse <transaction> <reason…>           post the exact opposite of a transaction
ledger verify                                    check the books balance
```

**Who:** the server console only (recorded with actor `system:console`).

Amounts are in major units with up to two decimals (`25.50`). A refused command prints the reason from the
[Ledger Reference](/reference/ledger/).

```text
ledger transfer 4 5 25.50
transaction 5 (transfer.p2p): 25.50
  account 4: -25.50 → 149.00
  account 5: +25.50 → 50.50
```

## `role`

```text
role list                                       roles, what they inherit and their patterns
role add <server id | account:id> <role>        give someone a role
role remove <server id | account:id> <role>
```

## `perm`

```text
perm list <server id | account:id>                                          roles and personal overrides
perm check <server id | account:id> <node>                                  ALLOW or DENY, and why
perm grant <server id | account:id> <pattern> <allow|deny> <45s|30m|12h|7d|2w|never> <reason…>
perm revoke <server id | account:id> <pattern> <reason…>
```

**Who:** the server console only. A player's server id works while they are online; `account:<id>` always works.
Refusals print the reason from the [Permissions Reference](/reference/permissions/).

```text
role add 1 owner
added account 1 to owner
perm check 1 system.rbac.grants.manage
ALLOW (role_allow: *)
```

## `config`

```text
config namespaces                                         registered namespaces and their permission node
config list <namespace>                                   published values (defaults included)
config history <namespace> <key>                          every version with status, author and reason
config set <namespace> <key> <json>                       edit the draft; the fields you give replace those fields
config diff <namespace> <key>                             draft against published
config publish <namespace> <key> <reason…>
config discard <namespace> <key>
config rollback <namespace> <key> <version> <reason…>     publish a copy of an earlier version
```

**Who:** the server console only. Rules, statuses and refusals: [Config Records Reference](/reference/config/).

```text
config set economy.taxRules p2p {"rateBps":500}
draft v2 of economy.taxRules p2p (against published):
  rateBps: 1000 -> 500
```

## `zone`

```text
zone list                              published zones with shape, bucket and label
zone where <server id>                 where the server sees that player, and the zones they are in
zone test <x> <y> <z> [bucket]         zones containing a point (bucket 0 when omitted)
```

**Who:** the server console only. Zones are edited with `config` in the namespace `spatial.zones`
([Zones Reference](/reference/spatial/)).

## `zones` (F8)

```text
zones          how many zones your game has loaded, and which you are in
zones watch    toggle "[zones] entered …" / "[zones] left …" messages
```

These are your game's own hints; the server decides who is really inside a zone.

## `buckets`

```text
buckets                              managed routing buckets: id, owner, lockdown, players, label
buckets where <server id>            the bucket a player is in
buckets move <server id> <bucket>    move a player (0 = the world, or a managed bucket)
buckets release <bucket>             release a bucket: players back to 0, leftover entities deleted
```

Buckets are created by modules through the [SDK](/reference/sdk/); see its routing rules.

## `characters`

```text
characters <account id>     every character on the account: id, state id, name, date of birth, gender, last played, deleted
characters playing          who is in play: server id, account, character, state id
```

## `logout`

```text
logout <server id>          save and take that player's character out of play (back to selection)
logout state <state id>     the same, by the character's state id
logout all                  everyone in play
```

## `char` (F8, `openv-devtest`)

```text
char list
char create <first> <last> <YYYY-MM-DD> <male|female>
char delete <id>
char select <id>          lists the spawn points offered
char spawn <point id>
char play <id>            select, then spawn at the first point
char logout
```

Drives the [character RPCs](/reference/characters/) until the character screen exists.

## `hudtest` (F8, `openv-devtest`)

```text
hudtest status <hunger|thirst|stress> <0-100> [flash]
hudtest buff <timed|value|permanent> [seconds|value] [label]
hudtest modifier <percent> <seconds>   speed modifier for client-started progress
hudtest progress                       a 5 s client-started progress
hudtest busy <on|off>
hudtest disabled                       prints Hud.isDisabled() with and without allowDead
hudtest clear
```

Drives the [status HUD](/reference/ui/#status-hud) until needs, medical and the other systems feed it.

## `ban`, `unban`, `bans`

```text
ban <account id> <duration|perm> <reason…>         durations: 30m, 12h, 7d, 2w
ban identifier <value> <duration|perm> <reason…>
unban <ban id>
unban account <account id>
bans [account id]
```

Details: [Access Reference](/reference/access/).

## `queue`

```text
queue                                 who is waiting, slots and held slots
queue close [message…]                refuse new connections and empty the queue
queue open
queue prio <account id> <amount>      temporary priority until they next get in (0 removes it)
```

Details: [Access Reference](/reference/access/#queue-accessqueue).

## `events`

```text
events [count]                       the newest stored events (20 by default, at most 200), newest last
events <stream> [count]              ledger, config_audit, world_activity or security_telemetry
events <event name> [count]          e.g. ledger:transferred, command:used
events <correlation id>              everything caused by one action
events <subject> [count]             e.g. transaction:12, spatial.zones:legion
```

**Who:** the server console only. It writes waiting events to the database first, so what you just did shows up.
Every server-console command is itself recorded as `command:used` ([Telemetry Reference](/reference/telemetry/)).

## `support-bundle`

```text
support-bundle                   build a redacted snapshot and print its id
support-bundle --with-config     the same, including published and draft config payloads
support-bundle list              the 20 newest bundles
support-bundle show <id>         print a bundle (JSON) to copy for a maintainer
```

**Who:** the server console only. A bundle holds: OpenV and resource versions and states, the `doctor` report,
database adapter health, telemetry status, session count, applied migrations, the last 50 error log lines and
`security_telemetry` events, and config record versions. Every string is redacted before it is stored: player
identifiers, IP addresses, connection strings, licence keys, webhooks and tokens are replaced, and any key that
looks like a secret is dropped. Bundles are kept in `ov_support_bundles` (writing files from the server is not
verified yet). Creating one is recorded as `diagnostics:bundleCreated`.

## `ledger stress` (development only)

```text
ledger stress <count>     up to 2000 concurrent transfers between two test accounts, then ledger verify
```

Opens (once) bank accounts for `system:stress-a` and `system:stress-b`, mints 1 000.00 into each, fires the
transfers at once and prints how many succeeded and why the rest were refused. The trial balance must still be zero.
Refused when `openv_environment` is `production`.

## `devtest` (F8, `openv-devtest`)

`openv-devtest` plays a cheating client on purpose, so each check proves `openv-core` refuses it. It stops itself
when `openv_environment` is `production`, and `doctor` fails if it is running there.

```text
devtest ping              a normal round trip (expected: ok)
devtest badpayload        wrong input, unknown name, oversized payload, garbage envelope
devtest flood [count]     many calls at once (expected: some rate_limited)
devtest forbidden         a call that needs system.kernel.diagnostics.probe (expected: forbidden)
devtest forge [key]       writes a server-owned state key from the client (expected: reverted)
```

Run `state <your server id> devtest:flag 1` in the server console before `devtest forge`, so the key is
server-owned. Every rejection shows on the server with `events security_telemetry`.

## `bug` (F8, players)

```text
bug <what happened>       3 to 1000 characters
```

Stores what the server knows about you right now in `ov_bug_reports`: position, routing bucket, zones, your
session's last 20 telemetry events and the running resources with their versions (no IP addresses). Answers
`bug report #42 saved. Give this number to staff.` Three reports at once, then one a minute.

## `uir` (F8 or chat, players)

```text
uir
```

Sandbox's UI reset: closes every screen, menu and notification, releases the cursor and redraws the HUD. Once every
5 minutes per account (`player.hudTools` `resetCooldownMs`, kept by the server); too soon shows "You're trying to do
this too much, stop." Owned by `openv-player`.

## `bugs` (console)

```text
bugs [count]              newest reports first (default 20, at most 200)
bugs <number>             one report with its full snapshot
```

Each report carries the `correlationId` of the call; `events <correlationId>` shows what was recorded with it.

## `example` (`openv-example`, the sample module)

```text
example [note]                            F8: calls example:greet through @openv/sdk-client
example keys                              F8: the example keybinds and their current keys
example me                                F8: the character in play (Characters.local())
example notify [type] [text]              F8: a notification through Ui.notify (types: success warn error info standard)
example persist [off]                     F8: a persistent notification, or remove it
example confirm                           F8: a confirm dialog through Ui.confirm; prints the answer
example prompt [off]                      F8: an action prompt with your key for secondary_action, or hide it
example info [off]                        F8: an info overlay, or close it
example input                             F8: an input dialog (number, select, multiline) through Ui.input; prints the answers
example settings                          F8: a settings menu with every item type, a submenu and live updates through Ui.menu; prints each change
example menu                              F8: a list menu with a submenu through Ui.listMenu; prints the choice
example progress [ms]                     F8: a cancelable progress action (default 5000 ms) with an animation; prints how it ended
example pay <from> <to> <amount>          console: a ledger transfer through @openv/sdk-server
example room <server id>                  console: moves a player into the module's auto-release bucket
example ask <server id>                   console: asks the player with Ui.confirm (server SDK), then notifies them
example work <server id>                  console: a server-started progress action (Ui.progress, checked on the server's clock)
example tick                              console: pauses or resumes a once-a-minute cron job (Scheduler)
example greeters                          console: the top greeters (module DB)
example greeting                          console: the published example.settings greeting
```

`example pay` moves money as `resource:openv-example` (tax applies as for anyone). Paying from the mint or sink
account is refused with `forbidden_category`: modules cannot create or destroy money.
