import { z } from 'zod/mini';
import type { Brand } from './ids.ts';

/**
 * Money in integer minor units (cents). Stored as `BIGINT`; in JavaScript always a safe integer `number`
 * (±9.0e15 cents ≈ ±90 trillion major units), checked on every boundary. Never a float.
 */
export type MinorUnits = Brand<number, 'MinorUnits'>;

/** ISO-4217-style three-letter code. OpenV ships with one currency, `USD`; all entries of a transaction share it. */
export type CurrencyCode = Brand<string, 'CurrencyCode'>;

export const minorUnitsSchema = z
  .number()
  .check(z.int(), z.minimum(Number.MIN_SAFE_INTEGER), z.maximum(Number.MAX_SAFE_INTEGER));
export const currencyCodeSchema = z.string().check(z.regex(/^[A-Z]{3}$/));

/** Basis points: 1 bps = 0.01 %. 10 000 bps = 100 %. Integer only. */
export type BasisPoints = Brand<number, 'BasisPoints'>;
export const BPS_DENOMINATOR = 10_000;
export const basisPointsSchema = z.number().check(z.int(), z.minimum(0), z.maximum(BPS_DENOMINATOR));
