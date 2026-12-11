import { z } from 'zod/mini';

declare const brand: unique symbol;
/** A nominal type: a `T` that has been checked to be a `B`. */
export type Brand<T, B extends string> = T & { readonly [brand]: B };

/** One connection, never reused (ULID). `source` is FXServer's transient handle and is never stored. */
export type SessionId = Brand<string, 'SessionId'>;
/** The human: one per `license:` identifier. */
export type AccountId = Brand<number, 'AccountId'>;
export type CharacterId = Brand<number, 'CharacterId'>;
/** Server-generated id tying together everything caused by one intent (ULID). Clients never supply it. */
export type CorrelationId = Brand<string, 'CorrelationId'>;

/** 26-char Crockford base32 ULID. */
export const ULID_PATTERN = /^[0-9A-HJKMNP-TV-Z]{26}$/;

export const PRINCIPAL_TYPES = [
  'account',
  'character',
  'society',
  'government',
  'vehicle',
  'property',
  'system',
  /** A resource acting on its own behalf through the SDK, e.g. `resource:openv-gov`. */
  'resource',
] as const;
export type PrincipalType = (typeof PRINCIPAL_TYPES)[number];

/** What staff see for each kind of payer or owner. */
export const PRINCIPAL_TYPE_LABELS: Record<PrincipalType, string> = {
  account: 'Players',
  character: 'Characters',
  society: 'Jobs and businesses',
  government: 'The government',
  vehicle: 'Vehicles',
  property: 'Properties',
  system: 'The server',
  resource: 'Server scripts',
};

/** `<type>:<id>`, e.g. `character:42`, `government:state`, `system:mint`. */
export type PrincipalId = `${PrincipalType}:${string}`;

export const PRINCIPAL_PATTERN =
  /^(account|character|society|government|vehicle|property|system|resource):[a-z0-9_-]{1,64}$/;

export const principalIdSchema = z.string().check(z.regex(PRINCIPAL_PATTERN));
export const ulidSchema = z.string().check(z.regex(ULID_PATTERN));
