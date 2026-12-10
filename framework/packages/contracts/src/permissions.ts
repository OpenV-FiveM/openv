import type { PermissionDefinition } from './rbac.ts';

/**
 * Permission nodes owned by openv-core. Every node is declared here with its risk tier and documented in
 * docs/reference/permissions.md in the same change.
 */
export const KERNEL_PERMISSIONS = {
  rbacGrantsManage: {
    node: 'system.rbac.grants.manage',
    description: 'Grant and revoke personal permission overrides (only for nodes you hold yourself).',
    riskTier: 'critical',
  },
  rbacGrantsCritical: {
    node: 'system.rbac.grants.critical',
    description: 'Grant critical-tier overrides longer than the configured maximum duration, or permanently.',
    riskTier: 'critical',
  },
} as const satisfies Record<string, PermissionDefinition>;
