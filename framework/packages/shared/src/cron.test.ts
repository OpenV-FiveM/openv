import { describe, expect, it } from 'vitest';
import { nextCronTime, parseCron } from './cron.ts';
import { formatDuration, parseDuration } from './time.ts';

const at = (iso: string) => Date.parse(iso);
const next = (expr: string, after: string) => {
  const s = parseCron(expr);
  if (!s.ok) throw new Error(s.message);
  const t = nextCronTime(s.value, at(after));
  return t === null ? null : new Date(t).toISOString();
};

describe('cron', () => {
  it('finds the next minute strictly after the given time, in UTC', () => {
    expect(next('*/15 * * * *', '2026-12-10T10:00:00Z')).toBe('2026-12-10T10:15:00.000Z');
    expect(next('0 3 * * *', '2026-12-10T03:00:00Z')).toBe('2026-12-11T03:00:00.000Z');
    expect(next('@monthly', '2026-12-10T00:00:00Z')).toBe('2027-01-01T00:00:00.000Z');
    expect(next('0 12 * * 1-5', '2026-12-12T00:00:00Z')).toBe('2026-12-14T12:00:00.000Z');
  });

  it('treats 7 as Sunday and ORs both restricted day fields', () => {
    expect(next('0 0 * * 7', '2026-12-10T00:00:00Z')).toBe('2026-12-13T00:00:00.000Z');
    expect(next('0 0 1 * 0', '2026-12-10T00:00:00Z')).toBe('2026-12-13T00:00:00.000Z');
  });

  it('refuses bad expressions with a reason instead of throwing', () => {
    for (const bad of ['* * * *', '60 * * * *', '*/0 * * * *', '5-1 * * * *', 'a * * * *', '0 0 30 2 *']) {
      const parsed = parseCron(bad);
      expect(parsed.ok).toBe(false);
    }
    const parsed = parseCron('0 0 30 2 *');
    expect(!parsed.ok && parsed.message).toBe('never fires');
  });
});

describe('durations', () => {
  it('parses and formats', () => {
    expect(parseDuration('30m')).toBe(1_800_000);
    expect(parseDuration('2w')).toBe(1_209_600_000);
    expect(parseDuration('never')).toBeNull();
    expect(parseDuration('soon')).toBeUndefined();
    expect(formatDuration(5_400_000)).toBe('90m');
    expect(formatDuration(172_800_000)).toBe('2d');
    expect(formatDuration(1_500)).toBe('1500ms');
  });
});
