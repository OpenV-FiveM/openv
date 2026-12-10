---
title: OpenV Framework Documentation
description: Server-authoritative FiveM runtime kernel with double-entry ledger, native taxes, granular RBAC, and a live in-game Control Plane.
---

# Welcome to OpenV

**OpenV** is an open-source, server-authoritative FiveM framework engineered as a deterministic runtime kernel (`openv-core`) with typed shared contracts (`@openv/contracts`), a single unified NUI host (`openv-ui`), and schema-driven domain modules.

## Why OpenV Exists
- **Contextual Double-Entry Economy & Native Taxes:** Every financial mutation carries a transaction category and `correlationId`, enabling automatic tax splits and treasury routing from day one.
- **Live In-Game Control Plane:** Create garages, businesses, zones, and economy policies visually in-game with 3D gizmos, **Draft -> Publish** sandboxes, and 1-click rollbacks.
- **Granular Dotted-Node RBAC:** Control every tool and toggle (`domain.category.module.action`) via roles, individual staff overrides, and timed grants.
- **Single NUI Host (`openv-ui`):** One shared Chromium layer for HUDs, notifications, menus, and Control Plane views—avoiding focus traps and duplicate UI bundles.
- **Forensic Causality Logging:** Reconstruct any incident across modules using a single `correlationId`.

> **Status:** architecture under review (Gate S0). Nothing is released yet.

## Start here

- [Vision & Architecture](/00-vision-and-architecture/)
- [Workspace & Tooling](/01-workspace-and-tooling/)
- [Core Kernel Specification](/02-core-kernel-spec/)
- [Control Plane & UI](/03-control-plane-and-ui/)
- [Public Documentation Site](/04-public-docs-site/)
- [Roadmap](/05-roadmap/)
- [Decisions Log](/decisions/)
