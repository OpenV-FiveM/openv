import type {
  AccountAccess,
  ActivityQuery,
  MoneyAdjustment,
  EventSearch,
  AccountCharacter,
  BucketOptions,
  GrantRequest,
  PermissionDecision,
  RbacFailure,
  RoleView,
  ConfigNamespaceDefinition,
  CorrelationId,
  Character,
  DbFailure,
  DoctorReport,
  RoutingFailure,
  LedgerAccount,
  ModuleReversal,
  ModuleTelemetry,
  ModuleTransfer,
  ModuleTransferFailure,
  Result,
  SessionSummary,
  StateFailure,
  TelemetryEventName,
  TelemetryFailure,
  TransferFailure,
  TransferReceipt,
  Vec3,
  ConfigFailure,
} from '@openv/contracts';
import { core } from './core.ts';

/** The kernel's diagnostics. */
export const Diagnostics = {
  /** Runs the doctor checks, as the `doctor` console command does. */
  doctor: (): Promise<DoctorReport> => core().diagnosticsDoctor(),
};

export const Permissions = {
  /** The player's live permissions (roles and overrides); always false for a player without a session. */
  has: (source: number, node: string): Promise<boolean> => core().permHas(source, node),
  /** Roles and overrides for a player (openv-control-plane only; the player's own permissions apply). */
  edit: {
    roles: (source: number): Promise<Result<RoleView[], RbacFailure>> => core().rbacRoles(source),
    account: (source: number, target: string): Promise<Result<AccountAccess, RbacFailure>> =>
      core().rbacAccount(source, target),
    explain: (
      source: number,
      accountId: number,
      node: string,
    ): Promise<Result<PermissionDecision, RbacFailure>> => core().rbacExplain(source, accountId, node),
    setRole: (
      source: number,
      accountId: number,
      role: string,
      member: boolean,
      correlationId: CorrelationId,
    ) => core().rbacSetRole(source, accountId, role, member, correlationId),
    grant: (source: number, request: GrantRequest, correlationId: CorrelationId) =>
      core().rbacGrant(source, request, correlationId),
    revoke: (
      source: number,
      accountId: number,
      pattern: string,
      reason: string,
      correlationId: CorrelationId,
    ) => core().rbacRevoke(source, accountId, pattern, reason, correlationId),
  },
};

/** Money only moves through here. This resource is the actor; mint and sink are refused. */
export const Ledger = {
  transfer: (request: ModuleTransfer): Promise<Result<TransferReceipt, ModuleTransferFailure>> =>
    core().ledgerTransfer(request),
  reverse: (request: ModuleReversal): Promise<Result<TransferReceipt, TransferFailure>> =>
    core().ledgerReverse(request),
  openAccount: (owner: string, kind: string): Promise<Result<LedgerAccount, string>> =>
    core().ledgerOpenAccount(owner, kind),
  accounts: (owner: string): Promise<Result<LedgerAccount[], string>> => core().ledgerAccounts(owner),
  /** Money section (openv-control-plane only; the player's own permissions apply). */
  explore: (source: number, query: { search: string | null; before: number | null }) =>
    core().ledgerExplore(source, query),
  statement: (source: number, query: { accountId: number; before: number | null }) =>
    core().ledgerStatement(source, query),
  adjust: (
    source: number,
    request: { accountId: number; adjustment: MoneyAdjustment; amount: number; reason: string },
  ) => core().ledgerAdjust(source, request),
  undo: (source: number, request: { transactionId: number; reason: string }) =>
    core().ledgerUndo(source, request),
  /** Every treasury account (openv-control-plane only; needs `economy.ledger.taxes.publish`). */
  treasuries: (source: number) => core().ledgerTreasuries(source),
};

