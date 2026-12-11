import type { ModuleDbFailure, Result, SqlParam, SqlStatement, SqlStatementResult } from '@openv/contracts';
import { core } from './core.ts';

type Row = Record<string, unknown>;
type Outcome<T> = Promise<Result<T, ModuleDbFailure>>;

/**
 * SQL on this module's own `ov_*` tables, through openv-core's timed adapter. `?` parameters only; SQL strings live
 * in `src/server/<module>/services/`. Every call returns a `Result`; nothing throws for a database failure.
 */
export const Db = {
  /** Applies `migrations/*.sql`. Await it once at startup, before any other call. */
  migrate: (): Outcome<string[]> => core().dbMigrate(),
  query: <T = Row>(sql: string, params: SqlParam[] = [], correlationId?: string): Outcome<T[]> =>
    core().dbQuery(sql, params, correlationId ?? null) as Outcome<T[]>,
  single: <T = Row>(sql: string, params: SqlParam[] = [], correlationId?: string): Outcome<T | null> =>
    core().dbSingle(sql, params, correlationId ?? null) as Outcome<T | null>,
  scalar: <T = unknown>(sql: string, params: SqlParam[] = [], correlationId?: string): Outcome<T | null> =>
    core().dbScalar(sql, params, correlationId ?? null) as Outcome<T | null>,
  /** Resolves to the new row's auto-increment id. */
  insert: (sql: string, params: SqlParam[] = [], correlationId?: string): Outcome<number> =>
    core().dbInsert(sql, params, correlationId ?? null),
  /** Resolves to the number of affected rows. */
  update: (sql: string, params: SqlParam[] = [], correlationId?: string): Outcome<number> =>
    core().dbUpdate(sql, params, correlationId ?? null),
  /** Runs every statement in one transaction; `requireRow` rolls everything back when that statement changes nothing. */
  transaction: (statements: SqlStatement[], correlationId?: string): Outcome<SqlStatementResult[]> =>
    core().dbTransaction(statements, correlationId ?? null),
};
