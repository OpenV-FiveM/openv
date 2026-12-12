import { z } from 'zod/mini';
import { fieldInfo } from './config.ts';
import { defineEvent, defineRpc } from './rpc.ts';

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

/** What hooks receive about a character. */
export interface Character extends CharacterSummary {
  accountId: number;
}

/** A character as staff see it on an account, deleted ones included. */
export interface AccountCharacter extends CharacterSummary {
  /** Epoch ms (UTC), or null while the character exists. */
  deletedAt: number | null;
}

export const LOGOUT_REASONS = ['logout', 'dropped', 'kicked', 'kernel_stopped'] as const;
export type LogoutReason = (typeof LOGOUT_REASONS)[number];

const spawnPointId = z.string().check(z.regex(/^[a-z0-9_]{1,32}$/));

export const spawnPointSchema = z.object({
  /** Unique in the list offered; `last` is the character's last location. */
  id: spawnPointId,
  label: z.string().check(z.minLength(1), z.maxLength(64)),
  x: z.number(),
  y: z.number(),
  z: z.number(),
  heading: z.number(),
});
export type SpawnPoint = z.output<typeof spawnPointSchema>;

/** A `characters.spawnPoints` record; the key is the spawn point id. */
export const spawnPointRecordSchema = z.object({
  label: z.string().check(z.minLength(1), z.maxLength(64), fieldInfo({ title: 'Name players see' })),
  x: z.number().check(fieldInfo({ title: 'Position east–west', unit: 'metres', inWorld: true })),
  y: z.number().check(fieldInfo({ title: 'Position north–south', unit: 'metres', inWorld: true })),
  z: z.number().check(fieldInfo({ title: 'Height', unit: 'metres', inWorld: true })),
  heading: z.number().check(fieldInfo({ title: 'Facing', unit: 'degrees', inWorld: true })),
  enabled: z.boolean().check(fieldInfo({ title: 'Offered to players' })),
});
export type SpawnPointRecord = z.output<typeof spawnPointRecordSchema>;

/** Seed defaults (Framework-V `characters/settings.ts`); operators publish their own. */
export const SPAWN_POINT_DEFAULTS: Readonly<Record<string, SpawnPointRecord>> = {
  lsia: { label: 'LSIA', x: -1044.84, y: -2749.85, z: 21.36, heading: 0, enabled: true },
  alta: { label: 'Alta St', x: -206.57, y: -1015.18, z: 30.14, heading: 72.41, enabled: true },
  sandy: { label: 'Sandy Shores', x: 1866.09, y: 3688.27, z: 34.26, heading: 257.95, enabled: true },
  paleto: { label: 'Paleto Bay', x: -448.32, y: 6026.57, z: 31.48, heading: 0, enabled: true },
};

export const CHARACTER_FAILURES = [
  'no_session',
  'invalid_dob',
  'limit_reached',
  'not_found',
  'in_use',
  'unavailable',
  'already_playing',
  'not_selected',
  'unknown_spawn',
  'not_playing',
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
  /** Picks a character; answers the spawn points it may use. */
  select: defineRpc('characters:select', {
    input: z.object({ id: z.number().check(z.int(), z.positive()) }),
    output: outcome(z.array(spawnPointSchema)),
    rateLimit: SLOW,
  }),
  /** Back from choosing a spawn to choosing a character (before spawning only). */
  deselect: defineRpc('characters:deselect', {
    input: z.optional(z.null()),
    output: outcome(z.null()),
    rateLimit: SLOW,
  }),
  /** Spawns the selected character at one of the offered points. */
  spawn: defineRpc('characters:spawn', {
    input: z.object({ spawnPointId }),
    output: outcome(z.null()),
    rateLimit: SLOW,
  }),
  /** Saves and leaves play; back to selection. */
  logout: defineRpc('characters:logout', {
    input: z.optional(z.null()),
    output: outcome(z.null()),
    rateLimit: SLOW,
  }),
} as const;

