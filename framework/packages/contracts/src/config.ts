import { z } from 'zod/mini';
import type { CorrelationId, PrincipalId } from './ids.ts';
import type { PermissionDefinition } from './rbac.ts';

/** `<domain>.<name>`, e.g. `economy.taxRules`, `spatial.zones` (docs/03-control-plane-and-ui.md §B.2). */
export const CONFIG_NAMESPACE_PATTERN = /^[a-z][a-zA-Z0-9]*\.[a-z][a-zA-Z0-9]*$/;
/** Record id within a namespace. */
export const CONFIG_KEY_PATTERN = /^[a-z0-9][a-z0-9_-]{0,63}$/;
export const CONFIG_MAX_PAYLOAD_CHARS = 65_536;

export const CONFIG_STATUSES = ['draft', 'published', 'superseded', 'discarded'] as const;
export type ConfigStatus = (typeof CONFIG_STATUSES)[number];

export interface ConfigRecord {
  namespace: string;
  key: string;
  version: number;
  status: ConfigStatus;
  /** What differs from the namespace's seed default for this key (the whole value when there is no default). */
  payload: unknown;
  schemaVersion: number;
  author: PrincipalId;
  correlationId: CorrelationId;
  reason: string | null;
  createdAt: number;
  publishedAt: number | null;
}

/** One changed field between two versions; `path` is dotted (`a.b.0`). */
export interface ConfigChange {
  path: string;
  before: unknown;
  after: unknown;
}

export type ConfigFailure =
  | 'unknown_namespace'
  | 'invalid_key'
  | 'invalid_payload'
  | 'too_large'
  | 'rejected'
  | 'no_draft'
  | 'not_found'
  | 'unchanged'
  | 'reason_required'
  | 'forbidden'
  | 'conflict'
  | 'db_unavailable'
  | 'db_timeout_unknown'
  | 'db_error';

export const configNamespaceSchema = z.string().check(z.regex(CONFIG_NAMESPACE_PATTERN));
export const configKeySchema = z.string().check(z.regex(CONFIG_KEY_PATTERN));

/** Namespaces owned by openv-core. */
export const KERNEL_CONFIG_NAMESPACES = {
  /** One record per boundary tax rule; the key is the rule id (docs/02-core-kernel-spec.md §3.4). */
  taxRules: 'economy.taxRules',
  /** One record per zone; the key is the zone id (docs/reference/spatial.md). */
  zones: 'spatial.zones',
  /** One record, `default`: character limits and rules (docs/reference/characters.md). */
  characterRules: 'characters.rules',
  /** One record per default spawn point; the key is its id. */
  spawnPoints: 'characters.spawnPoints',
  /** One record, `default`: the whitelist switch (docs/reference/access.md). */
  access: 'access.rules',
  /** One record, `default`: queue priority and timings (docs/reference/access.md#queue). */
  queue: 'access.queue',
} as const;

/**
 * A config namespace a module owns (docs/reference/config.md#module-namespaces). Declared here so the kernel holds
 * the schema; the owning resource registers it by name with SDK `Config.register`.
 */
export interface ConfigNamespaceDefinition<T = unknown> {
  kind: 'config';
  namespace: string;
  /** The only resource that may register it. */
  owner: string;
  schema: z.ZodMiniType<T>;
  schemaVersion: number;
  /** Needed to draft, publish, discard and roll back its records. */
  permission: PermissionDefinition;
  /** Seed defaults by key. */
  defaults?: Readonly<Record<string, T>>;
}

export const defineConfigNamespace = <T>(
  namespace: string,
  options: Omit<ConfigNamespaceDefinition<T>, 'kind' | 'namespace'>,
): ConfigNamespaceDefinition<T> => ({ kind: 'config', namespace, ...options });
