import type { LogLevel } from '@openv/contracts';
import { core } from './core.ts';

export interface Logger {
  debug(message: string, fields?: Record<string, unknown>): void;
  info(message: string, fields?: Record<string, unknown>): void;
  warn(message: string, fields?: Record<string, unknown>): void;
  error(message: string, fields?: Record<string, unknown>): void;
}

/** Lines go through openv-core: console, `ov_logs` (warn and above) and Discord in production. */
export function createLogger(scope: string): Logger {
  const write = (level: LogLevel) => (message: string, fields?: Record<string, unknown>) => {
    const clean = fields ? describeErrors(fields) : null;
    try {
      core().logWrite(level, scope, message, clean);
    } catch {
      // openv-core is stopping or restarting: keep the line on this resource's console.
      console.log(`[${level}] ${scope}: ${message}${clean ? ` ${JSON.stringify(clean)}` : ''}`);
    }
  };
  return { debug: write('debug'), info: write('info'), warn: write('warn'), error: write('error') };
}

/** Errors don't survive serialisation, so their text goes instead. */
function describeErrors(fields: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields)) out[k] = v instanceof Error ? `${v.name}: ${v.message}` : v;
  return out;
}
