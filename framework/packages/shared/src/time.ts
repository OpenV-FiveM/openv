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

const UNITS = { s: 1_000, m: 60_000, h: 3_600_000, d: 86_400_000, w: 604_800_000 } as const;

/** `45s`, `30m`, `12h`, `7d`, `2w` as ms; `never` is null; `undefined` when it doesn't parse. */
export function parseDuration(text: string): number | null | undefined {
  if (text === 'never') return null;
  const match = /^(\d{1,4})([smhdw])$/.exec(text.trim());
  if (!match) return undefined;
  return Number(match[1]) * UNITS[match[2] as keyof typeof UNITS];
}

/** The largest whole unit that fits, e.g. 5_400_000 → `90m`, 172_800_000 → `2d`. */
export function formatDuration(ms: number): string {
  for (const unit of ['w', 'd', 'h', 'm', 's'] as const) {
    if (ms >= UNITS[unit] && ms % UNITS[unit] === 0) return `${ms / UNITS[unit]}${unit}`;
  }
  return `${ms}ms`;
}
