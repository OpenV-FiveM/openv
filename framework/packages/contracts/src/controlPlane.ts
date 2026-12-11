import { z } from 'zod/mini';
import { KERNEL_PERMISSIONS } from './permissions.ts';
import { CONFIG_FAILURES, configKeySchema, configNamespaceSchema } from './config.ts';
import { defineKeybind } from './keybinds.ts';
import {
  PERMISSION_GRANT_PATTERN,
  PERMISSION_NODE_PATTERN,
  RBAC_FAILURES,
  ROLE_NAME_PATTERN,
  type PermissionDefinition,
} from './rbac.ts';
import { defineRpc } from './rpc.ts';
import { SESSION_STATES } from './session.ts';
import { TELEMETRY_EVENTS, TELEMETRY_STREAMS, type TelemetryEventName } from './telemetry.ts';
import { ULID_PATTERN } from './ids.ts';
import { LEDGER_ACCOUNT_KINDS, MONEY_ADJUSTMENTS, TRANSACTION_CATEGORIES } from './ledger.ts';
import { defineView } from './ui.ts';

/**
 * openv-control-plane (docs/03 Part B, docs/reference/control-plane.md): the staff panel over config records and the
 * kernel's operator tools. Every section is hidden unless the viewer holds its node; the server re-checks every call.
 */
export const CONTROL_PLANE_RESOURCE = 'openv-control-plane';

export const CONTROL_PLANE_PERMISSIONS = {
  doctorRead: {
    node: 'system.diagnostics.doctor.read',
    label: 'See server health',
    description: 'Open the Doctor section: what is working on the server and how to fix what isn’t.',
    riskTier: 'low',
  },
  rolesRead: {
    node: 'system.rbac.roles.read',
    label: 'See roles and permissions',
    description:
      'Open the Roles section and look up anyone’s roles and personal permissions. Changing them needs more.',
    riskTier: 'low',
  },
  activityRead: {
    node: 'system.players.activity.read',
    label: 'See player activity',
    description:
      'Open the Activity tab on a player’s page: when they joined and left, what they did and what staff did to them.',
    riskTier: 'low',
  },
  moneyRead: {
    node: 'economy.ledger.accounts.read',
    label: 'See bank accounts',
    description: 'Open the Money section: every account’s balance and its full history of payments.',
    riskTier: 'low',
  },
  moneyAdjust: {
    node: 'economy.ledger.money.adjust',
    label: 'Add or remove money',
    description: 'Give money to an account or take it away. Every change needs a reason and is logged.',
    riskTier: 'critical',
  },
  moneyUndo: {
    node: 'economy.ledger.transactions.reverse',
    label: 'Undo payments',
    description: 'Undo a payment: the money goes back exactly as it came, tax included. Needs a reason.',
    riskTier: 'critical',
  },
  logsRead: {
    node: 'system.telemetry.events.read',
    label: 'See server logs',
    description:
      'Open the Logs section: search everything the server recorded, and watch security events as they happen.',
    riskTier: 'low',
  },
  sessionsRead: {
    node: 'system.players.sessions.read',
    label: 'See who is online',
    description:
      "Open the Players section: who is online, each player's characters and how long they have played.",
    riskTier: 'low',
  },
} as const satisfies Record<string, PermissionDefinition>;

/**
 * Sections in nav order, each with the node that shows it. Config has none: it shows when the viewer may edit at least
 * one namespace, and lists only those (each namespace declares its own node).
 */
export const CONTROL_PLANE_SECTIONS = {
  doctor: { label: 'Doctor', node: CONTROL_PLANE_PERMISSIONS.doctorRead.node },
  players: { label: 'Players', node: CONTROL_PLANE_PERMISSIONS.sessionsRead.node },
  logs: { label: 'Logs', node: CONTROL_PLANE_PERMISSIONS.logsRead.node },
  money: { label: 'Money', node: CONTROL_PLANE_PERMISSIONS.moneyRead.node },
  roles: { label: 'Roles', node: CONTROL_PLANE_PERMISSIONS.rolesRead.node },
  config: { label: 'Config', node: null },
} as const;
export type ControlPlaneSection = keyof typeof CONTROL_PLANE_SECTIONS;

