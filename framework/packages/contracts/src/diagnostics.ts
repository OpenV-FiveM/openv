/** One line of `doctor` (docs/02-core-kernel-spec.md §9.1). Every non-PASS check carries a `fix`. */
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
  doctor: 'doctor',
  sessions: 'sessions',
  /** Server console: `ping <source>` calls that player. Client F8: `ping [count]` calls the server. */
  ping: 'ping',
  /** `state <source> [key value]`: shows a player's guarded state, or sets a key for testing. */
  state: 'state',
  /** `ledger <accounts|open|mint|sink|transfer|reverse|verify> …`: drives the ledger from the console. */
  ledger: 'ledger',
  /** `role <list|add|remove> …`: roles and who holds them. */
  role: 'role',
  /** `perm <check|list|grant|revoke> …`: personal permission overrides. */
  perm: 'perm',
  /** `config <namespaces|list|show|history|set|diff|publish|discard|rollback> …`: config records. */
  config: 'config',
  /** `zone <list|where|test> …` on the server console; `zones` in F8 lists the zones you are in. */
  zone: 'zone',
  /** `events [stream | event name | correlation id | subject] [count]`: stored telemetry, newest last. */
  events: 'events',
  /** `support-bundle [--with-config] | list | show <id>`: redacted snapshot for maintainers. */
  supportBundle: 'support-bundle',
  /** F8 for players: `bug <what happened>`. */
  bug: 'bug',
  /** Console: `bugs [count]` lists reports, `bugs <number>` shows one. */
  bugs: 'bugs',
  /** F8 in `openv-devtest`: `devtest <ping|badpayload|flood|forbidden|forge>`. */
  devtest: 'devtest',
  /** F8 in `openv-devtest`: `char <list|create|delete|select|spawn|play|logout>` until the character screen (Phase 4). */
  char: 'char',
  zones: 'zones',
  /** `buckets` lists managed routing buckets; `buckets move <server id> <bucket>` moves a player. */
  buckets: 'buckets',
  /** Console: `characters <account id>` lists an account's characters (deleted ones too); `characters playing` who is in play. */
  characters: 'characters',
  /** Console: `logout <server id>`, `logout state <state id>`, `logout all`: take characters out of play. */
  logout: 'logout',
  /** Console: `ban <account id> <duration|perm> <reason…>`, `ban identifier <value> <duration|perm> <reason…>`. */
  ban: 'ban',
  /** Console: `unban <ban id>` or `unban account <account id>`. */
  unban: 'unban',
  /** Console: `bans [account id]`: active bans, or every ban of one account. */
  bans: 'bans',
  /** Console: `queue` lists who waits; `queue close [message]`, `queue open`, `queue prio <account id> <amount>`. */
  queue: 'queue',
} as const;

/** Resources that must never run in production; `doctor` fails when one is started there. */
export const DEV_RESOURCES = ['openv-devtest'] as const;
