import { z } from 'zod/mini';
import { fieldInfo } from './config.ts';
import {
  PRINCIPAL_TYPE_LABELS,
  PRINCIPAL_TYPES,
  type Brand,
  type CorrelationId,
  type PrincipalId,
  type PrincipalType,
} from './ids.ts';
import { basisPointsSchema, type BasisPoints, type CurrencyCode, type MinorUnits } from './money.ts';

/** `ov_ledger_accounts.id`. */
export type LedgerAccountId = Brand<number, 'LedgerAccountId'>;
/** `ov_ledger_transactions.id`. */
export type LedgerTransactionId = Brand<number, 'LedgerTransactionId'>;

/**
 * Account kinds (docs/02-core-kernel-spec.md §3.1). Cash is an account kind, never an inventory item.
 * `system_mint` may go negative (money enters the economy from it); `system_sink` only grows.
 */
export const LEDGER_ACCOUNT_KINDS = [
  'cash',
  'bank',
  'society',
  'treasury',
  'escrow',
  'system_mint',
  'system_sink',
] as const;
export type LedgerAccountKind = (typeof LEDGER_ACCOUNT_KINDS)[number];

/** What staff see for each kind of account. */
export const LEDGER_ACCOUNT_KIND_LABELS: Record<LedgerAccountKind, string> = {
  cash: 'Cash',
  bank: 'Bank account',
  society: 'Business account',
  treasury: 'Treasury',
  escrow: 'Held money',
  system_mint: 'Money source (staff-created money)',
  system_sink: 'Money drain (removed money)',
};

/** One line of an account's statement (the Control Plane's Money section). */
export interface StatementLine {
  /** Entry id: statements page by it. */
  entryId: number;
  transactionId: number;
  category: TransactionCategory;
  /** Signed: what this account gained or lost. */
  delta: number;
  balanceAfter: number;
  gross: number;
  tax: number;
  taxRuleId: string | null;
  memo: string | null;
  actor: string;
  correlationId: string;
  /** The transaction this one undid, if it is a reversal. */
  reverses: number | null;
  /** The reversal that undid this one, if any. */
  reversedBy: number | null;
  /** The other accounts in the transaction. */
  others: { accountId: number; owner: string; kind: string; delta: number }[];
  at: number;
}

/** How staff change an account's money: add (from the money source), remove (to the drain), or set it to an amount. */
export const MONEY_ADJUSTMENTS = ['add', 'remove', 'set'] as const;
export type MoneyAdjustment = (typeof MONEY_ADJUSTMENTS)[number];

/** Every transaction carries exactly one category. New categories are added here first, with docs. */
export const TRANSACTION_CATEGORIES = [
  'transfer.p2p',
  'purchase.retail',
  'payroll.wage',
  'tax.collected',
  'fee.service',
  'fine.government',
  'mint.admin',
  'sink.admin',
  'reversal',
] as const;
export type TransactionCategory = (typeof TRANSACTION_CATEGORIES)[number];

/** What staff see for each kind of payment. */
export const TRANSACTION_CATEGORY_LABELS: Record<TransactionCategory, string> = {
  'transfer.p2p': 'Payments between players',
  'purchase.retail': 'Shop purchases',
  'payroll.wage': 'Wages',
  'tax.collected': 'Tax payments',
  'fee.service': 'Service fees',
  'fine.government': 'Government fines',
  'mint.admin': 'Money added by staff',
  'sink.admin': 'Money removed by staff',
  reversal: 'Reversed payments',
};

export interface LedgerAccount {
  id: LedgerAccountId;
  owner: PrincipalId;
  kind: LedgerAccountKind;
  currency: CurrencyCode;
  /** Cached balance; always equal to the sum of the account's entries (checked by `ledger verify`). */
  balance: MinorUnits;
  /** How far below zero a non-system account may go. Default 0. */
  overdraftLimit: MinorUnits;
  frozen: boolean;
}

export interface TransferRequest {
  from: LedgerAccountId;
  to: LedgerAccountId;
  /** What the payer pays. Integer > 0. Tax (if any) is taken out of this, never added on top. */
  gross: MinorUnits;
  category: TransactionCategory;
  /** Unique per intent; a retry reuses it, so a transfer can never post twice. Server-generated. */
  idempotencyKey: string;
  correlationId: CorrelationId;
  actor: PrincipalId;
  memo?: string;
  /** Set only on `reversal` transactions: the transaction being reversed. */
  reverses?: LedgerTransactionId;
}

