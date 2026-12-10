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
directly (Astro `glob` loader with `base` pointing at the repo's `docs/` folder), so a merged doc change is a published
doc change. (Loading a folder outside the app is `UNVERIFIED` until the first Phase 1 `docs:build` proves it.)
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
2. **Generated reference.** `pnpm docs:gen` reads `@openv/contracts` and writes
   `docs/reference/generated/{rpc,events,permissions,telemetry,config}.md` (and later SDK pages via TypeDoc-style
   extraction). Generated files have a header saying so and are never hand-edited.
3. **`pnpm docs:check`** (part of `pnpm check` and CI) fails when:
   - generated reference is stale (regenerate and diff);
   - a page lacks `title` / `description`;
   - an internal link or anchor is broken;
   - a permission node, command, RPC, telemetry event or config namespace exists in contracts but is missing from the
     reference (or the reverse);
   - an `ov_*` table exists in migrations but not in `docs/reference/database.md`;
   - a native used in code is missing from `docs/reference/fxserver-apis.md` (name scan of `src/runtime/` and client
     folders).
4. **PR template** includes the Task Gate's "Public docs sync" item.
5. **`pnpm docs:build`** builds the site with Starlight's search (Pagefind); CI publishes `main`.

## 5. Versioning and hosting

- Until 1.0 the site documents `main`, with per-page status banners.
- From 1.0, tagged releases get versioned snapshots; `main` is labelled "next".
- **Hosting: GitHub Pages** (owner decision, 2026-12-10). The hub repo `OpenV-FiveM/openv`'s CI builds
  `framework/apps/docs` on pushes to `main` and deploys the static output to GitHub Pages (by default
  `https://openv-fivem.github.io/openv/`). Resource repos have no docs of their own beyond a short README that links
  here. The exact workflow and the Astro `site` / `base` settings for the Pages
  URL are written and verified in Phase 1.

## 6. What does *not* go on the public site

- `server.cfg`, `.env`, secrets, internal hostnames, player data.
- Agent working memory or session logs (if adopted, they live outside `docs/` or are excluded from the collection).
- Copied text from WHIP or other (L)GPL docs. We describe our own behaviour in our own words.
