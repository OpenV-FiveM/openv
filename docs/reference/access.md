---
title: Access Reference
description: "Who may join an OpenV server: bans by identifier and hardware token, and the whitelist."
---

# Access Reference

> **Status:** Phase 2. Bans and the whitelist are built. The connect queue (priority, saved position, held slots,
> closing for a restart) follows. Staff ban screens arrive with the staff panel (Phase 4); until then the console
> commands below are the way in.

Every connection is checked in this order, before a player gets a session:

1. `openv-core` has finished starting (otherwise "still starting up").
2. **Bans.** Every identifier and hardware token the player connects with is matched against active bans. A ban
   copies every identifier and token its account has ever used, so a new Rockstar license on the same PC is caught
   too. A hit refuses the connection with the reason, the end date (or "permanent") and the ban number.
3. The account is loaded (one per `license:` identifier).
4. **Whitelist.** When `access.rules` has `whitelist: true`, only accounts holding `players.access.server.join` may
   join. Give it with a role (`role add <account id> <role>`) or a personal grant (`perm grant`).

Every refusal records `access:refused` in `security_telemetry` with the license, the name, the reason (`banned` or
`whitelist`) and the ban number. If the ban check itself can't reach the database, the player is asked to try again
rather than let in unchecked.

## Bans

A ban has a reason (up to 255 characters), who issued it (`system:console` for now), when it was made and when it
ends (or never). Bans are never deleted: lifting one sets `revoked_at` and `revoked_by`, and ended bans stay for
history. Issuing a ban also drops every player online who matches it.

| Command | Does |
| :--- | :--- |
| `ban <account id> <duration\|perm> <reason…>` | Bans the account and everything it has connected with. Durations: `30m`, `12h`, `7d`, `2w` |
| `ban identifier <value> <duration\|perm> <reason…>` | Bans one identifier or token, e.g. `discord:123`, for players who never joined |
| `unban <ban id>` | Lifts one ban |
| `unban account <account id>` | Lifts every active ban on the account |
| `bans` | The 50 newest active bans |
| `bans <account id>` | Every ban of that account, lifted and ended ones marked |

`access:banned` and `access:unbanned` are recorded in `security_telemetry`.

## Whitelist (`access.rules`)

One config record, key `default`, with one field: `whitelist` (default `false`). Turn it on with
`config set access.rules default {"whitelist":true}` then `config publish access.rules default <reason>`; permission
`players.access.rules.publish` (critical). Players already online stay; the check runs on connect.
