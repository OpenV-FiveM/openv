import type { AccountId, CharacterId, CorrelationId, PrincipalId, SessionId } from './ids.ts';
import type {
  LedgerAccount,
  LedgerAccountId,
  LedgerTransactionId,
  TransactionCategory,
  TransferFailure,
  TransferReceipt,
  MoneyAdjustment,
  StatementLine,
} from './ledger.ts';
import type { MinorUnits } from './money.ts';
import type { Result } from './result.ts';
import type { CallResult } from './rpc.ts';
import type { HookFailure } from './hooks.ts';
import type { DoctorReport } from './diagnostics.ts';
import type { SessionSummary } from './session.ts';
import type { AccountAccess, GrantRequest, PermissionDecision, RbacFailure, RoleView } from './rbac.ts';
import type { KeyEdge } from './keybinds.ts';
import type { BucketOptions, RoutingFailure } from './routing.ts';
import type { Vec3 } from './spatial.ts';
import type { StateFailure, StateTarget } from './state.ts';
import type {
  ConfigChange,
  ConfigFailure,
  ConfigRecord,
  ConfigRecordState,
  EditableNamespace,
} from './config.ts';
import type { AccountCharacter, Character } from './characters.ts';
import type { DbFailure, ModuleDbFailure, SqlParam, SqlStatement, SqlStatementResult } from './db.ts';
import type { ActivityEvent, ActivityQuery, EventSearch, LogLevel, TelemetryEventName } from './telemetry.ts';

/**
 * The kernel export surface behind @openv/sdk-server and @openv/sdk-client (docs/reference/sdk.md). Only plain data
 * and functions cross a resource boundary, so these types carry no schemas: modules pass names, and openv-core
 * validates with its own copy of @openv/contracts. `openv-core` adds the calling resource as the first argument.
 */

/** What a module's handler sends back across the boundary; a thrown error would lose its message. */
export type HandlerOutcome = { ok: true; value: unknown } | { ok: false };

/** A handler's context as plain data; the SDK adds `startTimedAction` / `completeTimedAction`. */
export interface HandlerContext {
  source: number;
  sessionId: SessionId;
  accountId: AccountId;
  characterId: CharacterId | null;
  principal: PrincipalId;
  correlationId: CorrelationId;
  name: string;
}

export type RegisterFailure = 'unknown_name' | 'wrong_kind';

export interface ModuleTransfer {
  from: LedgerAccountId;
  to: LedgerAccountId;
  gross: MinorUnits;
  category: TransactionCategory;
  memo?: string;
  /** Pass the same key when retrying one intent; omitted, the kernel generates one. */
  idempotencyKey?: string;
  /** Ties the transfer to the call that caused it (e.g. `ctx.correlationId`); omitted, the kernel generates one. */
  correlationId?: CorrelationId;
}

export interface ModuleReversal {
  transactionId: LedgerTransactionId;
  memo: string;
  idempotencyKey?: string;
  correlationId?: CorrelationId;
}

/** Module calls may not mint or sink money (docs/reference/sdk.md). */
export type ModuleTransferFailure = TransferFailure | 'forbidden_category';

export interface ModuleTelemetry {
  subject?: string | null;
  sessionId?: SessionId | null;
  correlationId?: CorrelationId;
  data?: Record<string, unknown> | null;
}

export type TelemetryFailure = 'unknown_name';

