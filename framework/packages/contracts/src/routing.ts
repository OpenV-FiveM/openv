/** Routing buckets (docs/reference/sdk.md#routing). Pattern: Framework-V `fv-core/src/server/routing/`. */

/** Who may create entities in a bucket: `strict` = only the server. */
export const BUCKET_LOCKDOWNS = ['strict', 'relaxed', 'inactive'] as const;
export type BucketLockdown = (typeof BUCKET_LOCKDOWNS)[number];

export interface BucketOptions {
  /** Shown in logs and `buckets`, e.g. `apartment:12`. */
  label?: string;
  /** Default `strict`. */
  lockdown?: BucketLockdown;
  /** Ambient peds and traffic. Default `false`. */
  population?: boolean;
  /** Release the bucket when its last player leaves. Default `false`. */
  autoRelease?: boolean;
}

/** Buckets below this are left to FXServer and txAdmin; 0 is the shared world. */
export const FIRST_MANAGED_BUCKET = 1000;

export type RoutingFailure = 'offline' | 'no_entity' | 'unknown_bucket' | 'not_owner';
