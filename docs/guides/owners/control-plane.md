---
title: The staff panel
description: Open the Control Plane, give yourself and your staff access, and find your way around its sections.
sidebar:
  order: 1
---

# The staff panel

The Control Plane is OpenV's in-game staff panel. Everything you change there is checked by the server, recorded in
the logs, and can be looked up later. You never edit files or restart resources to change a setting.

## Give yourself access

A fresh server has no staff. From the server console (or txAdmin's live console):

1. Join the server, then run `sessions` in the console. Note your **account** number (it stays the same every time
   you join; your server id changes).
2. Run `role add account:<your account> owner`, for example `role add account:1 owner`.
3. Run `doctor`. The warning that nobody holds `owner` is gone.

The `owner` role can do everything, so keep it for yourself and the people you trust completely. Give everyone
else a smaller role ([Staff roles](/guides/owners/staff-roles/)).

## Open it

Press **Home** in game. Press Home again or **Escape** to close it. Players can change the key in Settings → Key
Bindings → FiveM.

If someone presses Home with no access, they get "You have no access" and nothing opens.

## What each section is for

Staff only see the sections their role allows. Each one shows its permission in brackets, so you know what to
give.

| Section | Use it to | Guide |
| :--- | :--- | :--- |
| **Doctor** | check the server is healthy, and see how to fix what isn't (`system.diagnostics.doctor.read`) | [Players, logs and health](/guides/owners/players-and-logs/#doctor) |
| **Players** | see who is online, open a player's page, give roles (`system.players.sessions.read`) | [Players, logs and health](/guides/owners/players-and-logs/) |
| **Money** | look at any account and its history, fix balances, undo payments (`economy.ledger.accounts.read`) | [Fixing money](/guides/owners/money/) |
| **Logs** | search everything that happened, or watch it live (`system.telemetry.events.read`) | [Players, logs and health](/guides/owners/players-and-logs/#logs) |
| **Roles** | see what each staff role can do, and edit roles (`system.rbac.roles.read`) | [Staff roles](/guides/owners/staff-roles/) |
| **Config** | change the server's settings: taxes, zones, spawn points, character rules, whitelist, queue | [Changing settings](/guides/owners/changing-settings/) |

Some buttons inside a section need more than the section itself, such as **Add money** or **Undo this payment**.
They only show to staff who hold that extra permission.

## Three rules worth knowing

- **Nothing changes for players until you publish.** Settings are saved as drafts first.
- **High-risk actions ask for a reason.** Publishing settings, giving money and undoing payments all need one, and it
  is kept in the logs.
- **You can only give what you have.** Staff can't hand out a permission or role that gives more than they hold
  themselves.
