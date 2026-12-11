/**
 * Database adapter failures (docs/01-workspace-and-tooling.md §6.2). Every query returns a `Result` with one of
 * these reasons instead of throwing.
 */
export type DbFailure =
  /** The circuit breaker is open (or the kernel's database setup failed): the call was not attempted. */
  | 'db_unavailable'
  /** The deadline passed. The query was abandoned, not cancelled, and may still complete. */
  | 'db_timeout_unknown'
  /** The database returned an error (bad SQL, constraint violation, connection loss). */
  | 'db_error';

export type BreakerState = 'closed' | 'open' | 'half_open';

/** What `doctor` and the support bundle report about the adapter. */
export interface DbHealth {
  breaker: BreakerState;
  /** Latency percentiles over the recent window, in ms (`null` before any query). */
  p50: number | null;
  p95: number | null;
  queries: number;
  timeouts: number;
  errors: number;
  slowQueries: number;
  /** Late results of abandoned (timed-out) calls that arrived after their deadline. */
  lateResults: number;
}

/**
 * Convars read by openv-core's database adapter (`set <name> <value>` in server.cfg). All optional; values in
 * milliseconds unless noted. Documented in docs/reference/convars.md.
 */
export const DB_CONVARS = {
  readTimeoutMs: { name: 'openv_db_read_timeout_ms', default: 2_000 },
  writeTimeoutMs: { name: 'openv_db_write_timeout_ms', default: 3_000 },
  transactionTimeoutMs: { name: 'openv_db_transaction_timeout_ms', default: 5_000 },
  migrationTimeoutMs: { name: 'openv_db_migration_timeout_ms', default: 60_000 },
  connectTimeoutMs: { name: 'openv_db_connect_timeout_ms', default: 30_000 },
  slowQueryMs: { name: 'openv_db_slow_query_ms', default: 500 },
  /** Consecutive failures or timeouts that open the breaker (a count, not ms). */
  breakerThreshold: { name: 'openv_db_breaker_threshold', default: 5 },
  breakerCooldownMs: { name: 'openv_db_breaker_cooldown_ms', default: 10_000 },
} as const;

/**
 * Module SQL through the SDK (docs/reference/sdk.md#database). A module reads and writes only the `ov_*` tables its
 * own migrations create.
 */
export type ModuleDbFailure =
  | DbFailure
  /** `Db.migrate()` failed or hasn't finished, so the kernel doesn't know which tables this module owns. */
  | 'not_migrated'
  /** The SQL names an `ov_*` table another resource owns. */
  | 'foreign_table'
  /** A transaction statement marked `requireRow` changed no row; everything was rolled back. */
  | 'no_row';

export type SqlParam = string | number | boolean | null;

export interface SqlStatement {
  sql: string;
  params?: SqlParam[];
  /** Roll the whole transaction back with `no_row` if this statement changes no row. */
  requireRow?: boolean;
}

/** One statement's result inside a transaction: rows for SELECT, the insert id or affected rows otherwise. */
export type SqlStatementResult = Record<string, unknown>[] | { insertId: number; affectedRows: number };
