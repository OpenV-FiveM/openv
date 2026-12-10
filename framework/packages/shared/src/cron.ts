import type { Result } from '@openv/contracts';
import { err, ok } from './result.ts';

/**
 * Five-field cron (`minute hour day-of-month month day-of-week`), always UTC. Fields take `*`, numbers, ranges
 * (`1-5`), steps (`*\/15`, `0-30/10`) and lists (`1,15`); day of week 0-7 with 0 and 7 both Sunday; when both day
 * fields are restricted a day matches if either does (classic cron). Design: Framework-V
 * `packages/shared/src/cron.ts`; OpenV returns a Result instead of throwing, because expressions come from config.
 */
export interface CronSchedule {
  readonly expression: string;
  readonly minutes: ReadonlySet<number>;
  readonly hours: ReadonlySet<number>;
  readonly days: ReadonlySet<number>;
  readonly months: ReadonlySet<number>;
  readonly weekdays: ReadonlySet<number>;
  readonly daysRestricted: boolean;
  readonly weekdaysRestricted: boolean;
}

const MACROS: Record<string, string> = {
  '@hourly': '0 * * * *',
  '@daily': '0 0 * * *',
  '@weekly': '0 0 * * 0',
  '@monthly': '0 0 1 * *',
  '@yearly': '0 0 1 1 *',
};

const FIELDS = [
  ['minute', 0, 59],
  ['hour', 0, 23],
  ['day of month', 1, 31],
  ['month', 1, 12],
  ['day of week', 0, 7],
] as const;

const MINUTE_MS = 60_000;
/** Schedules that never fire within this many years (30 February) are refused. */
const SEARCH_YEARS = 8;

function field(text: string, name: string, min: number, max: number): Set<number> | string {
  const values = new Set<number>();
  for (const part of text.split(',')) {
    const pieces = part.split('/');
    if (pieces.length > 2) return `bad ${name} '${part}'`;
    const [range = '', stepText] = pieces;
    if (stepText !== undefined && !/^\d+$/.test(stepText)) return `bad ${name} step '${part}'`;
    const step = stepText === undefined ? 1 : Number(stepText);
    if (step < 1) return `${name} step must be at least 1`;
    let lo = min;
    let hi = max;
    if (range !== '*') {
      const bounds = /^(\d+)(?:-(\d+))?$/.exec(range);
      if (!bounds) return `bad ${name} '${part}'`;
      lo = Number(bounds[1]);
      hi = bounds[2] !== undefined ? Number(bounds[2]) : stepText === undefined ? lo : max;
    }
    if (lo < min || hi > max || lo > hi) return `${name} '${part}' is outside ${min}-${max}`;
    for (let v = lo; v <= hi; v += step) values.add(v);
  }
  return values;
}

export function parseCron(expression: string): Result<CronSchedule, 'invalid_cron'> {
  const trimmed = expression.trim();
  const texts = (MACROS[trimmed] ?? trimmed).split(/\s+/);
  if (texts.length !== 5) return err('invalid_cron', 'needs 5 fields: minute hour day month weekday');
  const sets: Set<number>[] = [];
  for (const [i, [name, min, max]] of FIELDS.entries()) {
    const parsed = field(texts[i]!, name, min, max);
    if (typeof parsed === 'string') return err('invalid_cron', parsed);
    sets.push(parsed);
  }
  const [minutes, hours, days, months, weekdays] = sets as [
    Set<number>,
    Set<number>,
    Set<number>,
    Set<number>,
    Set<number>,
  ];
  if (weekdays.delete(7)) weekdays.add(0);
  const schedule: CronSchedule = {
    expression: trimmed,
    minutes,
    hours,
    days,
    months,
    weekdays,
    daysRestricted: !texts[2]!.startsWith('*'),
    weekdaysRestricted: !texts[4]!.startsWith('*'),
  };
  if (nextCronTime(schedule, 0) === null && nextCronTime(schedule, Date.UTC(2024, 0, 1)) === null)
    return err('invalid_cron', 'never fires');
  return ok(schedule);
}

function dayMatches(s: CronSchedule, date: Date): boolean {
  const day = s.days.has(date.getUTCDate());
  const weekday = s.weekdays.has(date.getUTCDay());
  if (s.daysRestricted && s.weekdaysRestricted) return day || weekday;
  if (s.daysRestricted) return day;
  if (s.weekdaysRestricted) return weekday;
  return true;
}

/** The first matching minute strictly after `after` (epoch ms), or null if none within 8 years. */
export function nextCronTime(s: CronSchedule, after: number): number | null {
  const date = new Date(Math.floor(after / MINUTE_MS) * MINUTE_MS + MINUTE_MS);
  const lastYear = date.getUTCFullYear() + SEARCH_YEARS;
  while (date.getUTCFullYear() <= lastYear) {
    if (!s.months.has(date.getUTCMonth() + 1)) {
      date.setUTCMonth(date.getUTCMonth() + 1, 1);
      date.setUTCHours(0, 0, 0, 0);
    } else if (!dayMatches(s, date)) {
      date.setUTCDate(date.getUTCDate() + 1);
      date.setUTCHours(0, 0, 0, 0);
    } else if (!s.hours.has(date.getUTCHours())) {
      date.setUTCHours(date.getUTCHours() + 1, 0, 0, 0);
    } else if (!s.minutes.has(date.getUTCMinutes())) {
      date.setUTCMinutes(date.getUTCMinutes() + 1, 0, 0);
    } else {
      return date.getTime();
    }
  }
  return null;
}
