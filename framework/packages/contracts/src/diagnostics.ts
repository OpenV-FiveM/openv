/** One line of `openv:doctor` (docs/02-core-kernel-spec.md §9.1). Every non-PASS check carries a `fix`. */
export type DoctorStatus = 'PASS' | 'WARN' | 'FAIL';

export interface DoctorCheck {
  /** Stable id, e.g. `database.connection`. */
  id: string;
  area: string;
  status: DoctorStatus;
  message: string;
  fix?: string;
}

export interface DoctorReport {
  /** Epoch ms (UTC). */
  generatedAt: number;
  status: DoctorStatus;
  checks: DoctorCheck[];
}

/** Server console commands owned by openv-core. Documented in docs/reference/commands.md. */
export const KERNEL_COMMANDS = {
  doctor: 'openv:doctor',
  sessions: 'openv:sessions',
  /** Server console: `openv:ping <source>` calls that player. Client F8: `openv:ping [count]` calls the server. */
  ping: 'openv:ping',
  /** `openv:state <source> [key value]`: shows a player's guarded state, or sets a key for testing. */
  state: 'openv:state',
} as const;
