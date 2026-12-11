---
title: Players, logs and health
description: See who is online and what they did, search the server logs or watch them live, and check the server's health.
sidebar:
  order: 6
---

# Players, logs and health

## Players

Open **Players** (`system.players.sessions.read`) to see everyone online: server id, name, the character they are
playing, and how long they have been on. Search by name, character, server id or state id.

Click a player to open their page:

- **Overview:** every character on their account, with the one being played now marked.
- **Activity** (`system.players.activity.read`): what they did and what happened to them, newest first: joining
  and leaving, characters made and played, roles given, requests the server refused, bans. Filter by type.
- **Permissions:** their roles and personal permissions ([Staff roles](/guides/owners/staff-roles/)).

For someone who is offline, press **Someone who is offline?** and enter their account number.

## Logs

Open **Logs** (`system.telemetry.events.read`) to see everything the server recorded, newest first. Each line says
what happened in plain words, who did it, and who it was about.

- **Filter by type:** Money, Settings and permissions, In the city, Security. Security lines have a red edge.
- **Every kind of event** narrows to one kind, such as "Setting published".
- **Search** an account number (`12`), a character (`character:12`), or a 26-character **log reference**.

Every action has a log reference, shown on its details. Searching it, or pressing **Everything from this action**,
shows the whole story of that one action: the request, what it changed, any tax taken.

**Watch live** adds new events at the top every few seconds, keeping your filters. Choose **Security** and Watch
live to keep an eye on refused requests and other warning signs while the server runs.

## Doctor

Open **Doctor** (`system.diagnostics.doctor.read`) to check the server's health: the database, migrations, security
settings, the money books and more. Problems are listed first. Each check is **Good**, **Check** or **Problem**;
click it to see what the server found and **How to fix** it. **Run again** checks again after a fix.

The `doctor` console command shows the same thing, and it runs by itself each time the server starts.

Full details: [Control Plane Reference](/reference/control-plane/) and [Commands](/reference/commands/).