export interface KernelServerExports {
  rpcRegister(
    name: string,
    handler: (input: unknown, ctx: HandlerContext) => Promise<HandlerOutcome>,
  ): Result<true, RegisterFailure>;
  rpcOn(
    name: string,
    handler: (payload: unknown, ctx: HandlerContext) => Promise<HandlerOutcome>,
  ): Result<true, RegisterFailure>;
  rpcCall(name: string, source: number, input: unknown): Promise<CallResult>;
  rpcEmit(name: string, source: number, payload: unknown): Result<true, RegisterFailure | 'no_session'>;
  rpcStartTimedAction(sessionId: SessionId, key: string, durationMs: number): void;
  rpcCompleteTimedAction(sessionId: SessionId, key: string): Result<true, 'not_started' | 'too_early'>;
  permHas(source: number, node: string): Promise<boolean>;
  /** Runs the doctor checks (docs/reference/commands.md `doctor`). */
  diagnosticsDoctor(): Promise<DoctorReport>;
  /** Every live session, as the `sessions` console command lists them. */
  sessionsList(): SessionSummary[];
  // Config records for a player (openv-control-plane only; the player's own permissions apply).
  configEditable(source: number): Promise<Result<EditableNamespace[], ConfigFailure>>;
  configState(
    source: number,
    namespace: string,
    key: string,
  ): Promise<Result<ConfigRecordState, ConfigFailure>>;
  /** Saves `value` (the whole value, not a patch) as the key's draft. */
  configDraft(
    source: number,
    namespace: string,
    key: string,
    value: unknown,
    correlationId: CorrelationId,
  ): Promise<Result<{ version: number; changes: ConfigChange[] }, ConfigFailure>>;
  configDiff(source: number, namespace: string, key: string): Promise<Result<ConfigChange[], ConfigFailure>>;
  configHistory(
    source: number,
    namespace: string,
    key: string,
  ): Promise<Result<ConfigRecord[], ConfigFailure>>;
  configPublish(
    source: number,
    namespace: string,
    key: string,
    reason: string,
    correlationId: CorrelationId,
  ): Promise<Result<{ version: number; changes: ConfigChange[] }, ConfigFailure>>;
  configPublishSet(
    source: number,
    records: { namespace: string; key: string }[],
    reason: string,
    correlationId: CorrelationId,
  ): Promise<
    Result<{ namespace: string; key: string; version: number; changes: ConfigChange[] }[], ConfigFailure>
  >;
  configRollback(
    source: number,
    namespace: string,
    key: string,
    version: number,
    reason: string,
    correlationId: CorrelationId,
  ): Promise<Result<{ version: number; changes: ConfigChange[] }, ConfigFailure>>;
  configDiscard(
    source: number,
    namespace: string,
    key: string,
    correlationId: CorrelationId,
  ): Promise<Result<true, ConfigFailure>>;
  // Roles and overrides for a player (openv-control-plane only; the player's own permissions apply).
  rbacRoles(source: number): Promise<Result<RoleView[], RbacFailure>>;
  /** Search every stored event (openv-control-plane only; needs `system.telemetry.events.read`). */
  telemetrySearch(
    source: number,
    query: EventSearch,
  ): Promise<Result<{ events: ActivityEvent[]; more: boolean }, 'forbidden' | DbFailure>>;
  /** A player's activity: events they caused or that happened to them or their characters (openv-control-plane only). */
  telemetryOfAccount(
    source: number,
    query: ActivityQuery,
  ): Promise<Result<{ events: ActivityEvent[]; more: boolean }, 'forbidden' | DbFailure>>;
  /** `target` is a server id or `account:<id>`. */
  rbacAccount(source: number, target: string): Promise<Result<AccountAccess, RbacFailure>>;
  rbacExplain(
    source: number,
    accountId: number,
    node: string,
  ): Promise<Result<PermissionDecision, RbacFailure>>;
  rbacSetRole(
    source: number,
    accountId: number,
    role: string,
    member: boolean,
    correlationId: CorrelationId,
  ): Promise<Result<true, RbacFailure>>;
  rbacGrant(
    source: number,
    request: GrantRequest,
    correlationId: CorrelationId,
  ): Promise<Result<true, RbacFailure>>;
  rbacRevoke(
    source: number,
    accountId: number,
    pattern: string,
    reason: string,
    correlationId: CorrelationId,
  ): Promise<Result<true, RbacFailure>>;
  ledgerTransfer(request: ModuleTransfer): Promise<Result<TransferReceipt, ModuleTransferFailure>>;
  ledgerReverse(request: ModuleReversal): Promise<Result<TransferReceipt, TransferFailure>>;
  ledgerOpenAccount(owner: string, kind: string): Promise<Result<LedgerAccount, string>>;
  ledgerAccounts(owner: string): Promise<Result<LedgerAccount[], string>>;
  /** Money section (openv-control-plane only): accounts, newest first; needs `economy.ledger.accounts.read`. */
  ledgerExplore(
    source: number,
    query: { search: string | null; before: number | null },
  ): Promise<Result<{ accounts: LedgerAccount[]; more: boolean }, 'forbidden' | DbFailure>>;
  /** One account and its statement; needs `economy.ledger.accounts.read`. */
  ledgerStatement(
    source: number,
    query: { accountId: number; before: number | null },
  ): Promise<
    Result<
      { account: LedgerAccount; lines: StatementLine[]; more: boolean },
      'forbidden' | 'not_found' | DbFailure
    >
  >;
  /** Add, remove or set an account's money as the player; needs `economy.ledger.money.adjust`. */
  ledgerAdjust(
    source: number,
    request: { accountId: number; adjustment: MoneyAdjustment; amount: number; reason: string },
  ): Promise<
    Result<
      { transactionId: number; balance: number },
      'forbidden' | 'not_found' | 'unchanged' | TransferFailure
    >
  >;
  /** Undo a payment as the player; needs `economy.ledger.transactions.reverse`. */
  ledgerUndo(
    source: number,
    request: { transactionId: number; reason: string },
  ): Promise<Result<{ transactionId: number; balance: number }, 'forbidden' | TransferFailure>>;
  /** Every treasury account, for the Control Plane's tax rules (openv-control-plane only; needs the tax rules node). */
  ledgerTreasuries(source: number): Promise<Result<{ id: number; owner: string }[], 'forbidden' | DbFailure>>;
  /** Published values (defaults merged) as `[key, value]` pairs. */
  configPublished(namespace: string): Result<[string, unknown][], ConfigFailure>;
  /** Sent once per resource instance by the SDK, so a restart releases the previous instance's registrations. */
  sdkHello(instance: string): void;
  /** Registers a namespace this resource owns (declared in contracts); `onChange` gets every published value. */
  configRegister(
    namespace: string,
    onChange: ((values: [string, unknown][]) => void) | null,
  ): Promise<Result<true, 'unknown_namespace' | 'not_owner' | ConfigFailure>>;
  zonesOfPlayer(source: number): string[];
  zonesContain(source: number, id: string): boolean;
  zonesAt(point: Vec3, bucket: number): string[];
  hookAdd(
    name: string,
    handler: (...args: unknown[]) => Promise<HandlerOutcome>,
    priority: number,
  ): Result<number, 'unknown_name'>;
  hookRemove(id: number): boolean;
  hookRun(name: string, args: unknown[]): Promise<Result<true, HookFailure>>;
  hookCollect(name: string, args: unknown[]): Promise<Result<unknown[], HookFailure>>;
  routingCreate(options: BucketOptions): number;
  routingNamed(name: string, options: BucketOptions): number;
  routingFind(name: string): number | null;
  routingBucketOf(source: number): number;
  routingMovePlayer(
    source: number,
    bucket: number,
    correlationId: string | null,
  ): Result<true, RoutingFailure>;
  routingMoveEntity(entity: number, bucket: number): Result<true, RoutingFailure>;
  routingRelease(bucket: number): Result<true, RoutingFailure>;
  stateSet(target: StateTarget, key: string, value: unknown): Result<true, StateFailure>;
  telemetryRecord(name: TelemetryEventName, input: ModuleTelemetry): Result<true, TelemetryFailure>;
  logWrite(level: LogLevel, scope: string, message: string, fields: Record<string, unknown> | null): void;
  /** The character a player is playing (spawned), or null. */
  charactersGet(source: number): Character | null;
  /** The server id playing a state id, or null. */
  charactersSourceOf(stateId: number): number | null;
  charactersOnline(): { source: number; character: Character }[];
  /** Any live character by state id, online or not. */
  charactersFind(stateId: number): Promise<Result<Character | null, DbFailure>>;
  /** Every character on an account, deleted ones included (as the `characters <account id>` command). */
  charactersOfAccount(accountId: number): Promise<Result<AccountCharacter[], DbFailure>>;
  /** Applies this resource's pending migrations; resolves to the files newly applied. */
  dbMigrate(): Promise<Result<string[], ModuleDbFailure>>;
  dbQuery(
    sql: string,
    params: SqlParam[],
    correlationId: string | null,
  ): Promise<Result<Record<string, unknown>[], ModuleDbFailure>>;
  dbSingle(
    sql: string,
    params: SqlParam[],
    correlationId: string | null,
  ): Promise<Result<Record<string, unknown> | null, ModuleDbFailure>>;
  dbScalar(
    sql: string,
    params: SqlParam[],
    correlationId: string | null,
  ): Promise<Result<unknown, ModuleDbFailure>>;
  dbInsert(
    sql: string,
    params: SqlParam[],
    correlationId: string | null,
  ): Promise<Result<number, ModuleDbFailure>>;
  dbUpdate(
    sql: string,
    params: SqlParam[],
    correlationId: string | null,
  ): Promise<Result<number, ModuleDbFailure>>;
  dbTransaction(
    statements: SqlStatement[],
    correlationId: string | null,
  ): Promise<Result<SqlStatementResult[], ModuleDbFailure>>;
}

