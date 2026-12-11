---
title: Declaring permissions
description: Add permission nodes for a module, protect RPCs and config with them, and check them on the server.
sidebar:
  order: 3
---

# Declaring permissions

Staff permissions are RBAC nodes: `domain.category.module.action`, lowercase, with a risk tier (`low`, `elevated`,
`critical`). An exact node can only be granted if it is declared.

## 1. Declare the group

In the module's contracts file:

```ts
// packages/contracts/src/example.ts
export const EXAMPLE_PERMISSIONS = {
  settingsPublish: {
    node: 'world.example.settings.publish',
    description: 'Draft, publish and roll back openv-example settings (example.settings).',
    riskTier: 'elevated',
  },
} as const satisfies Record<string, PermissionDefinition>;
```

## 2. List it

Add the group to `ALL_PERMISSIONS` in `packages/contracts/src/registry.ts`:

```ts
export const ALL_PERMISSIONS: readonly PermissionDefinition[] = [
  ...Object.values(KERNEL_PERMISSIONS),
  ...Object.values(EXAMPLE_PERMISSIONS),
];
```

and add a row to the node table in `docs/reference/permissions.md` (`pnpm docs:check` fails until you do).

## 3. Use it

- **On an RPC or client event:** give the definition `permission: EXAMPLE_PERMISSIONS.x.node`. Callers without it
  get `forbidden`, recorded as `rpc:rejected`.
- **On a config namespace:** its `permission` (see [Config records](/guides/modules/config-records/)).
- **Anywhere on the server:** `await Permissions.has(source, node)`; always false for a player without a session.

Grant it with the console: `perm grant <server id | account:id> world.example.settings.publish allow 12h <reason…>`, or add it to a role
(`role`); see [Commands](/reference/commands/).

Job permissions are different: they are `openv-gov` grade flags (`JOB_HIRE`, `BANK_ACCOUNT_WITHDRAW`, …) declared in
`JOB_PERMISSIONS`; see [Jobs](/reference/jobs/).
