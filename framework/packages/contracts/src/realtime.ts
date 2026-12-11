import { z } from 'zod/mini';
import { CONTROL_PLANE_PERMISSIONS, doctorReportSchema } from './controlPlane.ts';
import { defineRpc } from './rpc.ts';
import { TELEMETRY_STREAMS } from './telemetry.ts';

// docs/06-realtime-sidecar.md: the optional sidecar that carries live staff data. It never decides anything.

/** `server.cfg` settings for openv-core's link to the sidecar. Unset url or secret: the sidecar is off. */
export const REALTIME_CONVARS = {
  /** Where openv-core connects out to, e.g. `ws://127.0.0.1:30125`. */
  url: { name: 'openv_realtime_url', default: '' },
  /** Shared with the sidecar (`OPENV_REALTIME_SECRET`). Secret: `server.cfg` only. */
  secret: { name: 'openv_realtime_secret', default: '' },
  /** Where players' screens connect, e.g. `wss://live.example.com`. Defaults to `url`. */
  publicUrl: { name: 'openv_realtime_public_url', default: '' },
} as const;

/** How long a player's ticket may wait before it is used. */
export const REALTIME_TICKET_TTL_MS = 30_000;

/** One telemetry event as it happens (no database id yet). */
export const liveEventSchema = z.object({
  stream: z.enum(TELEMETRY_STREAMS),
  name: z.string(),
  correlationId: z.string(),
  actor: z.nullable(z.string()),
  subject: z.nullable(z.string()),
  data: z.nullable(z.string()),
  at: z.number(),
});
export type LiveEvent = z.infer<typeof liveEventSchema>;

/** Who is online changed: Players fetches its rows again through its own permission-checked call. */
export const SESSION_CHANGES = ['joined', 'left', 'character'] as const;
export const sessionChangeSchema = z.object({ change: z.enum(SESSION_CHANGES) });

/** How often openv-core reruns the doctor while someone watches it; a report is pushed only when a status changes. */
export const REALTIME_DOCTOR_EVERY_MS = 30_000;

/** What the sidecar carries, and the node a viewer needs to receive it. */
export const REALTIME_TOPICS = {
  telemetry: { node: CONTROL_PLANE_PERMISSIONS.logsRead.node, schema: liveEventSchema },
  sessions: { node: CONTROL_PLANE_PERMISSIONS.sessionsRead.node, schema: sessionChangeSchema },
  doctor: { node: CONTROL_PLANE_PERMISSIONS.doctorRead.node, schema: doctorReportSchema },
} as const;
export type RealtimeTopic = keyof typeof REALTIME_TOPICS;
const TOPIC_IDS = Object.keys(REALTIME_TOPICS) as [RealtimeTopic, ...RealtimeTopic[]];
export const realtimeTopicSchema = z.enum(TOPIC_IDS);

const ticketSchema = z.string().check(z.regex(/^[A-Za-z0-9_-]{32,128}$/));
const sessionRef = z.string().check(z.maxLength(64));
const topics = z.array(realtimeTopicSchema);

/** Reasons the sidecar refuses a player's connection. */
export const REALTIME_REFUSALS = ['malformed', 'unknown', 'reused', 'expired', 'late'] as const;

/** openv-core → sidecar, over the one link openv-core opens. */
export const linkToSidecarSchema = z.union([
  z.object({ type: z.literal('hello'), secret: z.string().check(z.maxLength(512)) }),
  z.object({
    type: z.literal('ticket'),
    ticket: ticketSchema,
    sessionId: sessionRef,
    accountId: z.number(),
    topics,
    expiresAt: z.number(),
  }),
  z.object({ type: z.literal('topics'), sessionId: sessionRef, topics }),
  z.object({ type: z.literal('end'), sessionId: sessionRef }),
  z.object({ type: z.literal('publish'), topic: realtimeTopicSchema, data: z.unknown() }),
]);
export type LinkToSidecar = z.infer<typeof linkToSidecarSchema>;

/** Sidecar → openv-core. */
export const sidecarToLinkSchema = z.union([
  z.object({ type: z.literal('welcome') }),
  z.object({ type: z.literal('interest'), topics }),
  z.object({ type: z.literal('refused'), reason: z.enum(REALTIME_REFUSALS), count: z.number() }),
]);
export type SidecarToLink = z.infer<typeof sidecarToLinkSchema>;

/** A screen → sidecar: the ticket, first and only. */
export const clientToSidecarSchema = z.object({ type: z.literal('auth'), ticket: ticketSchema });

/** Sidecar → a screen. */
export const sidecarToClientSchema = z.union([
  z.object({ type: z.literal('ready'), topics }),
  z.object({ type: z.literal('topics'), topics }),
  z.object({ type: z.literal('message'), topic: realtimeTopicSchema, data: z.unknown() }),
]);
export type SidecarToClient = z.infer<typeof sidecarToClientSchema>;

export const REALTIME_RPCS = {
  /** A single-use ticket for the sidecar, carrying the topics this player may receive now. */
  ticket: defineRpc('realtime:ticket', {
    input: z.optional(z.null()),
    output: z.union([
      z.object({ ok: z.literal(true), value: z.object({ url: z.string(), ticket: z.string(), topics }) }),
      z.object({ ok: z.literal(false), reason: z.enum(['off', 'unavailable', 'nothing']) }),
    ]),
    rateLimit: { perSecond: 1, burst: 3 },
  }),
} as const;
