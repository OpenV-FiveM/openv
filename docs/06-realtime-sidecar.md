---
title: Realtime Sidecar (design)
description: Design for OpenV's optional realtime service - live pushes to the in-game UI, the Control Plane's web side and the Discord bot. Signed off 2026-12-11.
---

# Realtime Sidecar (design)

> **Status: signed off by the owner on 2026-12-11** (`docs/05-roadmap.md` Phase 3, deliverable 4). Decisions:
> 1. the game server connects out; 2. web staff sign in with a one-time code from the game; 3. the Discord bot
> comes after the live pushes and the web side. Being built in the order of §10. **Built:** slices 1 and 2 (the
> link, tickets, the `telemetry`, `sessions` and `doctor` topics; [Realtime Reference](/reference/realtime/)).

## 1. Why

Some things in OpenV want to be live but today go through the game server, or are polled:

- the Control Plane's **Logs › Watch live** asks for new events every 3 seconds;
- **Players** refreshes every 15 seconds, **Doctor** only on **Run again**;
- there is no way to see the Control Plane **outside the game** (a browser), and no **Discord bot** (only webhooks).

The sidecar is one small Node service that runs beside FXServer and carries these live messages. The idea comes
from how the owner's previous community ran a socket service (behaviour only; `docs/decisions.md`, "Socket
service").

## 2. What it is not

These rules are what make it safe to be optional:

1. **It never holds or opens the database.** MariaDB stays behind `openv-core`'s `oxmysql` adapter
   (invariant 6). The sidecar has no database credentials.
2. **It never decides anything.** Every action (publish a setting, add money, give a role) is still a request to
   `openv-core`, which checks the player's permissions, validates the payload and records telemetry exactly as
   today. The sidecar only carries messages.
3. **It is never required.** With the sidecar off or down, every screen works as it does now (polling, net
   events). Nothing in the game waits on it.
4. **It does not carry gameplay.** Zone deltas, notifications, progress and anything tied to a player's game
   state stay on FXServer's own events. The sidecar carries staff and out-of-game data.

## 3. The pieces

```text
 ┌──────────────┐  one outbound WebSocket  ┌──────────────┐  WebSocket   ┌───────────────────┐
 │   FXServer   │ ───────────────────────▶ │   Sidecar    │ ◀─────────── │ openv-ui (in game)│
 │  openv-core  │   (shared secret)        │ apps/realtime│              │  with a ticket    │
 └──────────────┘                          │              │ ◀─────────── │ Web Control Plane │
        ▲  SQL (only here)                 │              │ ◀─────────── │ Discord bot       │
        │                                  └──────────────┘              └───────────────────┘
   MariaDB
```

- **`openv-core` link:** the game server opens **one outbound** WebSocket to the sidecar and keeps it open,
  reconnecting with backoff. Everything between them goes over it in both directions: the game server publishes
  messages, and requests from web staff come back over it to be handled inside `openv-core`. FXServer never opens
  an inbound port for this.
- **The sidecar** (`framework/apps/realtime`, Node 22): accepts the game server's link, in-game clients with a
  ticket, web staff with a login, and the Discord bot. It routes messages by topic and enforces per-connection
  rate limits. It keeps no state that matters: a restart loses only who is connected.
- **Clients:** the `openv-ui` page (only it may open the socket, as the only NUI host), the web Control Plane
  (the same React screens served as a web page), and the Discord bot (built into the sidecar process, so there is
  one thing to run).

**Decision 1 (owner: yes):** the game server connects **out** to the sidecar, instead of the sidecar calling an
HTTP endpoint inside FXServer. Reason: no inbound port on the game server, one authenticated link, and requests
from the web still run inside `openv-core` with its permissions and telemetry.

## 4. How a player connects: single-use tickets

A player in game never gets a long-lived secret.

1. The `openv-ui` page asks its game client for a ticket; the client asks the server (`realtime:ticket`, an RPC
   with a rate limit).
2. `openv-core` resolves `source → sessionId → accountId` as for any RPC, creates a random ticket, and sends it to
   the sidecar over the link with the account, session and the topics the player may join (from their permissions
   at that moment). It answers the player with the ticket and the sidecar's public address.
