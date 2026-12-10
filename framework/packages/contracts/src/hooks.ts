import type { Character, LogoutReason, SpawnPoint } from './characters.ts';

/**
 * Named hooks (docs/reference/sdk.md#hooks). A hook belongs to one resource, the only one that may run it; any
 * resource may join it. Pattern: Framework-V `packages/shared/src/hooks.ts`, `fv-core/src/server/hooks/`.
 *
 * `run` calls every handler in priority order and ignores results. `collect` gathers every non-null result.
 */
export interface HookMap {
  /** A player changed routing bucket through the kernel. */
  'routing:playerMoved': { args: [source: number, from: number, to: number]; result: void };
  /** A character was created. */
  'characters:created': { args: [source: number, character: Character]; result: void };
  /**
   * Restrict where a selected character may spawn (jail, hospital). The first handler by priority that returns a
   * non-empty list wins, and only those points are offered.
   */
  'characters:spawnOverride': { args: [source: number, character: Character]; result: SpawnPoint[] };
  /** Extra spawn points for a selected character (their apartment, say). */
  'characters:spawnPoints': { args: [source: number, character: Character]; result: SpawnPoint[] };
  /** The player model to spawn as; the first valid name wins, otherwise the freemode model for the gender. */
  'characters:spawnModel': { args: [source: number, character: Character]; result: string };
  /** The character is in play. Load per-character data here. */
  'characters:loaded': { args: [source: number, character: Character]; result: void };
  /** Periodic, logout and drop save. Persist per-character data here. */
  'characters:saving': { args: [source: number, character: Character]; result: void };
  /** The character left play, after `characters:saving`. Clean up per-character state here. */
  'characters:loggedOut': {
    args: [source: number, character: Character, reason: LogoutReason];
    result: void;
  };
}

export type HookName = keyof HookMap & string;
export type HookArgs<K extends HookName> = HookMap[K]['args'];
export type HookResult<K extends HookName> = HookMap[K]['result'];

/** Hook name → the resource that runs it. */
export const HOOKS = {
  'routing:playerMoved': 'openv-core',
  'characters:created': 'openv-core',
  'characters:spawnOverride': 'openv-core',
  'characters:spawnPoints': 'openv-core',
  'characters:spawnModel': 'openv-core',
  'characters:loaded': 'openv-core',
  'characters:saving': 'openv-core',
  'characters:loggedOut': 'openv-core',
} as const satisfies Record<HookName, string>;

export type HookFailure = 'unknown_name' | 'not_owner';

/** A handler slower than this is logged and its result left out; later handlers still run. */
export const HOOK_TIMEOUT_MS = 5000;
