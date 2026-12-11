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
  rbacRolesAssign: {
    node: 'system.rbac.roles.assign',
    description: 'Add people to roles and remove them (only roles whose nodes you hold yourself).',
    riskTier: 'critical',
  },
  ledgerTaxesPublish: {
    node: 'economy.ledger.taxes.publish',
    description:
      'Draft, publish, discard and roll back boundary tax rules (economy.taxRules config records).',
    riskTier: 'critical',
  },
  spatialZonesPublish: {
    node: 'world.spatial.zones.publish',
    description: 'Draft, publish, discard and roll back zones (spatial.zones config records).',
    riskTier: 'critical',
  },
  accessJoin: {
    node: 'players.access.server.join',
    description: 'Join the server while the whitelist (access.rules) is on.',
    riskTier: 'low',
  },
  accessRulesPublish: {
    node: 'players.access.rules.publish',
    description: 'Draft, publish, discard and roll back access rules (access.rules: the whitelist switch).',
    riskTier: 'critical',
  },
  characterRulesPublish: {
    node: 'players.characters.rules.publish',
    description: 'Draft, publish, discard and roll back character rules (characters.rules config records).',
    riskTier: 'critical',
  },
  characterSpawnsPublish: {
    node: 'players.characters.spawns.publish',
    description:
      'Draft, publish, discard and roll back default spawn points (characters.spawnPoints config records).',
    riskTier: 'critical',
  },
  characterAfkExempt: {
    node: 'players.characters.afk.exempt',
    description: 'Never be kicked for idling on character selection.',
    riskTier: 'low',
  },
  characterLimitBypass: {
    node: 'players.characters.limit.bypass',
    description: 'Have up to 100 characters instead of the characters.rules limit.',
    riskTier: 'low',
  },
  kernelProbe: {
    node: 'system.kernel.diagnostics.probe',
    description: 'Call kernel:permissionProbe (used by openv-devtest to prove permission checks on RPCs).',
    riskTier: 'low',
  },
  rbacGrantsCritical: {
    node: 'system.rbac.grants.critical',
    description: 'Grant critical-tier overrides longer than the configured maximum duration, or permanently.',
    riskTier: 'critical',
  },
} as const satisfies Record<string, PermissionDefinition>;

/** Every declared node. Exact nodes outside this list can't be granted. */
export const ALL_PERMISSIONS: readonly PermissionDefinition[] = Object.values(KERNEL_PERMISSIONS);