3. The page opens the WebSocket and sends the ticket first. The sidecar accepts it **once**, only within
   **30 seconds**, and binds the connection to that session.
4. When the session ends (drop, logout) or the player's permissions change, the game server tells the sidecar,
   which closes or narrows the connection. The game server is always the one that decides.

Refused tickets (unknown, reused, expired) are reported back over the link and recorded by `openv-core` in
`security_telemetry`, like any other refusal.

## 5. What is pushed

Topics are declared in `@openv/contracts` with a `zod/mini` schema and the permission needed to join, like RPCs:

| Topic | Carries | Needs | Replaces |
| :--- | :--- | :--- | :--- |
| `telemetry` | each new event, filtered to the streams the viewer may read | `system.telemetry.events.read` | Logs' 3-second polling |
| `sessions` | joins, leaves, character changes | `system.players.sessions.read` | Players' 15-second refresh |
| `doctor` | the report when a check changes state | `system.diagnostics.doctor.read` | manual Run again |

Each message is checked against its schema on both sides. A message to a topic is sent only to connections whose
holder had the topic's node when they joined, and the game server narrows that when permissions change (§4).

## 6. The Control Plane in a browser

Staff open the sidecar's web address and sign in. Every screen is the same as in game, and every request goes
through the link to `openv-core` and is checked against **that staff member's account**, exactly as in game.

**Decision 2: how web staff sign in.** Owner chose **A**. Options were:

- **A. A code from the game (recommended for the first slice):** a staff member types a console or chat command in
  game, gets a one-time code, and enters it on the web page. The web session is tied to their account, expires
  after a set time, and ends when their role is taken away. Needs nothing outside OpenV.
- **B. Discord login (OAuth2):** sign in with Discord; the account is found from the Discord identifier FiveM
  recorded for it. Easier day to day, but needs a Discord application and only works for staff who linked Discord
  to FiveM.

## 7. The Discord bot

Runs inside the sidecar. First slice, read-only: post when the server starts or stops, answer a status command
(players online, doctor summary), and optionally post security events to a staff channel. Any later bot action that
changes something (kick, whitelist) goes over the link to `openv-core` like a web request, with the Discord user
mapped to an account and checked against its permissions.

**Decision 3 (owner):** the bot follows after the live pushes and the web side.
The existing Discord **webhooks** for logs stay as they are either way.

## 8. Running it

- **Off by default.** It runs only when the server owner sets the sidecar address and secret convars; `doctor`
  shows it as **Off**, **Connected** or **Can't reach it**.
- **Where:** on the same machine as FXServer by default, listening on localhost for the game server's link. The
  public side (players' and web staff's connections) is put behind the owner's reverse proxy with TLS; the doc for
  it will be in the owner guides.
- **Started** next to FXServer by the owner (or txAdmin's process manager), not by FXServer itself. Like
  `server-data/`, it has its own folder and never puts a `package.json` above `server-data/` (invariant 10).
- **Licences:** MIT. Libraries only with MIT-compatible licences.

## 9. Things to verify before building

Per AGENTS.md §2, each is proved and added to `docs/reference/fxserver-apis.md` in the task that first uses it:

- `UNVERIFIED:` Node 22's built-in `WebSocket` client inside FXServer's Node runtime (for the outbound link).
  Fallback: the MIT `ws` package bundled into `openv-core`.
- `UNVERIFIED:` the NUI page (CEF) opening a `wss://` connection to another host. Fallback: route through the game
  client, which loses most of the benefit for in-game screens but keeps the web side and bot.
- New convars (sidecar address, shared secret) and the RPC `realtime:ticket` are added to
  `docs/reference/convars.md` and contracts when built, not before.

## 10. Build order once signed off

1. The link, tickets and the `telemetry` topic; Logs' Watch live uses it when the sidecar is on.
2. `sessions` and `doctor` topics.
3. The web Control Plane with the sign-in from Decision 2.
4. The Discord bot (Decision 3).

Each slice is tested in game and in a browser, with the sidecar both on and off, before the next.
