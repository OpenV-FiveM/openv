import type { AccountId, CharacterId, CorrelationId, PrincipalId, SessionId } from './ids.ts';

/**
 * Session lifecycle (docs/02-core-kernel-spec.md §1.2). `selecting` and `active` arrive with the character service
 * in Phase 2; Phase 1 sessions go `connecting → joined → dropping → closed`.
 */
export const SESSION_STATES = ['connecting', 'joined', 'selecting', 'active', 'dropping', 'closed'] as const;
export type SessionState = (typeof SESSION_STATES)[number];

/** A player identifier as FXServer reports it, e.g. `license:abc123`, `discord:123`. IP addresses are never kept. */
export const PLAYER_IDENTIFIER_PATTERN = /^[a-z0-9]+:[A-Za-z0-9._-]{1,120}$/;

export interface Account {
  id: AccountId;
  /** The `license:` identifier that defines the account. */
  license: string;
  name: string;
}

export interface Session {
  sessionId: SessionId;
  /** FXServer's current handle for the player. Reply-only; never stored or used as a key for async work. */
  source: number;
  account: Account;
  characterId: CharacterId | null;
  state: SessionState;
  /** Epoch ms (UTC). */
  startedAt: number;
  /** Ties the session's start, drop and everything logged for it together. */
  correlationId: CorrelationId;
}

/** A live session as operator screens see it (`Sessions.list`); the licence identifier is left out. */
export interface SessionSummary {
  source: number;
  sessionId: SessionId;
  accountId: AccountId;
  /** The player's FiveM name when they joined. */
  name: string;
  state: SessionState;
  /** Epoch ms (UTC). */
  startedAt: number;
  characterId: CharacterId | null;
  correlationId: CorrelationId;
}

/** What every server handler receives once `source` is resolved at the boundary (docs/02 §1.1). */
export interface RequestContext {
  source: number;
  sessionId: SessionId;
  accountId: AccountId;
  characterId: CharacterId | null;
  principal: PrincipalId;
  correlationId: CorrelationId;
}

/** Why a session ended, stored in `ov_sessions.end_reason` (FXServer's drop text is stored separately). */
export const SESSION_END_REASONS = ['dropped', 'replaced', 'kernel_stopped', 'not_closed'] as const;
export type SessionEndReason = (typeof SESSION_END_REASONS)[number];
