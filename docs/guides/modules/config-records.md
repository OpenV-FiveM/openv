---
title: Config records
description: Give a module server-owner settings with a schema, defaults, Draft → Publish and rollback.
sidebar:
  order: 4
---

# Config records

Prices, toggles, texts and tunables are config records, never constants in code: owners change them without a
restart, every version is kept, and any version can be rolled back.

## 1. Declare the namespace

```ts
// packages/contracts/src/example.ts
export const EXAMPLE_CONFIG = {
  /** One record, `default`: the reply `example greeting` prints. */
  settings: defineConfigNamespace('example.settings', {
    owner: 'openv-example',
    schema: z.object({ greeting: z.string().check(z.minLength(1), z.maxLength(64)) }),
    schemaVersion: 1,
    permission: EXAMPLE_PERMISSIONS.settingsPublish,
    defaults: { default: { greeting: 'Hello from openv-example' } },
  }),
} as const;
```

Add it to `MODULE_CONFIG_NAMESPACES` in `packages/contracts/src/registry.ts` and document it in
`docs/reference/config.md`. The kernel keeps the schema; only `owner` may register the namespace.

Give every field plain words with `fieldInfo`, so staff never see its schema name: a `title`, a `description` when
it needs one, `options` for each choice, and a `unit` for money, percentages and times. The keys are listed in
[field names](/reference/config/#field-names).

```ts
greeting: z.string().check(z.minLength(1), z.maxLength(64), fieldInfo({ title: 'Greeting' })),
```

## 2. Register it and react to changes

```ts
// openv-example/src/server/example/controllers/settings.ts
let greeting = EXAMPLE_CONFIG.settings.defaults?.default?.greeting ?? '';

async function register(): Promise<void> {
  const registered = await Config.register(EXAMPLE_CONFIG.settings, (values) => {
    greeting = values.get('default')?.greeting ?? greeting;
    log.info('settings applied', { greeting });
  });
  if (!registered.ok) log.error('could not register example.settings', { reason: registered.reason });
}
void register();
```

The callback runs with every published value (defaults included) right away and after each publish or rollback.
`Config.published(namespace)` reads the same values on demand.

## 3. Change it

```text
config set example.settings default {"greeting":"Hi from the config"}
config publish example.settings default new greeting
config history example.settings default
config rollback example.settings default 1 back to the first version
```

A value that doesn't match the schema is refused (`invalid_payload` with the reason). Every publish is recorded in
`config_audit`. The Control Plane screens (Phase 3) edit the same records.
