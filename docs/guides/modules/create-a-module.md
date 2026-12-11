---
title: Create a module
description: Scaffold an OpenV module, declare its names in contracts, and talk to openv-core only through the SDK.
sidebar:
  order: 1
---

# Create a module

A module is a resource under `framework/resources/[modules]/` that uses `@openv/sdk-server` and `@openv/sdk-client`
and nothing from `openv-core` itself. `openv-example` is the working sample; every snippet on these pages comes from
it or from `openv-gov`.

## 1. Scaffold

```sh
pnpm new openv-mymodule --group modules
pnpm install
```

You get `resource.config.ts` (the manifest is generated from it), `src/server/index.ts`, `src/client/index.ts` and a
`tsconfig.json` per side. Delete the client side if the module has none, and drop it from `typecheck` in
`package.json`. Entry files only import:

```ts
// openv-example/src/server/index.ts
import './example/controllers/settings.ts';
import './example/controllers/greet.ts';
import './example/controllers/hooks.ts';
import './example/controllers/commands.ts';
```

Folders follow `src/{server,client}/<feature>/{controllers,services}`. SQL lives only in `services/`, pure logic in
`src/domain/` (with its own `tsconfig.json` and tests, see [Testing](/guides/modules/testing/)).

## 2. Declare your names first

Every name a module uses is declared in `@openv/contracts` before it is used, in a file for the module
(`packages/contracts/src/example.ts`):

```ts
export const EXAMPLE_RPCS = {
  /** Client → server: answers who the server thinks you are, the zones you are in and how often you asked. */
  greet: defineRpc('example:greet', {
    input: z.object({ note: z.optional(z.string().check(z.maxLength(64))) }),
    output: z.object({
      principal: z.string(),
      zones: z.array(z.string()),
      greetings: z.number(),
      serverTime: z.number(),
    }),
  }),
} as const;
```

The same goes for events, keybinds, state keys, telemetry names (`TELEMETRY_EVENTS`), permission nodes
([Declaring permissions](/guides/modules/declaring-permissions/)) and config namespaces
([Config records](/guides/modules/config-records/)). An undeclared name is refused at runtime (`unknown_name`) and
`pnpm docs:check` fails until it is documented in `docs/reference/`.

## 3. Server: answer the RPC

The kernel has already checked the session, rate limit, permission and input. `ctx` says who is calling; never trust
anything the client sends about itself.

```ts
// openv-example/src/server/example/controllers/greet.ts
const registered = Rpc.register(EXAMPLE_RPCS.greet, async ({ note }, ctx) => {
  const counted = await countGreeting(ctx.accountId, ctx.correlationId);
  if (!counted.ok) throw new Error(`could not count the greeting: ${counted.reason}`);
  const count = counted.value;
  const zones = Zones.ofPlayer(ctx.source);
  const written = State.player(ctx.source, EXAMPLE_STATE_KEY, count);
  if (!written.ok) log.warn('could not write state', { reason: written.reason });
  Telemetry.record('example:greeted', {
    correlationId: ctx.correlationId,
    sessionId: ctx.sessionId,
    data: { zones: zones.length, note: note ?? null },
  });
  return { principal: ctx.principal, zones, greetings: count, serverTime: Date.now() };
});
if (!registered.ok) log.error('could not register example:greet', { reason: registered.reason });
```

## 4. Client: call it

```ts
// openv-example/src/client/example/controllers/greet.ts
const result = await Rpc.call(EXAMPLE_RPCS.greet, { note });
if (!result.ok) return console.log(`example: ${result.error}`);
const { principal, zones, greetings } = result.data;
```

## 5. Build and run

```sh
pnpm check     # lint, types, invariants (module-imports, sql-location, table-ownership…), docs
pnpm build     # writes server-data/resources/[modules]/openv-mymodule
pnpm server
```

`[modules]` is ensured by `server-data/config/resources.cfg`. A module depends on `openv-core`; `restart` and
`ensure` of a module are safe (its old registrations are released). Restarting `openv-core` stops its dependents:
`ensure [modules]` afterwards.

Next: [Using the ledger](/guides/modules/using-the-ledger/), [Declaring permissions](/guides/modules/declaring-permissions/),
[Config records](/guides/modules/config-records/), [Testing](/guides/modules/testing/). Every SDK function:
[SDK Reference](/reference/sdk/).