export interface KernelClientExports {
  /** Sent once per resource instance by the SDK, so a restart releases the previous instance's registrations. */
  sdkHello(instance: string): void;
  rpcCall(name: string, input: unknown): Promise<CallResult>;
  rpcEmit(name: string, payload: unknown): Result<true, RegisterFailure>;
  rpcRegister(
    name: string,
    handler: (input: unknown) => Promise<HandlerOutcome>,
  ): Result<true, RegisterFailure>;
  rpcOn(name: string, handler: (payload: unknown) => Promise<HandlerOutcome>): Result<true, RegisterFailure>;
  zonesInside(): string[];
  zonesContain(id: string): boolean;
  /** Claims a declared keybind for this resource (its handlers replace any it had). */
  keybindAdd(id: string, down: (() => void) | null, up: (() => void) | null): Result<true, 'unknown_name'>;
  /** Listens to a declared keybind another resource added, e.g. the global `cancel_action`. */
  keybindOn(id: string, edge: KeyEdge, handler: () => void): Result<true, 'unknown_name'>;
  /** No ids: every bind; ids: exactly those (replacing the previous list). */
  keybindsDisable(ids: string[] | null): void;
  keybindsEnable(): void;
  /** The key the player has bound, as text for prompts ("Press G"), or null. */
  keybindKey(id: string): string | null;
  /** Character select: the card the player has highlighted (a client-side hint only), or null. */
  characterFocus(id: number | null): void;
  /** Listens to `characterFocus`; called at once with the current card. Released with the resource. */
  characterOnFocus(handler: (id: number | null) => void): void;
}