/** Buttons inside sections, each shown only to holders of its node (the server checks it again on every call). */
export const CONTROL_PLANE_ACTIONS = {
  moneyAdjust: CONTROL_PLANE_PERMISSIONS.moneyAdjust.node,
  moneyUndo: CONTROL_PLANE_PERMISSIONS.moneyUndo.node,
} as const;
export type ControlPlaneAction = keyof typeof CONTROL_PLANE_ACTIONS;
const ACTION_IDS = Object.keys(CONTROL_PLANE_ACTIONS) as [ControlPlaneAction, ...ControlPlaneAction[]];
const SECTION_IDS = Object.keys(CONTROL_PLANE_SECTIONS) as [ControlPlaneSection, ...ControlPlaneSection[]];

const ledgerAccountSchema = z.object({
  id: z.number(),
  owner: z.string(),
  kind: z.enum(LEDGER_ACCOUNT_KINDS),
  currency: z.string(),
  balance: z.number(),
  overdraftLimit: z.number(),
  frozen: z.boolean(),
});
/** What a money change posted: the transaction and the account's balance after it. */
const moneyOutcome = z.union([
  z.object({ ok: z.literal(true), value: z.object({ transactionId: z.number(), balance: z.number() }) }),
  z.object({ ok: z.literal(false), reason: z.string(), message: z.optional(z.string()) }),
]);

/** A page of stored events, newest first, for Activity and Logs. */
const eventPageSchema = z.union([
  z.object({
    ok: z.literal(true),
    value: z.object({
      events: z.array(
        z.object({
          id: z.number(),
          stream: z.enum(TELEMETRY_STREAMS),
          name: z.string(),
          correlationId: z.string(),
          actor: z.nullable(z.string()),
          subject: z.nullable(z.string()),
          data: z.nullable(z.string()),
          at: z.number(),
        }),
      ),
      more: z.boolean(),
    }),
  }),
  z.object({ ok: z.literal(false), reason: z.string() }),
]);

/** A row of the Players section: a live session and the character it plays, if any. */
export const playerRowSchema = z.object({
  source: z.number(),
  sessionId: z.string(),
  accountId: z.number(),
  name: z.string(),
  state: z.enum(SESSION_STATES),
  startedAt: z.number(),
  correlationId: z.string(),
  character: z.nullable(z.object({ id: z.number(), stateId: z.number(), name: z.string() })),
});
export type PlayerRow = z.output<typeof playerRowSchema>;

const accountCharacterSchema = z.object({
  id: z.number(),
  stateId: z.number(),
  firstName: z.string(),
  lastName: z.string(),
  dob: z.string(),
  gender: z.string(),
  lastPlayedAt: z.nullable(z.number()),
  deletedAt: z.nullable(z.number()),
});

const doctorStatus = z.enum(['PASS', 'WARN', 'FAIL']);
export const doctorReportSchema = z.object({
  generatedAt: z.number(),
  status: doctorStatus,
  checks: z.array(
    z.object({
      id: z.string(),
      area: z.string(),
      status: doctorStatus,
      message: z.string(),
      fix: z.optional(z.string()),
    }),
  ),
});

const configFailed = z.object({
  ok: z.literal(false),
  reason: z.enum(CONFIG_FAILURES),
  message: z.optional(z.string()),
});
const configOutcome = <T extends z.ZodMiniType>(value: T) =>
  z.union([z.object({ ok: z.literal(true), value }), configFailed]);

const recordRef = { namespace: configNamespaceSchema, key: configKeySchema };

