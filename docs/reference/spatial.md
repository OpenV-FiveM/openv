---
title: Zones Reference
description: Zone shapes, how OpenV decides who is inside a zone, and how zones are published and sent to players.
---

# Zones Reference

> **Status:** Phase 1. Zone shapes, the server registry, the client mirror and the `zone` / `zones` commands are
> built; other resources query zones through the SDK (Phase 2). Zones can be drawn in the game with the Control
> Plane's [zone builder](/reference/control-plane/#zone-builder) (Phase 3). Design:
> [Core Kernel Specification §5](/02-core-kernel-spec/).

Zones are [config records](/reference/config/) in the namespace `spatial.zones`; the record key is the zone id.
Publishing needs `world.spatial.zones.publish` (critical) and a reason, and every change is versioned and can be
rolled back.

## Zone record

| Field | Type | Notes |
| :--- | :--- | :--- |
| `label` | text, 1–64 characters | Shown to staff |
| `shape` | one of the shapes below | |
| `bucket` | whole number ≥ 0, or `null` | Routing bucket the zone exists in; `null` = every bucket |
| `enabled` | boolean | Disabled zones match nothing and are not sent to players |

## Shapes

Coordinates are GTA world metres. Sizes must be above 0, and a zone may span at most 20 000 m.

| `type` | Fields | Notes |
| :--- | :--- | :--- |
| `box` | `center {x,y,z}`, `length`, `width`, `heading`, `minZ?`, `maxZ?` | `length` runs along the heading (degrees, 0 = north, counter-clockwise like GTA). No `minZ`/`maxZ` = no height limit |
| `sphere` | `center {x,y,z}`, `radius` | |
| `cylinder` | `center {x,y}`, `radius`, `minZ`, `maxZ` | |
| `poly` | `points [{x,y}…]` (3–256), `minZ?`, `maxZ?` | Any simple polygon, concave allowed; must enclose some area |
| `combo` | `parts` (1–32 of the shapes above) | Inside any part counts as inside |

On publish the shape is also checked for a `minZ` above its `maxZ` and for polygons with no area.

## Who is inside

- **The server decides.** It reads the player's ped position (`GetPlayerPed`, `GetEntityCoords`) and routing bucket
  (`GetPlayerRoutingBucket`) itself and tests the published zones. Nothing a client says about zones is trusted.
- Lookups use a grid of 128 m cells, so only zones near the point are tested.

## Client mirror

Each player's game loads the enabled zones once (`spatial:zones`, in pages of 100) and then receives one
`spatial:zoneChanged` event per published change: never the whole set again. A watcher checks the player's position
every 250 ms near a zone and every 2 s elsewhere. Client enter/exit is for hints and display only; the client can't
see its routing bucket, so it ignores buckets.

## Example

```text
config set spatial.zones legion {"label":"Legion Square","shape":{"type":"box","center":{"x":195,"y":-933,"z":30},"length":80,"width":60,"heading":50,"minZ":20,"maxZ":60},"bucket":0,"enabled":true}
config publish spatial.zones legion first zone
zone where 1
```