export const Config = {
  /**
   * Registers a namespace this resource owns (declared with `defineConfigNamespace`); await it before reading.
   * `onChange` gets every published value (defaults included) now and after each publish or rollback.
   */
  register<T>(
    def: ConfigNamespaceDefinition<T>,
    onChange?: (values: Map<string, T>) => void,
  ): Promise<Result<true, 'unknown_namespace' | 'not_owner' | ConfigFailure>> {
    return core().configRegister(
      def.namespace,
      onChange ? (values) => onChange(new Map(values as [string, T][])) : null,
    );
  },
  /** Published values with defaults merged in. */
  published<T = unknown>(namespace: string): Result<Map<string, T>, ConfigFailure> {
    const values = core().configPublished(namespace);
    return values.ok ? { ok: true, value: new Map(values.value as [string, T][]) } : values;
  },
  /** Editing records for a player, with that player's permissions. Only openv-control-plane may call these. */
  edit: {
    namespaces: (source: number) => core().configEditable(source),
    state: (source: number, namespace: string, key: string) => core().configState(source, namespace, key),
    draft: (source: number, namespace: string, key: string, value: unknown, correlationId: CorrelationId) =>
      core().configDraft(source, namespace, key, value, correlationId),
    diff: (source: number, namespace: string, key: string) => core().configDiff(source, namespace, key),
    history: (source: number, namespace: string, key: string) => core().configHistory(source, namespace, key),
    publish: (source: number, namespace: string, key: string, reason: string, correlationId: CorrelationId) =>
      core().configPublish(source, namespace, key, reason, correlationId),
    /** A change set: these open drafts publish together in one transaction, or none do. */
    publishSet: (
      source: number,
      records: { namespace: string; key: string }[],
      reason: string,
      correlationId: CorrelationId,
    ) => core().configPublishSet(source, records, reason, correlationId),
    rollback: (
      source: number,
      namespace: string,
      key: string,
      version: number,
      reason: string,
      correlationId: CorrelationId,
    ) => core().configRollback(source, namespace, key, version, reason, correlationId),
    discard: (source: number, namespace: string, key: string, correlationId: CorrelationId) =>
      core().configDiscard(source, namespace, key, correlationId),
  },
};

export const Zones = {
  ofPlayer: (source: number): string[] => core().zonesOfPlayer(source),
  contains: (source: number, id: string): boolean => core().zonesContain(source, id),
  at: (point: Vec3, bucket: number): string[] => core().zonesAt(point, bucket),
};

/**
 * Routing buckets (separate worlds). Buckets belong to the resource that made them and are released when it stops;
 * players inside go back to the world (bucket 0) and leftover entities are deleted.
 */
export const Routing = {
  create: (options: BucketOptions = {}): number => core().routingCreate(options),
  /** The bucket with this name, created if there is none (one per apartment, say). */
  named: (name: string, options: BucketOptions = {}): number => core().routingNamed(name, options),
  find: (name: string): number | null => core().routingFind(name),
  bucketOf: (source: number): number => core().routingBucketOf(source),
  movePlayer: (source: number, bucket: number, correlationId?: string): Result<true, RoutingFailure> =>
    core().routingMovePlayer(source, bucket, correlationId ?? null),
  moveEntity: (entity: number, bucket: number): Result<true, RoutingFailure> =>
    core().routingMoveEntity(entity, bucket),
  release: (bucket: number): Result<true, RoutingFailure> => core().routingRelease(bucket),
};

/** Server-only writes; the first resource to write a key owns it. */
export const State = {
  player: (source: number, key: string, value: unknown): Result<true, StateFailure> =>
    core().stateSet({ kind: 'player', source }, key, value),
  entity: (entity: number, key: string, value: unknown): Result<true, StateFailure> =>
    core().stateSet({ kind: 'entity', entity }, key, value),
  global: (key: string, value: unknown): Result<true, StateFailure> =>
    core().stateSet({ kind: 'global' }, key, value),
};

export const Telemetry = {
  /** The name must be in TELEMETRY_EVENTS; its stream comes from the contract. */
  record: (name: TelemetryEventName, input: ModuleTelemetry = {}): Result<true, TelemetryFailure> =>
    core().telemetryRecord(name, input),
  /** A player's activity for the Control Plane (openv-control-plane only; needs `system.players.activity.read`). */
  ofAccount: (source: number, query: ActivityQuery) => core().telemetryOfAccount(source, query),
  /** Search every stored event (openv-control-plane only; needs `system.telemetry.events.read`). */
  search: (source: number, query: EventSearch) => core().telemetrySearch(source, query),
};

/** Live sessions (docs/reference/sdk.md); openv-core is the source of truth. */
export const Sessions = {
  /** Every live session, as the `sessions` console command lists them. */
  list: (): SessionSummary[] => core().sessionsList(),
};

/** Who each player is playing; openv-core is the source of truth. */
export const Characters = {
  /** The spawned character of a player, or null (selecting, or not in play). */
  get: (source: number): Character | null => core().charactersGet(source),
  sourceOf: (stateId: number): number | null => core().charactersSourceOf(stateId),
  online: (): { source: number; character: Character }[] => core().charactersOnline(),
  /** Any live character by state id, online or offline. */
  find: (stateId: number): Promise<Result<Character | null, DbFailure>> => core().charactersFind(stateId),
  /** Every character on an account, deleted ones included. */
  ofAccount: (accountId: number): Promise<Result<AccountCharacter[], DbFailure>> =>
    core().charactersOfAccount(accountId),
};
