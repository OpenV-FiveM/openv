import type { PermissionDefinition } from './rbac.ts';

/**
 * Permission nodes owned by openv-core. Every node is declared here with its risk tier and documented in
 * docs/reference/permissions.md in the same change.
 */
export const KERNEL_PERMISSIONS = {
  rbacGrantsManage: {
    node: 'system.rbac.grants.manage',
    label: 'Give people personal permissions',
    description:
      'Give one person an extra permission, or block one, on top of their roles. You can only give what you have yourself.',
    riskTier: 'critical',
  },
  rbacRolesAssign: {
    node: 'system.rbac.roles.assign',
    label: 'Add people to roles',
    description:
      'Put people in a staff role or take them out. Only roles whose permissions you have yourself.',
    riskTier: 'critical',
  },
  rbacRolesPublish: {
    node: 'system.rbac.roles.publish',
    label: 'Edit roles',
    description:
      'Create roles and change what each one can do. You can only add permissions you have yourself.',
    riskTier: 'critical',
  },
  ledgerTaxesPublish: {
    node: 'economy.ledger.taxes.publish',
    label: 'Edit tax rules',
    description: 'Change the taxes taken from payments.',
    riskTier: 'critical',
  },
  spatialZonesPublish: {
    node: 'world.spatial.zones.publish',
    label: 'Edit zones',
    description: 'Create and change areas of the map that other systems react to.',
    riskTier: 'critical',
  },
  accessJoin: {
    node: 'players.access.server.join',
    label: 'Join while the whitelist is on',
    description: 'Join the server while only whitelisted players may.',
    riskTier: 'low',
  },
  accessRulesPublish: {
    node: 'players.access.rules.publish',
    label: 'Edit whitelist and join queue',
    description: 'Turn the whitelist on or off and change the join queue.',
    riskTier: 'critical',
  },
  characterRulesPublish: {
    node: 'players.characters.rules.publish',
    label: 'Edit character rules',
    description: 'Change how many characters players may have and the rules for making them.',
    riskTier: 'critical',
  },
  characterSpawnsPublish: {
    node: 'players.characters.spawns.publish',
    label: 'Edit spawn points',
    description: 'Change where characters can choose to spawn.',
    riskTier: 'critical',
  },
  characterAfkExempt: {
    node: 'players.characters.afk.exempt',
    label: 'Never kicked for idling',
    description: 'Never kicked for staying too long on the character screen.',
    riskTier: 'low',
  },
  characterLimitBypass: {
    node: 'players.characters.limit.bypass',
    label: 'Extra character slots',
    description: 'Have up to 100 characters instead of the normal limit.',
    riskTier: 'low',
  },
  kernelProbe: {
    node: 'system.kernel.diagnostics.probe',
    label: 'Developer permission test',
    description: 'Used by the developer test tools to prove permission checks work. Staff never need it.',
    riskTier: 'low',
  },
  rbacGrantsCritical: {
    node: 'system.rbac.grants.critical',
    label: 'Give high-risk permissions for longer',
    description: 'Give someone a high-risk permission for longer than the usual limit, or forever.',
    riskTier: 'critical',
  },
} as const satisfies Record<string, PermissionDefinition>;
