/**
 * Expected failures are values, not exceptions (AGENTS.md §7). `reason` is a stable machine-readable code;
 * `message` is optional human-readable detail and is never parsed.
 */
export type Result<T, R extends string = string> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly reason: R; readonly message?: string };