const rbacOutcome = <T extends z.ZodMiniType>(value: T) =>
  z.union([
    z.object({ ok: z.literal(true), value }),
    z.object({ ok: z.literal(false), reason: z.enum(RBAC_FAILURES) }),
  ]);
const accountIdSchema = z.int().check(z.gte(1));
const grantSchema = z.object({ pattern: z.string(), effect: z.enum(['allow', 'deny']) });
const roleViewSchema = z.object({
  name: z.string(),
  label: z.string(),
  parent: z.nullable(z.string()),
  grants: z.array(grantSchema),
});
const accountAccessSchema = z.object({
  accountId: z.number(),
  name: z.nullable(z.string()),
  roles: z.array(z.string()),
  overrides: z.array(
    z.object({
      pattern: z.string(),
      effect: z.enum(['allow', 'deny']),
      expiresAt: z.nullable(z.number()),
      grantedBy: z.string(),
      reason: z.string(),
    }),
  ),
});
const decisionSchema = z.object({
  allowed: z.boolean(),
  source: z.enum(['console', 'personal_deny', 'personal_allow', 'role_deny', 'role_allow', 'default_deny']),
  matched: z.nullable(z.string()),
});
const ROLE_READ = CONTROL_PLANE_PERMISSIONS.rolesRead.node;
const reasonSchema = z.string().check(z.trim(), z.minLength(1), z.maxLength(200));
const changeSchema = z.object({ path: z.string(), before: z.unknown(), after: z.unknown() });
const changedSchema = z.object({ version: z.number(), changes: z.array(changeSchema) });

export const configRecordViewSchema = z.object({
  live: z.unknown(),
  publishedVersion: z.nullable(z.number()),
  draft: z.unknown(),
  draftVersion: z.nullable(z.number()),
  changes: z.array(changeSchema),
  history: z.array(
    z.object({
      version: z.number(),
      status: z.enum(['draft', 'published', 'superseded', 'discarded']),
      author: z.string(),
      reason: z.nullable(z.string()),
      createdAt: z.number(),
      publishedAt: z.nullable(z.number()),
    }),
  ),
});

const EDIT = { perSecond: 2, burst: 5 };
/** The most drafts one change set publishes. */
export const CONFIG_SET_MAX = 20;

