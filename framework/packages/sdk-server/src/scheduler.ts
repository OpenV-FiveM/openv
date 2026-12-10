import { nextCronTime, parseCron } from '@openv/shared';
import type { Result } from '@openv/contracts';
import { createLogger } from './logger.ts';

// Runs in the module's own process, so its timers stop with the module. Design: Framework-V
// `packages/core-server/src/scheduler.ts`.

const log = createLogger('scheduler');

/** setTimeout's limit; longer waits are split. */
const MAX_TIMEOUT_MS = 2_147_483_647;

type Awaitable<T> = T | Promise<T>;

export interface Job {
  readonly name: string;
  cancel(): void;
  pause(): void;
  resume(): void;
  /** Leaves out the next run only. */
  skip(): void;
}

interface Control {
  paused: boolean;
  skipNext: boolean;
}

/** Logs failures, never overlaps a run still going, and honours pause and skip. */
function guard(name: string, fn: () => Awaitable<void>, control: Control): () => Promise<void> {
  let running = false;
  return async () => {
    if (control.paused) return;
    if (control.skipNext) {
      control.skipNext = false;
      return;
    }
    if (running) return log.warn('skipped a run: the previous one is still going', { job: name });
    running = true;
    try {
      await fn();
    } catch (error) {
      log.error('scheduled job failed', { job: name, error });
    } finally {
      running = false;
    }
  };
}

function job(name: string, cancel: () => void, control: Control): Job {
  return {
    name,
    cancel,
    pause: () => (control.paused = true),
    resume: () => (control.paused = false),
    skip: () => (control.skipNext = true),
  };
}

export const Scheduler = {
  /**
   * Runs `fn` on a five-field cron schedule in UTC, e.g. `'0 4 * * *'` for 04:00 UTC daily. A job that must run once
   * per server belongs in exactly one resource.
   */
  cron(name: string, expression: string, fn: () => Awaitable<void>): Result<Job, 'invalid_cron'> {
    const parsed = parseCron(expression);
    if (!parsed.ok) return parsed;
    const schedule = parsed.value;
    const control: Control = { paused: false, skipNext: false };
    const run = guard(name, fn, control);
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;

    const arm = () => {
      const next = nextCronTime(schedule, Date.now());
      if (next === null || cancelled) return;
      timer = setTimeout(
        () => {
          if (cancelled) return;
          // Long waits are split, and timers can wake early: run only once the time has come.
          if (Date.now() >= next) void run();
          arm();
        },
        Math.min(Math.max(next - Date.now(), 0), MAX_TIMEOUT_MS),
      );
    };
    arm();
    return {
      ok: true,
      value: job(
        name,
        () => {
          cancelled = true;
          if (timer) clearTimeout(timer);
        },
        control,
      ),
    };
  },

  /** Runs `fn` every `intervalMs` (at least 1000), first after one interval unless `immediate`. */
  every(
    name: string,
    intervalMs: number,
    fn: () => Awaitable<void>,
    options: { immediate?: boolean } = {},
  ): Job {
    const control: Control = { paused: false, skipNext: false };
    const run = guard(name, fn, control);
    const interval = setInterval(() => void run(), Math.max(1000, intervalMs));
    if (options.immediate) void run();
    return job(name, () => clearInterval(interval), control);
  },

  /** Runs `fn` once after `delayMs`. */
  after(name: string, delayMs: number, fn: () => Awaitable<void>): Job {
    const control: Control = { paused: false, skipNext: false };
    const run = guard(name, fn, control);
    const timer = setTimeout(() => void run(), Math.max(0, Math.min(delayMs, MAX_TIMEOUT_MS)));
    return job(name, () => clearTimeout(timer), control);
  },
};
