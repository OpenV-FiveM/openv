---
title: Public Documentation Site
description: How framework/apps/docs renders docs/ into the public website, how pages are organised by audience, and how docs stay in sync with code.
sidebar:
  order: 4
---

# Public Documentation Site

> **Status:** Signed off 2026-12-10 (Gate S0). The site app is built in Phase 1.

## 1. One folder, two readers

`docs/` is read by **AI agents** (as their source of truth) and by **people** (as the public website). There is no
second copy. `framework/apps/docs` is an Astro Starlight app whose content collection loads `docs/**/*.{md,mdx}`
directly (Astro `glob` loader with `base: '../../../docs'`, proven by the first `docs:build` on 2026-12-10), so a
merged doc change is a published doc change.

Pages are written to read well on GitHub too: each opens with a `# Title` and links to other pages as relative `.md`
files (`ledger.md#reversals`) or site paths (`/reference/commands/`). A small remark plugin
(`framework/apps/docs/src/remark-docs.ts`) drops the leading H1 (Starlight prints the title) and rewrites links:
`.md` pages and site paths get the site's `base`, other repo files link to GitHub. Run the site locally with
`pnpm docs:dev`; `pnpm docs:build` writes `framework/apps/docs/dist`.

## 2. Information architecture

| Sidebar group | Folder / files | Audience | Contents |
| :--- | :--- | :--- | :--- |
| Introduction | `docs/index.md` | everyone | What OpenV is, status, where to start |
| Architecture | `docs/00`–`05` | contributors, module devs | Vision, workspace, kernel, UI/Control Plane, this page, roadmap |
| Server owners | `docs/guides/owners/` | owners | Install, `server.cfg`, txAdmin recipes, doctor, upgrades, backups, Control Plane how-tos |
| Module developers | `docs/guides/modules/` | module devs | Create a module, RPC contracts, ledger usage, permissions, config records, testing |
| Reference | `docs/reference/` | everyone | Exact facts: SDK, events/RPCs, permissions, commands, config namespaces, database tables, telemetry events, FXServer API ledger |
| Contributing | `docs/contributing/` | contributors | Workflow, conventions, phase locks, licence hygiene, AI agent rules (mirrors `AGENTS.md`) |
| Decisions | `docs/decisions.md` | everyone | Dated owner decisions |

Reference pages carry side badges (`server`, `client`, `shared`) and a risk-tier badge for permission nodes.

## 3. Page rules

- Every page has frontmatter `title` and `description`; optional `sidebar.order`.
- Write for the reader of that section: owners get steps and expected output; developers get signatures and examples
  that compile; reference pages are tables, not prose.
- Every code example in `guides/modules/` is either copied from a tested file or checked by the docs build (see §4).
- No marketing claims that are not backed by a test or a doctor check.
- Status banners on pages describing unbuilt features: `> **Status:** planned (Phase N)`.

## 4. Keeping docs in sync with code

1. **Rule (AGENTS.md §4):** any change to a public surface ships its docs in the same commit.
2. **Generated reference.** `pnpm docs:gen` (`framework/tooling/src/docs-gen.ts`) reads `@openv/contracts` and writes
   `docs/reference/generated/{rpc,events,permissions,telemetry,config}.md`: every RPC and event with its exact input,
   output or payload shape (from the zod schemas), rate limit and permission; every permission node and risk tier;
   every telemetry event and stream; every config namespace. Generated files say so in a header and are never
   hand-edited. Direction and meaning stay on the hand-written pages, which the generated ones link to.
3. **`pnpm docs:check`** (part of `pnpm check` and CI) fails when:
   - a generated page is stale or no longer generated (run `pnpm docs:gen`);
   - a page lacks `title` / `description`;
   - an internal link points at no page;
   - an RPC, event, permission node, telemetry event, config namespace or console command is in contracts but not on
     its reference page (`rpc.md`, `permissions.md`, `telemetry.md`, `config.md`, `commands.md`), or a name
     in the first column of the RPC, permission or telemetry tables is not in contracts;
   - an `ov_*` table created by a migration has no heading of its own in `docs/reference/database.md`, or the
     reverse;
   - code outside `src/domain/` calls a function the `@citizenfx` typings declare and
     `docs/reference/fxserver-apis.md` does not list (standard JavaScript timers excepted).
   Links to a heading (`page.md#section`) are checked for the page only, not the heading.
4. **PR template** includes the Task Gate's "Public docs sync" item.
5. **`pnpm docs:build`** builds the site with Starlight's search (Pagefind); CI publishes `main`.

## 5. Versioning and hosting

- Until 1.0 the site documents `main`, with per-page status banners.
- From 1.0, tagged releases get versioned snapshots; `main` is labelled "next".
- **Hosting: GitHub Pages** (owner decision, 2026-12-10). The hub's `.github/workflows/docs.yml` builds
  `framework/apps/docs` on every push to `main` and deploys it to `https://openv-fivem.github.io/openv/`
  (`site` and `base: '/openv'` in `astro.config.mjs`). The hub CI also runs `pnpm docs:build`. Resource repos have
  no docs of their own beyond a short README that links here.

## 6. What does *not* go on the public site

- `server.cfg`, `.env`, secrets, internal hostnames, player data.
- Agent working memory or session logs (if adopted, they live outside `docs/` or are excluded from the collection).
- Copied text from WHIP or other (L)GPL docs. We describe our own behaviour in our own words.
