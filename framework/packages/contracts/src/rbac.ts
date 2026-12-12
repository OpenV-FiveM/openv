import { z } from 'zod/mini';

/**
 * `domain.category.module.action`, lowercase, camelCase segments allowed. Grants and role entries may end in a
 * trailing `.*` wildcard; a bare `*` matches everything and is reserved for the console and the owner role.
 */
export type PermissionNode = string;

export const PERMISSION_NODE_PATTERN = /^[a-z][a-zA-Z0-9]*(\.[a-z][a-zA-Z0-9]*){3}$/;
/** What may appear in a role or override: an exact node, a `prefix.*` wildcard, or `*`. */
export const PERMISSION_GRANT_PATTERN =
  /^(\*|[a-z][a-zA-Z0-9]*(\.[a-z][a-zA-Z0-9]*){0,2}\.\*|[a-z][a-zA-Z0-9]*(\.[a-z][a-zA-Z0-9]*){3})$/;

export const permissionNodeSchema = z.string().check(z.regex(PERMISSION_NODE_PATTERN));
export const permissionGrantSchema = z.string().check(z.regex(PERMISSION_GRANT_PATTERN));

/** docs/02-core-kernel-spec.md §4.1. `critical` actions require a reason and are always recorded. */
export const RISK_TIERS = ['low', 'elevated', 'critical'] as const;
export type RiskTier = (typeof RISK_TIERS)[number];

export interface PermissionDefinition {
  node: PermissionNode;
  /** A short plain-English name staff see instead of the node, e.g. "Edit roles". */
  label: string;
  /** One or two plain sentences: what holding it lets someone do. */
  description: string;
  riskTier: RiskTier;
}

/** How staff screens name each risk tier. */
export const RISK_TIER_LABELS: Record<RiskTier, string> = {
  low: 'Low risk',
  elevated: 'Affects other players',
  critical: 'High risk',
};

/**
 * Plain names for the first two parts of a node (`domain.category`), used to group permissions on staff screens.
 * A module adds its areas here in the same change that declares its permissions.
 */
export const PERMISSION_AREAS: Record<string, string> = {
  'system.rbac': 'Staff permissions',
  'system.diagnostics': 'Server health',
  'system.players': 'Players online',
  'system.telemetry': 'Server logs',
  'system.kernel': 'Developer tools',
  'players.access': 'Joining the server',
  'players.characters': 'Characters',
  'economy.ledger': 'Money and taxes',
  'world.spatial': 'Map zones',
  'world.example': 'Example module',
  'world.player': 'Player',
};

export type GrantEffect = 'allow' | 'deny';

export interface RoleGrant {
  pattern: string;
  effect: GrantEffect;
}

export interface PersonalOverride {
  pattern: string;
  effect: GrantEffect;
  /** Epoch ms (UTC). `null` = never expires. */
  expiresAt: number | null;
}

/** Why a check resolved the way it did; recorded with denials and shown in diagnostics. */
export type PermissionDecisionSource =
  | 'console'
  | 'personal_deny'
  | 'personal_allow'
  | 'role_deny'
  | 'role_allow'
  | 'default_deny';

export interface PermissionDecision {
  allowed: boolean;
  source: PermissionDecisionSource;
  /** The grant pattern that decided it, if any. */
  matched: string | null;
}

export const RBAC_CONVARS = {
  /** Longest personal override of a critical node, unless the granter holds `system.rbac.grants.critical`. */
  maxCriticalOverrideHours: { name: 'openv_rbac_max_critical_override_hours', default: 24 },
} as const;

export const RBAC_FAILURES = [
  'unknown_account',
  'unknown_role',
  'unknown_node',
  'reserved_pattern',
  'not_found',
  'invalid_pattern',
  'forbidden',
  'escalation',
  'reason_required',
  'duration_exceeded',
  'already_expired',
  'db_unavailable',
  'db_timeout_unknown',
  'db_error',
] as const;
export type RbacFailure = (typeof RBAC_FAILURES)[number];

/** Role names: the key of an `rbac.roles` record and what `role add` takes. */
export const ROLE_NAME_PATTERN = /^[a-z][a-z0-9_]{0,31}$/;

/** An `rbac.roles` record; the key is the role name. */
export const roleRecordSchema = z.object({
  label: z.string().check(z.minLength(1), z.maxLength(64)),
  /** The role whose patterns this one inherits. */
  parent: z.nullable(z.string().check(z.regex(ROLE_NAME_PATTERN))),
  /** A disabled role gives nothing and can't be assigned; its members keep the membership. */
  enabled: z.boolean(),
  grants: z
    .array(z.object({ pattern: permissionGrantSchema, effect: z.enum(['allow', 'deny']) }))
    .check(z.maxLength(200)),
});
export type RoleRecord = z.output<typeof roleRecordSchema>;

/** Seed roles; operators publish their own. `owner` must keep `*`. */
export const ROLE_DEFAULTS: Readonly<Record<string, RoleRecord>> = {
  moderator: { label: 'Moderator', parent: null, enabled: true, grants: [] },
  admin: {
    label: 'Admin',
    parent: 'moderator',
    enabled: true,
    grants: [{ pattern: 'system.rbac.grants.manage', effect: 'allow' }],
  },
  owner: { label: 'Owner', parent: 'admin', enabled: true, grants: [{ pattern: '*', effect: 'allow' }] },
};

/** A role as the Control Plane shows it. */
export interface RoleView {
  name: string;
  label: string;
  parent: string | null;
  grants: RoleGrant[];
}

/** One account's roles and personal overrides (`perm list`). */
export interface AccountAccess {
  accountId: number;
  /** The player's name while they are online; null otherwise. */
  name: string | null;
  roles: string[];
  overrides: (PersonalOverride & { grantedBy: string; reason: string })[];
}

/** A personal override to grant from the Control Plane; the server checks it against the granter. */
export interface GrantRequest {
  accountId: number;
  pattern: string;
  effect: GrantEffect;
  /** ms from now, or null for never. */
  durationMs: number | null;
  reason: string;
}
