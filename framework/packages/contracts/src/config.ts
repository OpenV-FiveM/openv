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

export const CONFIG_FAILURES = [
  'unknown_namespace',
  'invalid_key',
  'invalid_payload',
  'too_large',
  'rejected',
  'no_draft',
  'not_found',
  'unchanged',
  'reason_required',
  'forbidden',
  'conflict',
  'db_unavailable',
  'db_timeout_unknown',
  'db_error',
] as const;
export type ConfigFailure = (typeof CONFIG_FAILURES)[number];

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
  /** One record per role; the key is the role name (docs/reference/permissions.md#roles). */
  roles: 'rbac.roles',
} as const;

/** How the Control Plane names a namespace for staff: a menu group, a plain name and one line on what it holds. */
export interface ConfigNamespaceInfo {
  group: string;
  label: string;
  description: string;
}

export const KERNEL_CONFIG_INFO: Record<string, ConfigNamespaceInfo> = {
  [KERNEL_CONFIG_NAMESPACES.roles]: {
    group: 'Permissions',
    label: 'Roles',
    description: 'What each staff role may do, and which role it builds on.',
  },
  [KERNEL_CONFIG_NAMESPACES.taxRules]: {
    group: 'Economy',
    label: 'Tax rules',
    description: 'Taxes the ledger takes from payments, one rule per tax.',
  },
  [KERNEL_CONFIG_NAMESPACES.zones]: {
    group: 'World',
    label: 'Zones',
    description: 'Named areas of the map that other systems check players against.',
  },
  [KERNEL_CONFIG_NAMESPACES.characterRules]: {
    group: 'Characters',
    label: 'Character rules',
    description: 'How many characters a player may have and the rules for making them.',
  },
  [KERNEL_CONFIG_NAMESPACES.spawnPoints]: {
    group: 'Characters',
    label: 'Spawn points',
    description: 'Where characters can choose to spawn.',
  },
  [KERNEL_CONFIG_NAMESPACES.access]: {
    group: 'Server access',
    label: 'Whitelist',
    description: 'Whether only whitelisted players may join.',
  },
  [KERNEL_CONFIG_NAMESPACES.queue]: {
    group: 'Server access',
    label: 'Join queue',
    description: 'Queue priority and timings while the server is full.',
  },
};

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
  /** How the Control Plane names it; without it, the namespace id is shown. */
  info?: ConfigNamespaceInfo;
}

export const defineConfigNamespace = <T>(
  namespace: string,
  options: Omit<ConfigNamespaceDefinition<T>, 'kind' | 'namespace'>,
): ConfigNamespaceDefinition<T> => ({ kind: 'config', namespace, ...options });

/** A namespace as the Control Plane edits it: its JSON Schema (for forms) and every key it knows. */
export interface EditableNamespace {
  namespace: string;
  /** Plain names for the Control Plane's menus. */
  info: ConfigNamespaceInfo | null;
  /** The schema as JSON Schema; null when it can't be expressed (the editor falls back to JSON). */
  jsonSchema: unknown;
  keys: { key: string; publishedVersion: number | null; hasDefault: boolean; draftVersion: number | null }[];
}

/** One key: what is live (published, else the default) and the open draft, both with defaults merged in. */
export interface ConfigRecordState {
  live: unknown;
  publishedVersion: number | null;
  draft: unknown;
  draftVersion: number | null;
}
