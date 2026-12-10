import { z } from 'zod/mini';
import type { Result } from './result.ts';
import type { RequestContext } from './session.ts';

/**
 * The only three net events in OpenV, owned by openv-core's RPC module (docs/02-core-kernel-spec.md §7). Every
 * other message travels inside them by name. Pattern: Framework-V `packages/shared/src/protocol.ts`.
 */
export const NET_EVENTS = {
  rpc: 'openv:rpc',
  rpcReply: 'openv:rpc:reply',
  event: 'openv:evt',
} as const;

/** `<module>:<action>` in camelCase, e.g. `ledger:transfer`, `devtest:ping`. */
export const MESSAGE_NAME_PATTERN = /^[a-z][a-zA-Z0-9]*:[a-z][a-zA-Z0-9]*$/;

/** Why a call failed at the transport level. Domain failures travel inside a successful reply as a `Result`. */
export const RPC_FAILURES = [
  'invalid_request',
  'no_session',
  'payload_too_large',
  'rate_limited',
  'forbidden',
  'no_handler',
  'invalid_input',
  'handler_error',
  'invalid_output',
  'timeout',
  'dropped',
] as const;
export type RpcFailure = (typeof RPC_FAILURES)[number];

export type CallResult<T = unknown> = { ok: true; data: T } | { ok: false; error: RpcFailure };

// ---------------------------------------------------------------- envelopes (validated on arrival)

const messageName = z.string().check(z.regex(MESSAGE_NAME_PATTERN));
const callId = z.number().check(z.int(), z.positive());

export const rpcRequestSchema = z.object({
  id: callId,
  name: messageName,
  payload: z.optional(z.unknown()),
  /** A client's own reference, kept for debugging only. Never used as a correlation id. */
  clientRef: z.optional(z.string().check(z.maxLength(64))),
});
export type RpcRequest = z.infer<typeof rpcRequestSchema>;

export const rpcReplySchema = z.union([
  z.object({ id: callId, ok: z.literal(true), data: z.optional(z.unknown()) }),
  z.object({ id: callId, ok: z.literal(false), error: z.enum(RPC_FAILURES) }),
]);
export type RpcReply = z.infer<typeof rpcReplySchema>;

export const eventMessageSchema = z.object({ name: messageName, payload: z.optional(z.unknown()) });
export type EventMessage = z.infer<typeof eventMessageSchema>;

// ---------------------------------------------------------------- limits

/** Token bucket: refills `perSecond` tokens a second, holds at most `burst`. */
export interface RateLimit {
  perSecond: number;
  burst: number;
}

export const RPC_DEFAULTS = {
  rpcLimit: { perSecond: 10, burst: 10 },
  eventLimit: { perSecond: 20, burst: 20 },
  /** Across every RPC and event from one session. */
  sessionLimit: { perSecond: 100, burst: 100 },
  /** JSON size of one payload from a client. */
  maxPayloadBytes: 32_768,
  /** Server → client calls. */
  callTimeoutMs: 10_000,
  /** Messages bigger than this are sent as latent events (Framework-V `events/services/transport.ts`). */
  latentThresholdBytes: 16_000,
} as const satisfies Record<string, RateLimit | number>;

// ---------------------------------------------------------------- definitions

/**
 * One definition shared by caller and handler (docs/02-core-kernel-spec.md §7). `input` is parsed by whoever
 * receives the call; `output` is parsed by the server whenever a client answers, and checked before the server
 * replies.
 */
export interface RpcDefinition<
  I extends z.ZodMiniType = z.ZodMiniType,
  O extends z.ZodMiniType = z.ZodMiniType,
> {
  kind: 'rpc';
  name: string;
  input: I;
  output: O;
  /** Per session; defaults to `RPC_DEFAULTS.rpcLimit`. */
  rateLimit?: RateLimit;
  /** For server → client calls; defaults to `RPC_DEFAULTS.callTimeoutMs`. */
  timeoutMs?: number;
  /** Node the caller must hold; checked after rate limits, before the input is parsed (`forbidden`). */
  permission?: string;
}

export interface EventDefinition<P extends z.ZodMiniType = z.ZodMiniType> {
  kind: 'event';
  name: string;
  payload: P;
  /** Per session; defaults to `RPC_DEFAULTS.eventLimit`. */
  rateLimit?: RateLimit;
  permission?: string;
}

export const defineRpc = <I extends z.ZodMiniType, O extends z.ZodMiniType>(
  name: string,
  options: Omit<RpcDefinition<I, O>, 'kind' | 'name'>,
): RpcDefinition<I, O> => ({ kind: 'rpc', name, ...options });

export const defineEvent = <P extends z.ZodMiniType>(
  name: string,
  options: Omit<EventDefinition<P>, 'kind' | 'name'>,
): EventDefinition<P> => ({ kind: 'event', name, ...options });

// ---------------------------------------------------------------- handler context

/** What every server RPC and event handler receives (docs/02 §1.1, §7). */
export interface RpcContext extends RequestContext {
  /** The RPC or event name. */
  name: string;
  /** Starts a server-timed action for this session (restarts it if already running). */
  startTimedAction(key: string, durationMs: number): void;
  /** `too_early` until the server-side duration has passed; `not_started` without a matching start. */
  completeTimedAction(key: string): Result<true, TimedActionFailure>;
}

export type TimedActionFailure = 'not_started' | 'too_early';

// ---------------------------------------------------------------- kernel calls

/** Kernel diagnostics calls used by `ping` (docs/reference/rpc.md). */
export const KERNEL_RPCS = {
  /** Client → server: proves the round trip and that the caller resolves to a live session. */
  ping: defineRpc('kernel:ping', {
    input: z.optional(z.null()),
    output: z.object({ sessionId: z.string(), accountId: z.number(), serverTime: z.number() }),
  }),
  /** Server → client: proves the server can call a player and get an answer. */
  probe: defineRpc('kernel:probe', { input: z.null(), output: z.null() }),
  /** Client → server: `bug <text>` in F8 stores a snapshot in `ov_bug_reports` and answers its number. */
  reportBug: defineRpc('kernel:reportBug', {
    input: z.object({ description: z.string().check(z.minLength(3), z.maxLength(1_000)) }),
    output: z.object({ id: z.number() }),
    rateLimit: { perSecond: 1 / 60, burst: 3 },
  }),
  /** Client → server: answers only callers holding `system.kernel.diagnostics.probe`, otherwise `forbidden`. */
  permissionProbe: defineRpc('kernel:permissionProbe', {
    input: z.optional(z.null()),
    output: z.object({ allowed: z.literal(true) }),
    permission: 'system.kernel.diagnostics.probe',
  }),
} as const;
