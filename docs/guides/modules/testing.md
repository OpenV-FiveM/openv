---
title: Testing
description: Unit-test a module's pure logic, run the repo checks, and test on the server console and in game.
sidebar:
  order: 5
---

# Testing

## Unit tests (CI)

Pure logic goes in `src/domain/`, which has no FiveM globals (its `tsconfig.json` has `"types": []`, so using one
fails `pnpm typecheck`). Next to it, `*.test.ts` files run with `vitest` in `pnpm test` and in CI:

```ts
// openv-gov/src/domain/jobs/rules.test.ts
describe('placeGrade', () => {
  it('needs a workplace exactly when the job has them', () => {
    expect(placeGrade(police, 'lspd', 'chief')?.grade.level).toBe(99);
    expect(placeGrade(police, null, 'chief')).toBeNull();
    expect(placeGrade(shop, null, 'mechanic')?.workplace).toBeNull();
  });
});
```

Keep the decisions (rules, limits, maths) in `src/domain/` and the I/O (SDK calls, SQL) in `services/`, so the
decisions are what the tests cover.

## Repo checks

```sh
pnpm check       # oxlint, oxfmt, typecheck, invariants, docs:check
pnpm test        # vitest
pnpm build       # every resource
pnpm docs:build  # the documentation site
```

The invariants catch what a module must not do: import `openv-core` or another resource (`module-imports`), write
SQL outside `services/` or with interpolation (`sql-location`, `sql-params`), touch another resource's `ov_*`
table (`table-ownership`). `docs:check` fails when a declared name has no documentation.

## On the server

Give the module console commands (`RegisterCommand(name, handler, true)`, answering only `source === 0`) that
exercise its services, like `example greeters` or `givejob`. Then:

```sh
pnpm server
```

and run them in the server console, with `doctor` at the end (it reports each resource's migrations). Commands are
declared in contracts and documented like everything else.

## In game

Connect, play a character (`char play <id>` in F8 with `openv-devtest`) and use the module's F8 commands or keys.
The client log is `%LOCALAPPDATA%\FiveM\FiveM.app\logs\CitizenFX_log_*.log`.
