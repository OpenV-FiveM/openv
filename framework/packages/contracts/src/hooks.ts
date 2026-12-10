/**
 * Named hooks (docs/reference/sdk.md#hooks). A hook belongs to one resource, the only one that may run it; any
 * resource may join it. Pattern: Framework-V `packages/shared/src/hooks.ts`, `fv-core/src/server/hooks/`.
 *
 * `run` calls every handler in priority order and ignores results. `collect` gathers every non-null result.
 */
export interface HookMap {
  /** A player changed routing bucket through the kernel. */
  'routing:playerMoved': { args: [source: number, from: number, to: number]; result: void };
}

export type HookName = keyof HookMap & string;
export type HookArgs<K extends HookName> = HookMap[K]['args'];
export type HookResult<K extends HookName> = HookMap[K]['result'];

/** Hook name → the resource that runs it. */
export const HOOKS = {
  'routing:playerMoved': 'openv-core',
} as const satisfies Record<HookName, string>;

export type HookFailure = 'unknown_name' | 'not_owner';

/** A handler slower than this is logged and its result left out; later handlers still run. */
export const HOOK_TIMEOUT_MS = 5000;
