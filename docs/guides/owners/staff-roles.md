---
title: Staff roles
description: Set up staff roles, give them to people, and give one person an extra permission for a while.
sidebar:
  order: 2
---

# Staff roles

A role is a named set of permissions, such as **Moderator** or **Admin**. You give people roles; you rarely give
permissions one by one.

OpenV starts with three roles, each building on the one before:

| Role | Builds on | Can |
| :--- | :--- | :--- |
| Moderator | | nothing yet: add what your moderators need |
| Admin | Moderator | everything a moderator can, and give people personal permissions |
| Owner | Admin | everything |

"Builds on" means a role gets everything its parent role has, plus its own permissions.

## See what a role can do

Open **Roles**. Each role is a card with its permissions in plain words. Each permission has a risk:

- **Low risk:** looking at things, or things that only affect yourself.
- **Affects other players:** always recorded.
- **High risk:** creating money, changing permissions, publishing settings, bans. These need a reason every time.

## Change a role

You need **Edit roles** (`system.rbac.roles.publish`).

1. In **Roles**, press **Edit roles**, then pick the role (or **Add a new entry** for a new one).
2. Change its name, what it builds on, or its permissions. **Add permissions** opens a searchable list grouped by
   area; **Everything in <area>** adds a whole area at once. Mark each one **Gives** or **Blocks**.
3. **Save draft**, then **Publish draft** with a reason. Staff holding the role get the change straight away.

The server refuses a role change that would give its members something you don't have yourself, or that would break
the roles (a role building on itself, or the Owner role losing "everything"). The message says which.

Made a mistake? Open the role's **History** and press **Go back to this version** on the last good one.

## Give someone a role

1. Open **Players** and click the player. For someone offline, use **Someone who is offline?** with their account
   number.
2. Open the **Permissions** tab and press **Give role** next to the role. **Take away** removes it.

You need `system.rbac.roles.assign`, and you can only give a role whose permissions you hold yourself.

The console does the same: `role add <server id or account:id> <role>`.

## Give one person an extra permission

For a one-off ("let Sam publish taxes this weekend"), use a personal permission instead of a new role:

1. On the player's **Permissions** tab, press **Add a personal permission**.
2. Pick the permission, choose **Give it** or **Block it**, how long it lasts (30 minutes to 2 weeks, or never), and
   why.

High-risk personal permissions can't be permanent unless you hold `system.rbac.grants.critical`. When it ends, it
is removed by itself and logged.

## Check what someone can do

On the player's **Permissions** tab, **Can they…?** answers yes or no for any permission, and says why (one of their
roles, a personal permission, or nothing).

Full rules: [Permissions Reference](/reference/permissions/).
