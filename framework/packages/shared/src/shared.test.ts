import { ULID_PATTERN } from '@openv/contracts';
import { describe, expect, it } from 'vitest';
import { applyBasisPoints, basisPoints, minorUnits, sumMinorUnits } from './money.ts';
import { isPrincipalId, principalId, principalType } from './principal.ts';
import { err, ok } from './result.ts';
import { createUlidFactory } from './ulid.ts';

describe('money', () => {
  it('accepts only safe integers', () => {
    expect(minorUnits(100)).toBe(100);
    expect(() => minorUnits(1.5)).toThrow();
    expect(() => minorUnits(Number.MAX_SAFE_INTEGER + 1)).toThrow();
  });

  it('applies basis points with floor rounding and no float drift', () => {
    expect(applyBasisPoints(minorUnits(999), basisPoints(1000))).toBe(99);
    expect(applyBasisPoints(minorUnits(Number.MAX_SAFE_INTEGER), basisPoints(10_000))).toBe(
      Number.MAX_SAFE_INTEGER,
    );
    expect(applyBasisPoints(minorUnits(Number.MAX_SAFE_INTEGER), basisPoints(1))).toBe(900_719_925_474);
    expect(() => basisPoints(10_001)).toThrow();
    expect(() => basisPoints(2.5)).toThrow();
  });

  it('sums safely', () => {
    expect(sumMinorUnits([minorUnits(5), minorUnits(-5)])).toBe(0);
    expect(() => sumMinorUnits([minorUnits(Number.MAX_SAFE_INTEGER), minorUnits(1)])).toThrow();
  });
});

describe('principal', () => {
  it('formats and parses', () => {
    expect(principalId('character', 42)).toBe('character:42');
    expect(principalType('government:state')).toBe('government');
    expect(isPrincipalId('player:1')).toBe(false);
    expect(() => principalId('system', 'bad id')).toThrow();
  });
});

describe('result', () => {
  it('builds both shapes', () => {
    expect(ok(1)).toEqual({ ok: true, value: 1 });
    expect(err('nope')).toEqual({ ok: false, reason: 'nope' });
  });
});

describe('ulid', () => {
  it('is valid, time-prefixed and monotonic within a millisecond', () => {
    let t = 1_700_000_000_000;
    const ulid = createUlidFactory({ now: () => t, random32: () => 7 });
    const a = ulid();
    const b = ulid();
    expect(a).toMatch(ULID_PATTERN);
    expect(b > a).toBe(true);
    t += 1;
    const c = ulid();
    expect(c.slice(0, 10) > a.slice(0, 10)).toBe(true);
  });

  it('refuses to wrap the random part within one millisecond', () => {
    const ulid = createUlidFactory({ now: () => 0, random32: () => 31 });
    ulid();
    expect(() => ulid()).toThrow(RangeError);
  });

  it('starts from fresh randomness each millisecond', () => {
    let n = 0;
    const ulid = createUlidFactory({ now: () => 0, random32: () => n++ % 32 });
    expect(ulid()).toBe('00000000000123456789ABCDEF');
  });
});

describe('major units', async () => {
  const { formatMinorUnits, parseMajorUnits } = await import('./money.ts');
  it('parses and formats exactly', () => {
    expect(parseMajorUnits('12.5')).toBe(1250);
    expect(parseMajorUnits('0.07')).toBe(7);
    expect(parseMajorUnits('100')).toBe(10_000);
    for (const bad of ['', '-1', '1.234', '1e3', 'abc', '1.']) expect(parseMajorUnits(bad), bad).toBeNull();
    expect(formatMinorUnits(minorUnits(1250))).toBe('12.50');
    expect(formatMinorUnits(minorUnits(-5))).toBe('-0.05');
  });
});
