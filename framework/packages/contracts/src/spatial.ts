import { z } from 'zod/mini';
import { fieldInfo } from './config.ts';
import { defineEvent, defineRpc } from './rpc.ts';

// docs/02-core-kernel-spec.md §5, docs/reference/spatial.md.

const coord = z.number().check(z.minimum(-100_000), z.maximum(100_000));
const size = z.number().check(z.gt(0), z.maximum(20_000));

export const vec2Schema = z.object({ x: coord, y: coord });
export const vec3Schema = z.object({ x: coord, y: coord, z: coord });

/** Rotated rectangle; without `minZ` / `maxZ` it has no height limit. */
export const boxShapeSchema = z.strictObject({
  type: z.literal('box'),
  center: vec3Schema,
  length: size,
  width: size,
  heading: z.number().check(z.minimum(0), z.lt(360)),
  minZ: z.optional(coord),
  maxZ: z.optional(coord),
});
export const sphereShapeSchema = z.strictObject({
  type: z.literal('sphere'),
  center: vec3Schema,
  radius: size,
});
export const cylinderShapeSchema = z.strictObject({
  type: z.literal('cylinder'),
  center: vec2Schema,
  radius: size,
  minZ: coord,
  maxZ: coord,
});
/** Simple polygon in 2D; without `minZ` / `maxZ` it has no height limit. */
export const polyShapeSchema = z.strictObject({
  type: z.literal('poly'),
  points: z.array(vec2Schema).check(z.minLength(3), z.maxLength(256)),
  minZ: z.optional(coord),
  maxZ: z.optional(coord),
});

const simpleShapeSchema = z.discriminatedUnion('type', [
  boxShapeSchema,
  sphereShapeSchema,
  cylinderShapeSchema,
  polyShapeSchema,
]);
/** Inside any part counts as inside the zone. */
export const comboShapeSchema = z.strictObject({
  type: z.literal('combo'),
  parts: z.array(simpleShapeSchema).check(z.minLength(1), z.maxLength(32)),
});
export const zoneShapeSchema = z.discriminatedUnion('type', [
  boxShapeSchema,
  sphereShapeSchema,
  cylinderShapeSchema,
  polyShapeSchema,
  comboShapeSchema,
]);

export type Vec2 = z.infer<typeof vec2Schema>;
export type Vec3 = z.infer<typeof vec3Schema>;
export type SimpleZoneShape = z.infer<typeof simpleShapeSchema>;
export type ZoneShape = z.infer<typeof zoneShapeSchema>;

/** Payload of a `spatial.zones` config record; the record key is the zone id. */
export const zoneDefinitionSchema = z.strictObject({
  label: z.string().check(z.minLength(1), z.maxLength(64), fieldInfo({ title: 'Name' })),
  shape: zoneShapeSchema.check(
    fieldInfo({ title: 'Shape', description: 'Where the zone is on the map.', inWorld: true }),
  ),
  /** Routing bucket the zone exists in; `null` = every bucket. */
  bucket: z.nullable(
    z.number().check(
      z.int(),
      z.minimum(0),
      fieldInfo({
        title: 'World instance',
        description: 'Instance 0 is the normal world. Other instances are private copies, like apartments.',
        empty: 'Every instance',
      }),
    ),
  ),
  enabled: z.boolean().check(fieldInfo({ title: 'Switched on' })),
});
export type ZoneDefinition = z.infer<typeof zoneDefinitionSchema>;

export const SPATIAL_DEFAULTS = {
  /** Grid cell edge in metres for the zone index. */
  cellSize: 128,
  /** Zones sent per page when a client loads the set. */
  pageSize: 100,
} as const;

const zoneIdSchema = z.string().check(z.maxLength(64));

export const SPATIAL_RPCS = {
  /** Client → server: one page of the published zone set (enabled zones only). */
  zones: defineRpc('spatial:zones', {
    input: z.object({ page: z.number().check(z.int(), z.minimum(0), z.maximum(10_000)) }),
    output: z.object({
      zones: z.array(z.object({ id: zoneIdSchema, zone: zoneDefinitionSchema })),
      more: z.boolean(),
    }),
    rateLimit: { perSecond: 20, burst: 40 },
  }),
} as const;

export const SPATIAL_EVENTS = {
  /** Server → client: one zone was published, changed or removed (`zone: null`). Keyed delta, never the whole set. */
  zoneChanged: defineEvent('spatial:zoneChanged', {
    payload: z.object({ id: zoneIdSchema, zone: z.nullable(zoneDefinitionSchema) }),
  }),
} as const;
