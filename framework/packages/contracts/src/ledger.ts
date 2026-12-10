import type { Brand, CorrelationId, PrincipalId, PrincipalType } from './ids.ts';
import type { BasisPoints, CurrencyCode, MinorUnits } from './money.ts';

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

export interface LedgerAccount {
  id: LedgerAccountId;
  owner: PrincipalId;
  kind: LedgerAccountKind;
  currency: CurrencyCode;
  /** Cached balance; always equal to the sum of the account's entries (checked by `openv:ledger-verify`). */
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
  | 'duplicate'
  | 'db_unavailable'
  | 'db_timeout_unknown';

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