export const CONTROL_PLANE_RPCS = {
  /** The sections this player may see (empty: no access) and who they are. */
  sections: defineRpc('controlPlane:sections', {
    input: z.optional(z.null()),
    output: z.object({
      sections: z.array(z.enum(SECTION_IDS)),
      actions: z.array(z.enum(ACTION_IDS)),
      viewer: z.string(),
    }),
    rateLimit: { perSecond: 2, burst: 4 },
  }),
  /** Every live session with its character, for the Players section. */
  sessions: defineRpc('controlPlane:sessions', {
    input: z.optional(z.null()),
    output: z.array(playerRowSchema),
    permission: CONTROL_PLANE_PERMISSIONS.sessionsRead.node,
    rateLimit: { perSecond: 1, burst: 3 },
  }),
  /** Roles section (docs/reference/control-plane.md): reads need `system.rbac.roles.read`; changes are checked by the
   *  kernel against the player's own permissions, as the `role` / `perm` console commands are. */
  roles: defineRpc('controlPlane:roles', {
    input: z.optional(z.null()),
    output: rbacOutcome(z.array(roleViewSchema)),
    permission: ROLE_READ,
    rateLimit: { perSecond: 1, burst: 3 },
  }),
  /** `target` is a server id or `account:<id>`, as in the console. */
  access: defineRpc('controlPlane:access', {
    input: z.object({ target: z.string().check(z.regex(/^(\d{1,10}|account:\d{1,18})$/)) }),
    output: rbacOutcome(accountAccessSchema),
    permission: ROLE_READ,
    rateLimit: { perSecond: 2, burst: 4 },
  }),
  permCheck: defineRpc('controlPlane:permCheck', {
    input: z.object({ accountId: accountIdSchema, node: z.string().check(z.regex(PERMISSION_NODE_PATTERN)) }),
    output: rbacOutcome(decisionSchema),
    permission: ROLE_READ,
    rateLimit: { perSecond: 2, burst: 5 },
  }),
  roleSet: defineRpc('controlPlane:roleSet', {
    input: z.object({
      accountId: accountIdSchema,
      role: z.string().check(z.regex(ROLE_NAME_PATTERN)),
      member: z.boolean(),
    }),
    output: rbacOutcome(z.literal(true)),
    permission: ROLE_READ,
    rateLimit: EDIT,
  }),
  permGrant: defineRpc('controlPlane:permGrant', {
    input: z.object({
      accountId: accountIdSchema,
      pattern: z.string().check(z.regex(PERMISSION_GRANT_PATTERN)),
      effect: z.enum(['allow', 'deny']),
      durationMs: z.nullable(z.int().check(z.gte(60_000), z.lte(366 * 86_400_000))),
      reason: reasonSchema,
    }),
    output: rbacOutcome(z.literal(true)),
    permission: ROLE_READ,
    rateLimit: EDIT,
  }),
  permRevoke: defineRpc('controlPlane:permRevoke', {
    input: z.object({
      accountId: accountIdSchema,
      pattern: z.string().check(z.regex(PERMISSION_GRANT_PATTERN)),
      reason: reasonSchema,
    }),
    output: rbacOutcome(z.literal(true)),
    permission: ROLE_READ,
    rateLimit: EDIT,
  }),
  /** A player page's Overview: every character on the account. */
  characters: defineRpc('controlPlane:characters', {
    input: z.object({ accountId: z.int().check(z.gte(1)) }),
    output: z.union([
      z.object({ ok: z.literal(true), value: z.array(accountCharacterSchema) }),
      z.object({ ok: z.literal(false), reason: z.string() }),
    ]),
    permission: CONTROL_PLANE_PERMISSIONS.sessionsRead.node,
    rateLimit: { perSecond: 2, burst: 4 },
  }),
  /** Treasury accounts a tax rule can pay into. */
  treasuries: defineRpc('controlPlane:treasuries', {
    input: z.optional(z.null()),
    output: z.union([
      z.object({
        ok: z.literal(true),
        value: z.array(z.object({ id: z.number(), owner: z.string() })),
      }),
      z.object({ ok: z.literal(false), reason: z.string() }),
    ]),
    permission: KERNEL_PERMISSIONS.ledgerTaxesPublish.node,
    rateLimit: { perSecond: 2, burst: 4 },
  }),
  /** A player page's Activity: their events, newest first, 50 at a time. */
  /** Money section: accounts, newest first, 50 at a time. `search`: an account number, an owner (`character:4`) or a kind. */
  moneyAccounts: defineRpc('controlPlane:moneyAccounts', {
    input: z.object({
      search: z.nullable(
        z.string().check(z.regex(/^([0-9]{1,18}|[a-z]+:[A-Za-z0-9_-]{1,64}|[a-z_]{3,16})$/)),
      ),
      before: z.nullable(z.int().check(z.gte(1))),
    }),
    output: z.union([
      z.object({
        ok: z.literal(true),
        value: z.object({ accounts: z.array(ledgerAccountSchema), more: z.boolean() }),
      }),
      z.object({ ok: z.literal(false), reason: z.string() }),
    ]),
    permission: CONTROL_PLANE_PERMISSIONS.moneyRead.node,
    rateLimit: { perSecond: 2, burst: 6 },
  }),
  /** One account and its statement, newest first, 50 lines at a time (`before` an entry id). */
  moneyStatement: defineRpc('controlPlane:moneyStatement', {
    input: z.object({ accountId: z.int().check(z.gte(1)), before: z.nullable(z.int().check(z.gte(1))) }),
    output: z.union([
      z.object({
        ok: z.literal(true),
        value: z.object({
          account: ledgerAccountSchema,
          lines: z.array(
            z.object({
              entryId: z.number(),
              transactionId: z.number(),
              category: z.enum(TRANSACTION_CATEGORIES),
              delta: z.number(),
              balanceAfter: z.number(),
              gross: z.number(),
              tax: z.number(),
              taxRuleId: z.nullable(z.string()),
              memo: z.nullable(z.string()),
              actor: z.string(),
              correlationId: z.string(),
              reverses: z.nullable(z.number()),
              reversedBy: z.nullable(z.number()),
              others: z.array(
                z.object({ accountId: z.number(), owner: z.string(), kind: z.string(), delta: z.number() }),
              ),
              at: z.number(),
            }),
          ),
          more: z.boolean(),
        }),
      }),
      z.object({ ok: z.literal(false), reason: z.string() }),
    ]),
    permission: CONTROL_PLANE_PERMISSIONS.moneyRead.node,
    rateLimit: { perSecond: 2, burst: 6 },
  }),
  /** Add, remove or set an account's money; `amount` in cents. The kernel posts mint.admin / sink.admin. */
  moneyAdjust: defineRpc('controlPlane:moneyAdjust', {
    input: z.object({
      accountId: z.int().check(z.gte(1)),
      adjustment: z.enum(MONEY_ADJUSTMENTS),
      amount: z.int().check(z.gte(0), z.lte(Number.MAX_SAFE_INTEGER)),
      reason: z.string().check(z.minLength(3), z.maxLength(200)),
    }),
    output: moneyOutcome,
    permission: CONTROL_PLANE_PERMISSIONS.moneyAdjust.node,
    rateLimit: { perSecond: 1, burst: 3 },
  }),
  /** Undo a payment (a reversal transaction). */
  moneyUndo: defineRpc('controlPlane:moneyUndo', {
    input: z.object({
      transactionId: z.int().check(z.gte(1)),
      reason: z.string().check(z.minLength(3), z.maxLength(200)),
    }),
    output: moneyOutcome,
    permission: CONTROL_PLANE_PERMISSIONS.moneyUndo.node,
    rateLimit: { perSecond: 1, burst: 3 },
  }),
  events: defineRpc('controlPlane:events', {
    input: z.object({
      stream: z.nullable(z.enum(TELEMETRY_STREAMS)),
      name: z.nullable(
        z.enum(Object.keys(TELEMETRY_EVENTS) as [TelemetryEventName, ...TelemetryEventName[]]),
      ),
      correlationId: z.nullable(z.string().check(z.regex(ULID_PATTERN))),
      who: z.nullable(z.string().check(z.regex(/^(account|character):\d{1,18}$/))),
      before: z.nullable(z.int().check(z.gte(1))),
      after: z.nullable(z.int().check(z.gte(0))),
    }),
    output: eventPageSchema,
    permission: CONTROL_PLANE_PERMISSIONS.logsRead.node,
    rateLimit: { perSecond: 2, burst: 6 },
  }),
  activity: defineRpc('controlPlane:activity', {
    input: z.object({
      accountId: z.int().check(z.gte(1)),
      before: z.nullable(z.int().check(z.gte(1))),
      stream: z.nullable(z.enum(TELEMETRY_STREAMS)),
    }),
    output: eventPageSchema,
    permission: CONTROL_PLANE_PERMISSIONS.activityRead.node,
    rateLimit: { perSecond: 2, burst: 4 },
  }),
  /** Runs the doctor checks. */
  doctor: defineRpc('controlPlane:doctor', {
    input: z.optional(z.null()),
    output: doctorReportSchema,
    permission: CONTROL_PLANE_PERMISSIONS.doctorRead.node,
    rateLimit: { perSecond: 1, burst: 2 },
  }),
  /** The namespaces this player may edit: JSON Schema for the form and every key. */
  configNamespaces: defineRpc('controlPlane:configNamespaces', {
    input: z.optional(z.null()),
    output: configOutcome(
      z.array(
        z.object({
          namespace: z.string(),
          info: z.nullable(z.object({ group: z.string(), label: z.string(), description: z.string() })),
          jsonSchema: z.unknown(),
          keys: z.array(
            z.object({
              key: z.string(),
              publishedVersion: z.nullable(z.number()),
              hasDefault: z.boolean(),
              draftVersion: z.nullable(z.number()),
            }),
          ),
        }),
      ),
    ),
    rateLimit: EDIT,
  }),
  /** One key: live value, open draft, its diff and the version history. */
  configRecord: defineRpc('controlPlane:configRecord', {
    input: z.object(recordRef),
    output: configOutcome(configRecordViewSchema),
    rateLimit: EDIT,
  }),
  /** Saves the whole value as the key's draft (checked against the schema). */
  configDraft: defineRpc('controlPlane:configDraft', {
    input: z.object({ ...recordRef, value: z.unknown() }),
    output: configOutcome(changedSchema),
    rateLimit: EDIT,
  }),
  configPublish: defineRpc('controlPlane:configPublish', {
    input: z.object({ ...recordRef, reason: reasonSchema }),
    output: configOutcome(changedSchema),
    rateLimit: EDIT,
  }),
  /** A change set: several open drafts published together in one transaction, or none of them. */
  configPublishSet: defineRpc('controlPlane:configPublishSet', {
    input: z.object({
      records: z.array(z.object(recordRef)).check(z.minLength(2), z.maxLength(CONFIG_SET_MAX)),
      reason: reasonSchema,
    }),
    output: configOutcome(
      z.array(z.object({ ...recordRef, version: z.number(), changes: z.array(changeSchema) })),
    ),
    rateLimit: EDIT,
  }),
  /** Publishes a new version equal to an earlier one. */
  configRollback: defineRpc('controlPlane:configRollback', {
    input: z.object({ ...recordRef, version: z.number().check(z.int(), z.positive()), reason: reasonSchema }),
    output: configOutcome(changedSchema),
    rateLimit: EDIT,
  }),
  configDiscard: defineRpc('controlPlane:configDiscard', {
    input: z.object(recordRef),
    output: configOutcome(z.literal(true)),
    rateLimit: EDIT,
  }),
} as const;

