import { z } from 'zod/mini';
import type { CorrelationId, PrincipalId, SessionId } from './ids.ts';
import { defineEvent } from './rpc.ts';

/** The four forensic streams (docs/00-vision-and-architecture.md §3.7). Every state change lands in exactly one. */
export const TELEMETRY_STREAMS = ['ledger', 'config_audit', 'world_activity', 'security_telemetry'] as const;
export type TelemetryStream = (typeof TELEMETRY_STREAMS)[number];

/** Every telemetry event name, with its stream. Names are `<module>:<pastTenseVerb>` (docs/reference/telemetry.md). */
export const TELEMETRY_EVENTS = {
  'ledger:transferred': 'ledger',
  'ledger:taxed': 'ledger',
  'ledger:accountOpened': 'ledger',
  'config:drafted': 'config_audit',
  'config:published': 'config_audit',
  'config:discarded': 'config_audit',
  'rbac:granted': 'config_audit',
  'rbac:revoked': 'config_audit',
  'rbac:roleAssigned': 'config_audit',
  'rbac:roleRemoved': 'config_audit',
  'rbac:overrideExpired': 'config_audit',
  'command:used': 'world_activity',
  'diagnostics:bundleCreated': 'world_activity',
  'diagnostics:bugReported': 'world_activity',
  'characters:created': 'world_activity',
  'characters:deleted': 'world_activity',
  'characters:spawned': 'world_activity',
  'characters:loggedOut': 'world_activity',
  'characters:afkKicked': 'world_activity',
  'example:greeted': 'world_activity',
  'routing:playerMoved': 'world_activity',
  'routing:bucketReleased': 'world_activity',
  'session:started': 'world_activity',
  'session:ended': 'world_activity',
  'rpc:rejected': 'security_telemetry',
  'realtime:ticketRefused': 'security_telemetry',
  'state:reverted': 'security_telemetry',
  'state:refused': 'security_telemetry',
  'access:banned': 'security_telemetry',
  'access:unbanned': 'security_telemetry',
  'access:refused': 'security_telemetry',
  'ui:progressRejected': 'security_telemetry',
  'jobs:created': 'config_audit',
  'jobs:changed': 'config_audit',
  'jobs:given': 'world_activity',
  'jobs:removed': 'world_activity',
} as const satisfies Record<string, TelemetryStream>;
export type TelemetryEventName = keyof typeof TELEMETRY_EVENTS;

/** How staff screens name each stream. */
export const TELEMETRY_STREAM_LABELS: Record<TelemetryStream, string> = {
  world_activity: 'In the city',
  security_telemetry: 'Security',
  config_audit: 'Settings and permissions',
  ledger: 'Money',
};

/** How staff screens name each event (the Players tab's Activity). A new event gets its label in the same change. */
export const TELEMETRY_EVENT_LABELS: Record<TelemetryEventName, string> = {
  'ledger:transferred': 'Money moved',
  'ledger:taxed': 'Tax taken',
  'ledger:accountOpened': 'Bank account opened',
  'config:drafted': 'Setting drafted',
  'config:published': 'Setting published',
  'config:discarded': 'Setting draft thrown away',
  'rbac:granted': 'Personal permission given',
  'rbac:revoked': 'Personal permission removed',
  'rbac:roleAssigned': 'Given a role',
  'rbac:roleRemoved': 'Role taken away',
  'rbac:overrideExpired': 'Personal permission ran out',
  'command:used': 'Console command used',
  'diagnostics:bundleCreated': 'Support bundle made',
  'diagnostics:bugReported': 'Bug reported',
  'characters:created': 'Character created',
  'characters:deleted': 'Character deleted',
  'characters:spawned': 'Spawned into the city',
  'characters:loggedOut': 'Left the city',
  'characters:afkKicked': 'Kicked for idling',
  'example:greeted': 'Example greeting',
  'routing:playerMoved': 'Moved to another world instance',
  'routing:bucketReleased': 'World instance closed',
  'session:started': 'Joined the server',
  'session:ended': 'Left the server',
  'rpc:rejected': 'Request refused by the server',
  'realtime:ticketRefused': 'Live connection refused',
  'state:reverted': 'Game change undone by the server',
  'state:refused': 'Game change refused',
  'access:banned': 'Banned',
  'access:unbanned': 'Unbanned',
  'access:refused': 'Refused entry',
  'ui:progressRejected': 'Finished an action too fast',
  'jobs:created': 'Job created',
  'jobs:changed': 'Job changed',
  'jobs:given': 'Given a job',
  'jobs:removed': 'Job taken away',
};

/** One stored event as the Activity tab shows it. */
export interface ActivityEvent {
  id: number;
  stream: TelemetryStream;
  name: string;
  correlationId: string;
  actor: string | null;
  subject: string | null;
  /** The event's JSON details, cut to 2 000 characters. */
  data: string | null;
  /** Epoch ms (UTC). */
  at: number;
}

/** A search of every stored event (the Control Plane's Logs). Every filter given must match. */
export interface EventSearch {
  stream: TelemetryStream | null;
  name: TelemetryEventName | null;
  correlationId: string | null;
  /** `account:<id>` or `character:<id>`, matched as actor or subject. */
  who: string | null;
  /** Only events older than this id (paging back). */
  before: number | null;
  /** Only events newer than this id (live updates). */
  after: number | null;
}

export interface ActivityQuery {
  accountId: number;
  /** Only events older than this id (paging); null for the newest. */
  before: number | null;
  stream: TelemetryStream | null;
}

export interface TelemetryEvent {
  stream: TelemetryStream;
  name: TelemetryEventName;
  correlationId: CorrelationId;
  actor: PrincipalId | null;
  subject: string | null;
  sessionId: SessionId | null;
  data: Record<string, unknown> | null;
  /** Epoch ms (UTC). */
  at: number;
}

export const LOG_LEVELS = ['debug', 'info', 'warn', 'error'] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

export interface LogEntry {
  level: LogLevel;
  scope: string;
  message: string;
  fields: Record<string, unknown> | null;
  at: number;
}

/** Discord webhook channels; a channel without its own webhook falls back to `log`. */
export const DISCORD_CHANNELS = ['log', 'error', 'admin', 'connection', 'security'] as const;
export type DiscordChannel = (typeof DISCORD_CHANNELS)[number];

export const TELEMETRY_CONVARS = {
  /** `production` turns on Discord posts; anything else is development (Framework-V `sv_environment`). */
  environment: { name: 'openv_environment', default: 'development' },
  /** Lowest console level also stored in `ov_logs`. */
  dbLogLevel: { name: 'openv_log_db_level', default: 'warn' },
  /** `openv_webhook_<channel>`, e.g. `openv_webhook_error`. Secrets: `server.cfg` only. */
  webhookPrefix: { name: 'openv_webhook_', default: '' },
} as const;

/** A player's script error, sent by openv-core's client (Framework-V `logs:clientError`). */
export const KERNEL_EVENTS = {
  clientError: defineEvent('kernel:clientError', {
    payload: z.object({
      scope: z.string().check(z.maxLength(64)),
      message: z.string().check(z.maxLength(2_000)),
    }),
    rateLimit: { perSecond: 5 / 60, burst: 5 },
  }),
} as const;
