import { z } from 'zod/mini';

/** Who may join: bans and the whitelist (docs/reference/access.md). Pattern: Framework-V `fv-core/src/server/identity/`. */

/** The one record in `access.rules`. */
export const ACCESS_RULES_KEY = 'default';

export const accessRulesSchema = z.object({
  /** Only accounts holding `players.access.server.join` may connect. */
  whitelist: z.boolean(),
});
export type AccessRules = z.output<typeof accessRulesSchema>;

export const ACCESS_RULE_DEFAULTS: AccessRules = { whitelist: false };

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