/** Sandbox's `admin_menu` bind (Home). */
export const CONTROL_PLANE_KEYBINDS = {
  open: defineKeybind('admin_menu', {
    key: 'home',
    pad: 'keyboard',
    description: 'Staff: open the Control Plane',
  }),
  /** Zone builder, while moving in the world (docs/reference/control-plane.md). */
  builderPlace: defineKeybind('builder_place', {
    key: 'e',
    pad: 'keyboard',
    description: 'Staff builder: place a point or move the shape here',
  }),
  builderUndo: defineKeybind('builder_undo', {
    key: 'back',
    pad: 'keyboard',
    description: 'Staff builder: remove the last point',
  }),
  builderForm: defineKeybind('builder_form', {
    key: 'tab',
    pad: 'keyboard',
    description: 'Staff builder: back to the form',
  }),
  builderFly: defineKeybind('builder_fly', {
    key: 'g',
    pad: 'keyboard',
    description: 'Staff builder: fly the camera / stop flying',
  }),
  builderHeight: defineKeybind('builder_height', {
    key: 'h',
    pad: 'keyboard',
    description: 'Staff builder: height mode on / off',
  }),
} as const;

export const CONTROL_PLANE_VIEWS = {
  panel: defineView('controlPlane:panel', {
    owner: CONTROL_PLANE_RESOURCE,
    focus: 'cursor+keyboard',
    keepGameInput: false,
    layer: 'panel',
    closable: true,
  }),
} as const;
