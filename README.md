# OpenV

[![Join the OpenV Discord](https://img.shields.io/discord/1580597967742836748?style=for-the-badge&logo=discord&logoColor=white&label=Discord&color=5865F2)](https://discord.gg/59jFg4K2Kd)

**OpenV** is an open-source, MIT-licensed, server-authoritative FiveM framework written in TypeScript, and the
complete roleplay server built on it: characters, jobs, police and EMS, vehicles, housing, phone, crime and more.
Run it as shipped, or turn modules off and bring your own. Every planned system is in the
[Feature Catalogue](docs/feature-catalogue.md).

> **Status:** Phases 1 (core kernel), 2 (SDKs, characters, jobs) and 3 (the UI and the staff panel) signed off. Now:
> Phase 4, the playable base.
> Built: database layer and migrations, sessions, RPC guardrails, telemetry with Discord logs, the state-bag guard,
> the double-entry ledger, permissions, versioned config records with live tax rules, zones, `doctor`,
> `support-bundle`, `/bug`, the `openv-devtest` cheating-client checks, the server and client SDKs, characters, the
> connect queue, whitelist and bans, keybinds, jobs (`openv-gov`), module guides and the docs site
> (<https://openv-fivem.github.io/openv/>). Phase 3: the `openv-ui` kit and the in-game staff panel (Doctor,
> Players, Money, Logs, Roles, Config with change sets, zone and spawn point builders), with
> [owner guides](docs/guides/owners/control-plane.md). Phase 4 so far: every system inventoried, the character
> select scene (`openv-player`) with the bus stop spawn screen, and the status HUD.
> Nothing is released or playable yet. Console commands: [`docs/reference/commands.md`](docs/reference/commands.md).

## What OpenV is for

A framework a server owner can trust with a real economy and a real staff team:

- **Server authority, zero client trust.** Clients send intents; the server validates, authorises, rate-limits,
  times and records everything.
- **Money in a double-entry ledger.** Integer cents, balanced transactions, cash as a ledger account (never an
  item), and taxes applied by the ledger itself so no caller can forget them.
- **Granular permissions.** Dotted permission nodes, roles, and per-staff allow/deny overrides that can expire, with
  risk tiers for dangerous actions.
- **Live, versioned configuration.** Locations, prices, toggles and tunables are config records edited in game with
  `Draft → Publish` and one-click rollback (Control Plane, Phase 3).
- **Forensic tracing.** Every state change carries a `correlationId` and lands in one of four telemetry streams
  (`ledger`, `config_audit`, `world_activity`, `security_telemetry`).
- **Diagnosable.** `doctor` reports what is wrong with a setup and how to fix it; `support-bundle`
  produces a redacted snapshot for maintainers.
- **One NUI host.** Only `openv-ui` owns the browser layer and input focus, so modules can't fight over the cursor.

## Roadmap

| Phase | Scope | Status |
| :--- | :--- | :--- |
| Gate S0 | Architecture sign-off (`docs/00`–`05`) | Signed off |
| 1 | Core kernel and runtime: workspace and tooling, contracts, `openv-core` (database adapter, sessions, RPC, ledger and taxes, RBAC, spatial, state-bag guard, telemetry, diagnostics), docs site | Signed off |
| 2 | SDKs and foundational modules: `@openv/sdk-server` / `sdk-client`, characters, `openv-gov` (treasury, tax policy, societies) | Signed off |
| 3 | `openv-ui` (notifications, dialogs, progress, menus, character screen) and `openv-control-plane` (staff panel) | Signed off |
| 4 | Playable base: characters and appearance, HUD, chat, staff panel and anticheat, inventory, finance and shops, vehicles, garages, medical, world | **In progress** |
| 5 | Services and jobs: police, EMS, dispatch, MDT, jail, mechanics, businesses, civilian jobs | Locked |
| 6 | The living city: phone and laptop, housing, crime and heists, gangs, casino | Locked |

Full plan and exit criteria: [`docs/05-roadmap.md`](docs/05-roadmap.md).

## Repositories

Like the rest of the [OpenV-FiveM](https://github.com/OpenV-FiveM) organisation, every resource has its own repo.
This repo is the **hub**: documentation, build tooling, shared contracts, and every resource as a git submodule.

| Repo | What it is |
| :--- | :--- |
| `openv` (this repo) | Docs, tooling, `@openv/contracts`, `@openv/shared`, `server-data/` examples |
| [`openv-core`](https://github.com/OpenV-FiveM/openv-core) | The kernel resource |
| [`openv-example`](https://github.com/OpenV-FiveM/openv-example) | The sample module, built only on the SDK |
| [`openv-player`](https://github.com/OpenV-FiveM/openv-player) | Player systems: the character select scene, then appearance, needs, medical and more |
| [`openv-devtest`](https://github.com/OpenV-FiveM/openv-devtest) | Development only: plays a cheating client to prove the kernel refuses it |

```sh
git clone --recurse-submodules https://github.com/OpenV-FiveM/openv
cd openv/framework
corepack enable   # once, if pnpm is not installed
pnpm install
pnpm check && pnpm test && pnpm build
```

## Documentation

`docs/` is both the source of truth and the content of the public docs site: <https://openv-fivem.github.io/openv/>.

- [Vision & Architecture](docs/00-vision-and-architecture.md)
- [Workspace & Tooling](docs/01-workspace-and-tooling.md)
- [Core Kernel Specification](docs/02-core-kernel-spec.md)
- [Control Plane & UI](docs/03-control-plane-and-ui.md)
- [Public Documentation Site](docs/04-public-docs-site.md)
- [Roadmap](docs/05-roadmap.md)
- [Server owner guides](docs/guides/owners/control-plane.md)
- [Decisions Log](docs/decisions.md)
- [Verified FXServer & oxmysql API Ledger](docs/reference/fxserver-apis.md)

## Community

Join the [OpenV Discord](https://discord.gg/59jFg4K2Kd) for announcements, help and development chat. Security issues
are never reported there: use GitHub's private vulnerability reporting.

## Contributing

Read [`AGENTS.md`](AGENTS.md) first. It applies to human contributors and AI agents alike: phase locks,
no-guessing rules for APIs and names, architecture invariants, and the rule that docs ship in the same change as code.

## License

[MIT](LICENSE).
