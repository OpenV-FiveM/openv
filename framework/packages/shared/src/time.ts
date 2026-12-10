/** A `DATETIME(3)` value in UTC (`YYYY-MM-DD HH:MM:SS.mmm`): how every OpenV timestamp is stored. */
export function sqlTime(epochMs: number): string {
  return new Date(epochMs).toISOString().slice(0, 23).replace('T', ' ');
}

/**
 * Reads a stored UTC `DATETIME` back as epoch ms. oxmysql may return a number, a `Date` or a zone-less string
 * (pattern: Framework-V `packages/core-server/src/db.ts`); strings are read as UTC. `null` for SQL `NULL` or junk.
 */
export function parseSqlTime(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.getTime();
  const time = Date.parse(`${String(value).trim().replace(' ', 'T')}Z`);
  return Number.isNaN(time) ? null : time;
}
