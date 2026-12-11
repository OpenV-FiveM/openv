import { z } from 'zod/mini';
import { fieldInfo } from './config.ts';

/** Who may join: bans and the whitelist (docs/reference/access.md). Pattern: Framework-V `fv-core/src/server/identity/`. */

/** The one record in `access.rules`. */
export const ACCESS_RULES_KEY = 'default';

export const accessRulesSchema = z.object({
  /** Only accounts holding `players.access.server.join` may connect. */
  whitelist: z.boolean().check(
    fieldInfo({
      title: 'Whitelist only',
      description: 'When on, only people given “Join while the whitelist is on” can join.',
    }),
  ),
});
export type AccessRules = z.output<typeof accessRulesSchema>;

export const ACCESS_RULE_DEFAULTS: AccessRules = { whitelist: false };

/** The one record in `access.queue`. */
export const QUEUE_RULES_KEY = 'default';

export const queueRulesSchema = z.object({
  /** Added for a while after any disconnect, so a crash doesn't cost your place. */
  crashPriority: z.int().check(
    z.minimum(0),
    z.maximum(1000),
    fieldInfo({
      title: 'Priority after a crash',
      description:
        'Extra priority for someone who just disconnected, so a crash doesn’t cost them their place.',
    }),
  ),
  crashMinutes: z
    .int()
    .check(z.minimum(0), z.maximum(240), fieldInfo({ title: 'Crash priority lasts', unit: 'minutes' })),
  /** Role name → priority; a player's roles add up. */
  rolePriority: z
    .record(z.string().check(z.regex(/^[a-z0-9_-]{1,32}$/)), z.int().check(z.minimum(0), z.maximum(1000)))
    .check(
      fieldInfo({
        title: 'Priority by role',
        description:
          'Players with these roles move up the queue. Someone with several roles gets them added up.',
        picker: 'role',
      }),
    ),
  /** The total is capped here. */
  maxPriority: z.int().check(
    z.minimum(1),
    z.maximum(10_000),
    fieldInfo({
      title: 'Highest priority',
      description: 'A player’s total priority never goes above this.',
    }),
  ),
  /** Leaving the queue keeps your place this long. */
  savedPositionMinutes: z.int().check(
    z.minimum(0),
    z.maximum(60),
    fieldInfo({
      title: 'Keep a place for',
      description: 'Someone who leaves the queue gets their place back if they return within this time.',
      unit: 'minutes',
    }),
  ),
  /** A slot is held this long for an admitted player to load in. */
  holdMinutes: z.int().check(
    z.minimum(1),
    z.maximum(15),
    fieldInfo({
      title: 'Time to load in',
      description: 'How long a free slot is held for the next player while their game loads.',
      unit: 'minutes',
    }),
  ),
  /** Close the queue this many minutes before a txAdmin scheduled restart; 0 = don't. */
  closeBeforeRestartMinutes: z.int().check(
    z.minimum(0),
    z.maximum(30),
    fieldInfo({
      title: 'Close before a restart',
      description: 'Stop letting people in this long before a scheduled restart. 0 keeps the queue open.',
      unit: 'minutes',
    }),
  ),
});
export type QueueRules = z.output<typeof queueRulesSchema>;

export const QUEUE_RULE_DEFAULTS: QueueRules = {
  crashPriority: 50,
  crashMinutes: 20,
  rolePriority: {},
  maxPriority: 1000,
  savedPositionMinutes: 5,
  holdMinutes: 3,
  closeBeforeRestartMinutes: 1,
};

export interface Ban {
  id: number;
  accountId: number | null;
  reason: string;
  /** Principal who issued it, e.g. `system:console`. */
  issuedBy: string;
  createdAt: number;
  /** Epoch ms; null = permanent. */
  expiresAt: number | null;
  revokedAt: number | null;
}

export const BAN_REASON_MAX = 255;
