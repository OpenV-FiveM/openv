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