/** Every export name, for the install loop and docs:check. */
export const KERNEL_SERVER_EXPORTS = [
  'rpcRegister',
  'rpcOn',
  'rpcCall',
  'rpcEmit',
  'rpcStartTimedAction',
  'rpcCompleteTimedAction',
  'permHas',
  'diagnosticsDoctor',
  'sessionsList',
  'configEditable',
  'configState',
  'configDraft',
  'configDiff',
  'configHistory',
  'configPublish',
  'configPublishSet',
  'configRollback',
  'configDiscard',
  'rbacRoles',
  'telemetryOfAccount',
  'telemetrySearch',
  'rbacAccount',
  'rbacExplain',
  'rbacSetRole',
  'rbacGrant',
  'rbacRevoke',
  'ledgerTransfer',
  'ledgerReverse',
  'ledgerOpenAccount',
  'ledgerAccounts',
  'ledgerTreasuries',
  'ledgerExplore',
  'ledgerStatement',
  'ledgerAdjust',
  'ledgerUndo',
  'sdkHello',
  'configPublished',
  'configRegister',
  'zonesOfPlayer',
  'zonesContain',
  'zonesAt',
  'hookAdd',
  'hookRemove',
  'hookRun',
  'hookCollect',
  'routingCreate',
  'routingNamed',
  'routingFind',
  'routingBucketOf',
  'routingMovePlayer',
  'routingMoveEntity',
  'routingRelease',
  'stateSet',
  'telemetryRecord',
  'logWrite',
  'charactersGet',
  'charactersSourceOf',
  'charactersOnline',
  'charactersFind',
  'charactersOfAccount',
  'dbMigrate',
  'dbQuery',
  'dbSingle',
  'dbScalar',
  'dbInsert',
  'dbUpdate',
  'dbTransaction',
] as const satisfies readonly (keyof KernelServerExports)[];

export const KERNEL_CLIENT_EXPORTS = [
  'sdkHello',
  'rpcCall',
  'rpcEmit',
  'rpcRegister',
  'rpcOn',
  'zonesInside',
  'zonesContain',
  'keybindAdd',
  'keybindOn',
  'keybindsDisable',
  'keybindsEnable',
  'keybindKey',
  'characterFocus',
  'characterOnFocus',
] as const satisfies readonly (keyof KernelClientExports)[];

/** A resource's principal when it acts through the SDK. */
export const resourcePrincipal = (resource: string): PrincipalId =>
  `resource:${resource
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .slice(0, 64)}`;
