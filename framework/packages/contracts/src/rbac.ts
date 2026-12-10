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
  description: string;
  riskTier: RiskTier;
}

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
