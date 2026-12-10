import type { HandlerOutcome, HookArgs, HookFailure, HookName, HookResult, Result } from '@openv/contracts';
import { core } from './core.ts';
import { createLogger } from './logger.ts';

const log = createLogger('hooks');

type Awaitable<T> = T | Promise<T>;

/** Named hooks from @openv/contracts `HOOKS` (docs/reference/sdk.md#hooks). Handlers leave with this resource. */
export const Hooks = {
  /** Joins a hook. Lower priority runs first. Returns an id for `off`. */
  on<K extends HookName>(
    name: K,
    handler: (...args: HookArgs<K>) => Awaitable<HookResult<K> | undefined>,
    priority = 0,
  ): Result<number, 'unknown_name'> {
    const wrapped = async (...args: unknown[]): Promise<HandlerOutcome> => {
      try {
        return { ok: true, value: (await handler(...(args as HookArgs<K>))) ?? null };
      } catch (error) {
        log.error('hook handler failed', { hook: name, error });
        return { ok: false };
      }
    };
    return core().hookAdd(name, wrapped, priority);
  },

  off: (id: number): boolean => core().hookRemove(id),

  /** Runs a hook this resource owns. */
  run: <K extends HookName>(name: K, ...args: HookArgs<K>): Promise<Result<true, HookFailure>> =>
    core().hookRun(name, args),

  /** Runs a hook this resource owns and returns every non-null result. */
  collect: <K extends HookName>(
    name: K,
    ...args: HookArgs<K>
  ): Promise<Result<NonNullable<HookResult<K>>[], HookFailure>> =>
    core().hookCollect(name, args) as Promise<Result<NonNullable<HookResult<K>>[], HookFailure>>,
};
