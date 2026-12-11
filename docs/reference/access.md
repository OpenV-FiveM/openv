---
title: Access Reference
description: "Who may join an OpenV server: bans by identifier and hardware token, and the whitelist."
---

# Access Reference

> **Status:** Phase 2. Bans, the whitelist and the connect queue are built. Staff screens arrive with the staff
> panel (Phase 4); until then the console commands below are the way in.

Every connection is checked in this order, before a player gets a session:

1. `openv-core` has finished starting (otherwise "still starting up").
2. **Bans.** Every identifier and hardware token the player connects with is matched against active bans. A ban
   copies every identifier and token its account has ever used, so a new Rockstar license on the same PC is caught
   too. A hit refuses the connection with the reason, the end date (or "permanent") and the ban number.
3. The account is loaded (one per `license:` identifier).
4. **Whitelist.** When `access.rules` has `whitelist: true`, only accounts holding `players.access.server.join` may
   join. Give it with a role (`role add <account id> <role>`) or a personal grant (`perm grant`).

5. **Queue.** The player waits for a slot (below), then joins.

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

## Queue (`access.queue`)

When the server is full (`sv_maxclients`), connecting players wait in a queue, highest priority first and then in
order of arrival. Their loading screen shows their place, how long they have waited and their priority breakdown,
updated every 5 seconds. Someone admitted gets "Joining the server…" and their slot is **held** while they load
in, so the next player isn't let in on top of them. Players who close FiveM leave the queue within a second.

Priority adds up, capped at `maxPriority`:

- **Reconnect priority:** `crashPriority` for `crashMinutes` after any disconnect, so a crash doesn't cost a place.
- **Temporary priority:** `queue prio <account id> <amount>`, until that player next gets in (kept in memory).
- **Role priority:** `rolePriority` maps role names to amounts; every role the account holds counts.

Leaving the queue keeps your place for `savedPositionMinutes`: reconnect in time and you are put back where you were.

The queue **closes** with `queue close [message]` (everyone waiting is sent away with the message) and opens again
with `queue open`. It also closes `closeBeforeRestartMinutes` before a txAdmin scheduled restart
(`txAdmin:events:scheduledRestart`), and a restart opens it again.

| Key | Default | Range | Meaning |
| :--- | :--- | :--- | :--- |
| `crashPriority` | 50 | 0–1000 | Reconnect priority |
| `crashMinutes` | 20 | 0–240 | How long reconnect priority lasts |
| `rolePriority` | `{}` | 0–1000 each | Role name → priority, e.g. `{"vip":100,"staff":500}` |
| `maxPriority` | 1000 | 1–10 000 | Cap on the total |
| `savedPositionMinutes` | 5 | 0–60 | How long a place is kept after leaving |
| `holdMinutes` | 3 | 1–15 | How long an admitted player's slot is held |
| `closeBeforeRestartMinutes` | 1 | 0–30 | Close before a txAdmin restart; 0 = never |

Changes to timings apply once the queue is empty; priority changes apply to the next player who connects.
