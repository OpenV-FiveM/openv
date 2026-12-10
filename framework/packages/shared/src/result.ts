import type { Result } from '@openv/contracts';

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });

export const err = <R extends string>(reason: R, message?: string): Result<never, R> =>
  message === undefined ? { ok: false, reason } : { ok: false, reason, message };
