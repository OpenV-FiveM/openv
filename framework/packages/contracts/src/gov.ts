import type { MinorUnits } from './money.ts';

/**
 * `openv-gov` jobs (docs/reference/jobs.md). Behaviour follows the owner's previous server's `sandbox-jobs`: a job
 * is Government or Company, with optional workplaces, and grades with a level and permission flags. A character can
 * hold several jobs, one entry per job.
 */
export const JOB_TYPES = ['government', 'company'] as const;
export type JobType = (typeof JOB_TYPES)[number];

/** Job, workplace and grade ids: lowercase, also used in ledger principals (`society:<job id>`). */
export const JOB_ID_PATTERN = /^[a-z0-9_]{1,32}$/;
export const JOB_NAME_MAX = 64;
export const GRADE_LEVEL_MAX = 100;

/**
 * Grade permission flags, with Sandbox's ids. Modules that check a flag declare it here first, like permission
 * nodes; a grade can only hold declared flags.
 */
export const JOB_PERMISSIONS = {
  JOB_MANAGEMENT: 'Manage the job (name, grades, owner tools)',
  JOB_HIRE: 'Hire into the job',
  JOB_FIRE: 'Remove members from the job',
  JOB_MANAGE_EMPLOYEES: 'Change members’ grades',
  BANK_ACCOUNT_BALANCE: 'See the job account balance',
  BANK_ACCOUNT_TRANSACTIONS: 'See the job account transactions',
  BANK_ACCOUNT_DEPOSIT: 'Deposit into the job account',
  BANK_ACCOUNT_WITHDRAW: 'Withdraw from the job account',
  BANK_ACCOUNT_MANAGE: 'Manage the job account',
} as const;
export type JobPermission = keyof typeof JOB_PERMISSIONS;

export interface JobGrade {
  id: string;
  name: string;
  level: number;
  permissions: JobPermission[];
}

export interface JobWorkplace {
  id: string;
  name: string;
  grades: JobGrade[];
}

export interface Job {
  id: string;
  type: JobType;
  name: string;
  /** Per job, like Sandbox (not per grade). Paid per pay period once duty exists (docs/sandbox-parity.md). */
  salary: MinorUnits;
  salaryTier: number;
  /** State id of a company's owner. */
  owner: number | null;
  /** Grades of a job without workplaces. */
  grades: JobGrade[];
  workplaces: JobWorkplace[];
}

/** One job a character holds, as replicated in player state `jobs:list`. */
export interface HeldJob {
  id: string;
  name: string;
  workplace: { id: string; name: string } | null;
  grade: { id: string; name: string; level: number; permissions: JobPermission[] };
}

/** Player state key (read-only on the client): the jobs of the character in play. */
export const JOBS_STATE_KEY = 'jobs:list';

/** Server console commands of `openv-gov` (docs/reference/jobs.md#console). */
export const GOV_COMMANDS = {
  job: 'job',
  givejob: 'givejob',
  removejob: 'removejob',
  setowner: 'setowner',
  checkjobs: 'checkjobs',
  changejobname: 'changejobname',
} as const;
