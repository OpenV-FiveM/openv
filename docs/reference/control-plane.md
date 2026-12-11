---
title: Control Plane
description: openv-control-plane, the in-game staff panel - opening it, sections and the nodes that show them, and the Doctor section.
---

# Control Plane

> **Status:** Phase 3, first slice. The panel shell and the **Doctor** section are built. Config editing (Draft →
> Validate → Diff → Publish → Rollback), players and sessions, roles, taxes, the ledger explorer, the live monitor,
> correlation search and the 3D builders follow ([Feature catalogue](/feature-catalogue/)).

`openv-control-plane` is the in-game staff panel over config records and the kernel's operator tools
(`docs/03-control-plane-and-ui.md` Part B). Its screens are module views rendered inside `openv-ui`
([UI: Module views](/reference/ui/#module-views)); it reaches the kernel only through the SDK.

## Opening it

Press **Home** (the `admin_menu` bind, Sandbox's; players rebind it in Settings → Key Bindings → FiveM). The client
asks the server which sections the player may see (`controlPlane:sections`):

- no sections: a "You have no access" notification, and the panel does not open;
- otherwise the panel opens on the first section. Home again or Escape closes it.

## Sections

Each section is shown only to holders of its node, and **every call a section makes checks the node again on the
server** (the RPC declares the permission in contracts), so a modified client gains nothing.

| Section | Node | Risk tier | What it shows |
| :--- | :--- | :--- | :--- |
| Doctor | `system.diagnostics.doctor.read` | `low` | Every `doctor` check, problems first, with the fix for each |

The `owner` role holds `*`, so it sees every section. To let a role see one, add its node to the role
([Permissions](/reference/permissions/)).

## Doctor

The [`doctor`](/reference/commands/) console command as a screen: the overall status, counts, and one row per
check (status, area, message), failures and warnings first. Selecting a check shows its id, message and **How to
fix**. **Run again** reruns the checks (`controlPlane:doctor`, at most one call a second).

## RPCs

| Name | Direction | Permission | Answers |
| :--- | :--- | :--- | :--- |
| `controlPlane:sections` | client → server | none | the sections the caller may see and their player name |
| `controlPlane:doctor` | client → server | `system.diagnostics.doctor.read` | the doctor report |
