import type { ConfigNamespaceDefinition } from './config.ts';
import { CONTROL_PLANE_PERMISSIONS } from './controlPlane.ts';
import { EXAMPLE_CONFIG, EXAMPLE_PERMISSIONS } from './example.ts';
import { KERNEL_PERMISSIONS } from './permissions.ts';
import { PLAYER_CONFIG, PLAYER_PERMISSIONS } from './player.ts';
import type { PermissionDefinition } from './rbac.ts';

/**
 * Every declared permission node: the kernel's and each module's (docs/reference/permissions.md). Exact nodes outside
 * this list can't be granted. A module adds its group here in the same change that declares it.
 */
export const ALL_PERMISSIONS: readonly PermissionDefinition[] = [
  ...Object.values(KERNEL_PERMISSIONS),
  ...Object.values(EXAMPLE_PERMISSIONS),
  ...Object.values(CONTROL_PLANE_PERMISSIONS),
  ...Object.values(PLAYER_PERMISSIONS),
];

/** Every config namespace modules own, by name. */
export const MODULE_CONFIG_NAMESPACES: readonly ConfigNamespaceDefinition[] = [
  ...Object.values(EXAMPLE_CONFIG),
  ...Object.values(PLAYER_CONFIG),
] as readonly ConfigNamespaceDefinition[];
