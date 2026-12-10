import { BPS_DENOMINATOR, type BasisPoints, type MinorUnits } from '@openv/contracts';

/** True for a safe integer: the only valid representation of money in OpenV. */
export const isMinorUnits = (value: unknown): value is MinorUnits =>
  typeof value === 'number' && Number.isSafeInteger(value);

/** Checks and brands a number as minor units. Throws on floats or unsafe integers: callers validate input first. */
export function minorUnits(value: number): MinorUnits {
  if (!isMinorUnits(value)) throw new RangeError(`not a safe integer amount of minor units: ${value}`);
  return value;
}

export function basisPoints(value: number): BasisPoints {
  if (!Number.isInteger(value) || value < 0 || value > BPS_DENOMINATOR) {
    throw new RangeError(`basis points must be an integer in 0..${BPS_DENOMINATOR}: ${value}`);
  }
  return value as BasisPoints;
}

/**
 * `floor(amount × bps / 10 000)` for a non-negative amount, in exact integer arithmetic (BigInt), so the result is
 * correct even where the intermediate product exceeds 2^53.
 */
export function applyBasisPoints(amount: MinorUnits, bps: BasisPoints): MinorUnits {
  if (amount < 0) throw new RangeError('applyBasisPoints expects a non-negative amount');
  return minorUnits(Number((BigInt(amount) * BigInt(bps)) / BigInt(BPS_DENOMINATOR)));
}

/** Sums amounts, throwing if the total leaves the safe-integer range. */
export function sumMinorUnits(values: readonly MinorUnits[]): MinorUnits {
  let total = 0;
  for (const value of values) total += value;
  return minorUnits(total);
}

/** `"12.50"` → 1250. Exact string parsing (no floats); at most two decimals; positive amounts only. */
export function parseMajorUnits(text: string): MinorUnits | null {
  const match = /^(\d{1,13})(?:\.(\d{1,2}))?$/.exec(text.trim());
  if (!match) return null;
  const cents = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
  return isMinorUnits(cents) ? cents : null;
}

/** 1250 → `"12.50"`, -5 → `"-0.05"`. */
export function formatMinorUnits(amount: MinorUnits): string {
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}
