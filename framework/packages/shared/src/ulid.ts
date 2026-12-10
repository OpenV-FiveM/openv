const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const TIME_LENGTH = 10;
const RANDOM_LENGTH = 16;
const MAX_TIME = 2 ** 48 - 1;

export interface UlidSources {
  /** Epoch milliseconds. */
  now: () => number;
  /** A random integer in [0, 32). Pass a cryptographic source where one exists. */
  random32: () => number;
}

/**
 * Creates a ULID generator (26 chars: 48-bit time + 80-bit randomness, Crockford base32). Monotonic within one
 * millisecond: the random part is incremented instead of re-drawn, so ids sort in creation order. Pure: time and
 * randomness are injected.
 */
export function createUlidFactory({ now, random32 }: UlidSources): () => string {
  let lastTime = -1;
  let lastRandom: number[] = [];

  return () => {
    const time = Math.floor(now());
    if (!Number.isFinite(time) || time < 0 || time > MAX_TIME)
      throw new RangeError(`invalid ULID time: ${time}`);

    if (time === lastTime) {
      lastRandom = increment(lastRandom);
    } else {
      lastTime = time;
      lastRandom = Array.from({ length: RANDOM_LENGTH }, () => random32() & 31);
    }

    let timePart = '';
    let remaining = time;
    for (let i = 0; i < TIME_LENGTH; i++) {
      timePart = ALPHABET[remaining % 32]! + timePart;
      remaining = Math.floor(remaining / 32);
    }
    return timePart + lastRandom.map((digit) => ALPHABET[digit]).join('');
  };
}

function increment(digits: number[]): number[] {
  const next = [...digits];
  for (let i = next.length - 1; i >= 0; i--) {
    if (next[i]! < 31) {
      next[i]! += 1;
      return next;
    }
    next[i] = 0;
  }
  throw new RangeError('ULID random part overflowed within one millisecond');
}
