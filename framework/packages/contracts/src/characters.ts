import { z } from 'zod/mini';
import { defineRpc } from './rpc.ts';

/** Characters (docs/reference/characters.md). Pattern: Framework-V `fv-core/src/shared/characters/`. */

export const GENDERS = ['male', 'female'] as const;
export type Gender = (typeof GENDERS)[number];

/** Letters, with hyphens and apostrophes inside (O'Brien, Smith-Jones); no spaces. */
const NAME = /^[A-Za-z][A-Za-z'-]*[A-Za-z]$/;
const name = z.string().check(z.trim(), z.minLength(2), z.maxLength(20), z.regex(NAME));

export const characterSummarySchema = z.object({
  id: z.number(),
  /** Player-facing, unique and never reused. */
  stateId: z.number(),
  firstName: z.string(),
  lastName: z.string(),
  /** `YYYY-MM-DD`. */
  dob: z.string(),
  gender: z.enum(GENDERS),
  /** Epoch ms; null before the first spawn. */
  lastPlayedAt: z.nullable(z.number()),
});
export type CharacterSummary = z.output<typeof characterSummarySchema>;

export const newCharacterSchema = z.object({
  firstName: name,
  lastName: name,
  dob: z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/)),
  gender: z.enum(GENDERS),
});
export type NewCharacter = z.output<typeof newCharacterSchema>;

export const CHARACTER_FAILURES = [
  'no_session',
  'invalid_dob',
  'limit_reached',
  'not_found',
  'in_use',
  'unavailable',
] as const;
export type CharacterFailure = (typeof CHARACTER_FAILURES)[number];

const failed = z.object({ ok: z.literal(false), reason: z.enum(CHARACTER_FAILURES) });
const outcome = <T extends z.ZodMiniType>(value: T) =>
  z.union([z.object({ ok: z.literal(true), value }), failed]);

const SLOW = { perSecond: 2, burst: 4 };

export const CHARACTER_RPCS = {
  /** Client → server: your characters and how many you may have. */
  list: defineRpc('characters:list', {
    input: z.optional(z.null()),
    output: outcome(z.object({ characters: z.array(characterSummarySchema), max: z.number() })),
    rateLimit: SLOW,
  }),
  create: defineRpc('characters:create', {
    input: newCharacterSchema,
    output: outcome(characterSummarySchema),
    rateLimit: SLOW,
  }),
  /** Soft delete: the row and its state id are kept and never reused. */
  delete: defineRpc('characters:delete', {
    input: z.object({ id: z.number().check(z.int(), z.positive()) }),
    output: outcome(z.null()),
    rateLimit: SLOW,
  }),
} as const;

/** The one record in `characters.rules`. */
export const CHARACTER_RULES_KEY = 'default';

export const characterRulesSchema = z.object({
  /** Per account; `players.characters.limit.bypass` raises it to `CHARACTER_LIMIT_BYPASS`. */
  maxCharacters: z.int().check(z.minimum(1), z.maximum(20)),
  /** The first state id handed out; raising it only affects new characters. */
  stateIdStart: z.int().check(z.minimum(1), z.maximum(9_999_999)),
  minAge: z.int().check(z.minimum(16), z.maximum(30)),
  maxAge: z.int().check(z.minimum(40), z.maximum(120)),
});
export type CharacterRules = z.output<typeof characterRulesSchema>;

export const CHARACTER_RULE_DEFAULTS: CharacterRules = {
  maxCharacters: 3,
  stateIdStart: 1,
  minAge: 18,
  maxAge: 100,
};

export const CHARACTER_LIMIT_BYPASS = 100;
