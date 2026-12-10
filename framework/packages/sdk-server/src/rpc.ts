import type {
  CallResult,
  EventDefinition,
  HandlerContext,
  HandlerOutcome,
  RegisterFailure,
  Result,
  RpcDefinition,
} from '@openv/contracts';
import type { z } from 'zod/mini';
import { core } from './core.ts';
import { createLogger } from './logger.ts';

const log = createLogger('rpc');

/** What a handler receives: who is calling (resolved by the server) and server-clocked timed actions. */
export interface Context extends HandlerContext {
  startTimedAction(key: string, durationMs: number): void;
  completeTimedAction(key: string): Result<true, 'not_started' | 'too_early'>;
}

const withActions = (ctx: HandlerContext): Context => ({
  ...ctx,
  startTimedAction: (key, ms) => core().rpcStartTimedAction(ctx.sessionId, key, ms),
  completeTimedAction: (key) => core().rpcCompleteTimedAction(ctx.sessionId, key),
});

/** Errors lose their message across resources, so they are logged here and sent back as a failure. */
const guard =
  <T>(name: string, run: (input: never, ctx: Context) => T | Promise<T>) =>
  async (input: unknown, ctx: HandlerContext): Promise<HandlerOutcome> => {
    try {
      return { ok: true, value: await run(input as never, withActions(ctx)) };
    } catch (error) {
      log.error('handler failed', { name, correlationId: ctx.correlationId, error });
      return { ok: false };
    }
  };

export const Rpc = {
  /** Answers a client → server RPC. The kernel checks the session, rate limit, permission and input first. */
  register<D extends RpcDefinition>(
    def: D,
    handler: (
      input: z.output<D['input']>,
      ctx: Context,
    ) => z.input<D['output']> | Promise<z.input<D['output']>>,
  ): Result<true, RegisterFailure> {
    return core().rpcRegister(def.name, guard(def.name, handler));
  },

  /** Listens to a client → server event. */
  on<D extends EventDefinition>(
    def: D,
    handler: (payload: z.output<D['payload']>, ctx: Context) => void | Promise<void>,
  ): Result<true, RegisterFailure> {
    return core().rpcOn(def.name, guard(def.name, handler));
  },

  /** Calls a server → client RPC on one player. */
  call<D extends RpcDefinition>(
    def: D,
    source: number,
    input: z.input<D['input']>,
  ): Promise<CallResult<z.output<D['output']>>> {
    return core().rpcCall(def.name, source, input) as Promise<CallResult<z.output<D['output']>>>;
  },

  /** Sends a server → client event to one player. */
  emit<D extends EventDefinition>(def: D, source: number, payload: z.input<D['payload']>) {
    return core().rpcEmit(def.name, source, payload);
  },
};