export const CHARACTER_EVENTS = {
  /** Server → client: hide and freeze the player behind a black screen; selection is next. */
  selecting: defineEvent('characters:selecting', { payload: z.optional(z.null()) }),
  /** Server → client: this character was picked; spawn points are next. */
  selected: defineEvent('characters:selected', {
    payload: z.object({ id: z.number().check(z.int(), z.positive()) }),
  }),
  /** Server → client: idle on character selection; kicked in `seconds` unless a character is picked. */
  afkWarning: defineEvent('characters:afkWarning', {
    payload: z.object({ seconds: z.int().check(z.nonnegative()) }),
  }),
  /** Server → client: load the model and appear at this point. */
  spawnAt: defineEvent('characters:spawnAt', {
    payload: z.object({
      x: z.number(),
      y: z.number(),
      z: z.number(),
      heading: z.number(),
      model: z.string().check(z.regex(/^[a-z0-9_]{1,64}$/)),
      health: z.int(),
      armour: z.int(),
    }),
  }),
} as const;

/** Player state key the kernel writes while a character is in play. */
export const CHARACTER_STATE_KEY = 'characters:active';

/** What `CHARACTER_STATE_KEY` holds (null when no character is in play). */
export interface ActiveCharacter {
  id: number;
  stateId: number;
  firstName: string;
  lastName: string;
}

/** The one record in `characters.rules`. */
export const CHARACTER_RULES_KEY = 'default';

export const characterRulesSchema = z.object({
  /** Per account; `players.characters.limit.bypass` raises it to `CHARACTER_LIMIT_BYPASS`. */
  maxCharacters: z.int().check(
    z.minimum(1),
    z.maximum(20),
    fieldInfo({
      title: 'Characters per player',
      description: 'People with “Make extra characters” can go past this.',
    }),
  ),
  /** The first state id handed out; raising it only affects new characters. */
  stateIdStart: z.int().check(
    z.minimum(1),
    z.maximum(9_999_999),
    fieldInfo({
      title: 'First state id',
      description: 'The number the first new character gets. Raising it only affects characters made after.',
    }),
  ),
  minAge: z.int().check(z.minimum(16), z.maximum(30), fieldInfo({ title: 'Youngest character age' })),
  maxAge: z.int().check(z.minimum(40), z.maximum(120), fieldInfo({ title: 'Oldest character age' })),
  /** Offer "Last location" when the character has one. */
  lastLocation: z.boolean().check(
    fieldInfo({
      title: 'Offer “Last location”',
      description: 'Let players spawn where their character left off.',
    }),
  ),
  /** How often characters in play are saved (also on logout and drop). */
  saveIntervalMinutes: z.int().check(
    z.minimum(1),
    z.maximum(60),
    fieldInfo({
      title: 'Save characters every',
      description: 'Characters are also saved when the player logs out or leaves.',
      unit: 'minutes',
    }),
  ),
  /** Kick players idle on character selection after this long; 0 turns it off. */
  afkKickMinutes: z.int().check(
    z.minimum(0),
    z.maximum(120),
    fieldInfo({
      title: 'Kick idle players after',
      description: 'Players left on character selection are kicked after this long. 0 never kicks.',
      unit: 'minutes',
    }),
  ),
  /** Warn this long before the AFK kick. */
  afkWarnMinutes: z.int().check(
    z.minimum(0),
    z.maximum(60),
    fieldInfo({
      title: 'Warn them first',
      description: 'How long before the kick they are warned.',
      unit: 'minutes',
    }),
  ),
});
export type CharacterRules = z.output<typeof characterRulesSchema>;

export const CHARACTER_RULE_DEFAULTS: CharacterRules = {
  maxCharacters: 3,
  stateIdStart: 1,
  minAge: 18,
  maxAge: 100,
  lastLocation: true,
  saveIntervalMinutes: 2,
  afkKickMinutes: 10,
  afkWarnMinutes: 5,
};

export const CHARACTER_LIMIT_BYPASS = 100;
