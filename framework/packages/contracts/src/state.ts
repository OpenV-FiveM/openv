/** `<module>:<name>` camelCase, e.g. `jobs:current`, `police:onDuty`. Granular values only, never big JSON blobs. */
export const STATE_KEY_PATTERN = /^[a-z][a-zA-Z0-9]*:[a-z][a-zA-Z0-9]*$/;

/** Largest value (as JSON) a state key may hold. */
export const STATE_MAX_VALUE_CHARS = 4_096;

export type StateTarget =
  | { kind: 'player'; source: number }
  | { kind: 'entity'; entity: number }
  | { kind: 'global' };

export type StateFailure = 'invalid_key' | 'too_large' | 'not_owner' | 'no_target';
