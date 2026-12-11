---
title: Realtime Reference
description: The optional realtime sidecar - settings on both sides, topics, tickets, the link protocol and close codes.
---

# Realtime Reference

The realtime sidecar (`framework/apps/realtime`) carries live staff data. It is optional: with it off, every screen
works as before. Design and rules: [Realtime Sidecar](/06-realtime-sidecar/). How to run it:
[Live updates](/guides/owners/live-updates/).

> **Status:** Phase 3. Built: the link, tickets and the `telemetry`, `sessions` and `doctor` topics (Logs, Players and
> Doctor update live). The web Control Plane and the Discord bot follow.

## Settings

**Game server** (`server.cfg`, `REALTIME_CONVARS` in contracts; read when `openv-core` starts):

| Convar | Default | Notes |
| :--- | :--- | :--- |
| `openv_realtime_url` | unset | Where `openv-core` connects, e.g. `ws://127.0.0.1:30125`. Unset: off |
| `openv_realtime_secret` | unset | Shared with the sidecar. Unset: off. Secret |
| `openv_realtime_public_url` | `openv_realtime_url` | Where players' screens connect, e.g. `wss://live.example.com` |

**Sidecar** (environment variables):

| Variable | Default | Notes |
| :--- | :--- | :--- |
| `OPENV_REALTIME_SECRET` | none (required) | At least 16 characters; the same as `openv_realtime_secret` |
| `OPENV_REALTIME_HOST` | `127.0.0.1` | Address to listen on. `0.0.0.0` only behind a TLS reverse proxy |
| `OPENV_REALTIME_PORT` | `30125` | One port for the game server's link and players' screens |
| `OPENV_REALTIME_REMOTE_LINK` | unset | `1` accepts the game server's link from another machine (normally only from the same machine) |

Start it with `pnpm realtime` from `framework/`.

## Topics

Declared in `REALTIME_TOPICS` (contracts), each with the node a viewer needs and a `zod/mini` schema:

| Topic | Needs | Carries |
| :--- | :--- | :--- |
| `telemetry` | `system.telemetry.events.read` | every telemetry event as it is recorded (`LiveEvent`: stream, name, correlation id, actor, subject, data cut to 2 000 characters, time). No database id yet |
| `sessions` | `system.players.sessions.read` | `{ change: joined \| left \| character }` when a session starts or ends, or a character spawns, logs out or is kicked for idling. Players then fetches its rows again through `controlPlane:sessions` (at most once a second), so the rows themselves never travel through the sidecar |
| `doctor` | `system.diagnostics.doctor.read` | the whole doctor report, when any check's status changes. While someone watches, `openv-core` reruns the doctor every 30 seconds (`REALTIME_DOCTOR_EVERY_MS`) |

`openv-core` publishes a topic only while at least one screen receives it (the sidecar reports `interest`).

## Tickets

1. A screen asks for a ticket (`realtime:ticket`, 1 a second, burst 3). `openv-core` answers `off` (not set up, or
   this FXServer has no WebSocket client), `unavailable` (the link is down) or `nothing` (the player may receive no
   topic); otherwise it sends the sidecar the ticket, the session, the account and the topics the player's
   permissions allow, and answers with the public url and the ticket.
2. The screen connects and sends `{ "type": "auth", "ticket": … }` within 5 seconds. A ticket works **once**, for
   **30 seconds** (`REALTIME_TICKET_TTL_MS`).
3. When the session ends, `openv-core` sends `end` and the sidecar closes that session's screens. When a role or
   personal permission changes, it recomputes every viewer's topics and sends `topics`; a viewer left with none is
   closed.

Refused connections are counted by reason (`malformed`, `unknown`, `reused`, `expired`, `late`) and reported every
5 seconds; `openv-core` records each report as `realtime:ticketRefused` in `security_telemetry`.

## Link protocol

JSON text messages, schemas in contracts (`linkToSidecarSchema`, `sidecarToLinkSchema`, `clientToSidecarSchema`,
`sidecarToClientSchema`):

| From | Message | Meaning |
| :--- | :--- | :--- |
| `openv-core` | `hello { secret }` | first message of the link; only from the same machine unless `OPENV_REALTIME_REMOTE_LINK=1` |
| `openv-core` | `ticket { ticket, sessionId, accountId, topics, expiresAt }` | a player may connect once |
| `openv-core` | `topics { sessionId, topics }` | a viewer's topics changed |
| `openv-core` | `end { sessionId }` | the session ended |
| `openv-core` | `publish { topic, data }` | sent to every screen holding the topic |
| sidecar | `welcome` | the link is accepted |
| sidecar | `interest { topics }` | the topics some screen receives now |
| sidecar | `refused { reason, count }` | refused connections since the last report |
| sidecar | `ready { topics }`, `topics { topics }`, `message { topic, data }` | to a screen |

A newer link from the game server replaces the old one. When the link drops, the sidecar closes every screen and
forgets every ticket; `openv-core` reconnects with backoff (1 s doubling to 30 s).

## Close codes

| Code | Why |
| :--- | :--- |
| `4001` | wrong secret, or a link from another machine |
| `4002` | ticket refused (the reason is the close text) |
| `4003` | the game server's link went away |
| `4004` | the session ended, or the viewer may receive nothing any more |
| `4005` | a newer game server link replaced this one |
| `4007` | a screen sent more than it may (screens only listen) |

## Doctor

`realtime.link` (**Live updates service**): **off (optional)** when not set up, PASS when connected, WARN when it
can't reach the sidecar (with the last error) or this FXServer has no WebSocket client.