/** One line of a transaction. The deltas of a transaction always sum to zero. */
export interface LedgerEntry {
  account: LedgerAccountId;
  delta: MinorUnits;
  /** The account balance after this entry. */
  balanceAfter: MinorUnits;
}

export interface TransferReceipt {
  transactionId: LedgerTransactionId;
  correlationId: CorrelationId;
  category: TransactionCategory;
  gross: MinorUnits;
  net: MinorUnits;
  tax: MinorUnits;
  /** The tax rule applied, if any. */
  taxRuleId: string | null;
  entries: LedgerEntry[];
}

export type TransferFailure =
  | 'invalid_amount'
  | 'same_account'
  | 'unknown_account'
  | 'currency_mismatch'
  | 'account_frozen'
  | 'insufficient_funds'
  /** A `system_sink` account can never pay: money that leaves the economy does not come back. */
  | 'invalid_direction'
  | 'invalid_reversal'
  /** `mint.admin`, `sink.admin` and `reversal` need a memo saying why. */
  | 'memo_required'
  | 'duplicate'
  | 'db_unavailable'
  | 'db_timeout_unknown'
  | 'db_error';

/**
 * A boundary tax rule (docs/02-core-kernel-spec.md §3.4). Rules are config records; the ledger applies the most
 * specific enabled rule matching (category, payer principal type, payee principal type).
 */
export interface TaxRule {
  id: string;
  category: TransactionCategory;
  payerType?: PrincipalType;
  payeeType?: PrincipalType;
  rateBps: BasisPoints;
  minTax?: MinorUnits;
  maxTax?: MinorUnits;
  /** Treasury account that receives the tax. */
  treasury: LedgerAccountId;
  enabled: boolean;
}

/** The one currency OpenV ships with. */
export const DEFAULT_CURRENCY = 'USD';

/** Created at boot when missing (seed defaults, docs/reference/ledger.md). */
export const SYSTEM_LEDGER_ACCOUNTS = [
  { owner: 'system:mint', kind: 'system_mint' },
  { owner: 'system:sink', kind: 'system_sink' },
  { owner: 'government:state', kind: 'treasury' },
] as const satisfies readonly { owner: PrincipalId; kind: LedgerAccountKind }[];

/** Categories that need a memo saying why (staff actions and corrections). */
export const MEMO_REQUIRED_CATEGORIES: readonly TransactionCategory[] = [
  'mint.admin',
  'sink.admin',
  'reversal',
];

const nonNegativeCents = z.number().check(z.int(), z.minimum(0), z.maximum(Number.MAX_SAFE_INTEGER));

/** Payload of an `economy.taxRules` config record; the record key is the rule id. */
export const taxRulePayloadSchema = z.strictObject({
  category: z.enum(TRANSACTION_CATEGORIES).check(
    fieldInfo({
      title: 'Which payments',
      description: 'The kind of payment this tax is taken from.',
      options: TRANSACTION_CATEGORY_LABELS,
    }),
  ),
  payerType: z.optional(
    z
      .enum(PRINCIPAL_TYPES)
      .check(fieldInfo({ title: 'Only when paid by', options: PRINCIPAL_TYPE_LABELS, empty: 'Anyone' })),
  ),
  payeeType: z.optional(
    z
      .enum(PRINCIPAL_TYPES)
      .check(fieldInfo({ title: 'Only when paid to', options: PRINCIPAL_TYPE_LABELS, empty: 'Anyone' })),
  ),
  rateBps: basisPointsSchema.check(
    fieldInfo({
      title: 'Tax rate',
      description: 'The share of each payment taken as tax. It comes out of the payment, never on top of it.',
      unit: 'percent',
    }),
  ),
  minTax: z.optional(
    nonNegativeCents.check(
      fieldInfo({
        title: 'Smallest tax',
        description: 'Never take less than this.',
        unit: 'money',
        empty: 'No minimum',
      }),
    ),
  ),
  maxTax: z.optional(
    nonNegativeCents.check(
      fieldInfo({
        title: 'Largest tax',
        description: 'Never take more than this.',
        unit: 'money',
        empty: 'No limit',
      }),
    ),
  ),
  treasury: z.number().check(
    z.int(),
    z.minimum(1),
    fieldInfo({
      title: 'Paid into',
      description: 'The treasury that receives the tax.',
      picker: 'treasury',
    }),
  ),
  enabled: z.boolean().check(fieldInfo({ title: 'Switched on' })),
});
export type TaxRulePayload = z.infer<typeof taxRulePayloadSchema>;
