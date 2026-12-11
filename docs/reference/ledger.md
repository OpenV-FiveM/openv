---
title: Ledger Reference
description: Account kinds, transaction categories, failure reasons and the exact tax arithmetic of OpenV's double-entry ledger.
---

# Ledger Reference

> **Status:** Phase 1. Transfers, reversals, system accounts, reconciliation and the `ledger` console command are
> built. Tax rules are `economy.taxRules` config records ([Config Records Reference](/reference/config/)); none ship,
> so no tax applies until an operator publishes one. Other resources use the ledger
> through the SDK in Phase 2. Design: [Core Kernel Specification §3](/02-core-kernel-spec/).

## Money

- Amounts are **integer minor units** (cents), type `MinorUnits`: a safe-integer `number` in JavaScript, `BIGINT` in
  MariaDB. Floats are rejected everywhere.
- Rates are **basis points** (`BasisPoints`, integer 0–10 000; 825 bps = 8.25 %).
- Each account has a three-letter `currency`. All accounts in one transaction must share it. OpenV ships with `USD`.

## Account kinds

| Kind | Meaning | Balance rule |
| :--- | :--- | :--- |
| `cash` | Cash a character carries. **Cash is an account**; the inventory shows it as a `money` item backed by this account (every move is a ledger transfer). | ≥ −`overdraftLimit` (default 0) |
| `bank` | Bank account | ≥ −`overdraftLimit` |
| `society` | Business / organisation account | ≥ −`overdraftLimit` |
| `treasury` | Government treasury; receives taxes | ≥ −`overdraftLimit` |
| `escrow` | Money held pending an outcome | ≥ −`overdraftLimit` |
| `system_mint` | Where money enters the economy | may go negative |
| `system_sink` | Where money leaves the economy | can never pay (`invalid_direction`) |

Because money only enters through `system_mint` and leaves through `system_sink`, the sum of **all** balances is
always 0 (the trial balance).

## Transaction categories

Every transaction has exactly one `TransactionCategory`. Tax rules match on it.

| Category | Use |
| :--- | :--- |
| `transfer.p2p` | Player to player |
| `purchase.retail` | Buying goods |
| `payroll.wage` | Wages |
| `tax.collected` | A tax paid directly (not a boundary split) |
| `fee.service` | Service fees |
| `fine.government` | Fines |
| `mint.admin` | Staff creating money (from `system_mint`; critical-tier permission, reason required) |
| `sink.admin` | Staff removing money (to `system_sink`) |
| `reversal` | Corrects an earlier transaction; must name it in `reverses`. Entries are never edited or deleted |

## Transfer shape

A transfer request has `from`, `to`, `gross` (> 0), `category`, `idempotencyKey`, `correlationId`, `actor`, optional
`memo`, and `reverses` (only, and always, for `reversal`). It produces balanced entries:

| Entry | Delta |
| :--- | :--- |
| payer | −gross |
| payee | +net (= gross − tax) |
| treasury (only if tax > 0) | +tax |

Tax comes **out of** the gross; it is never added on top.

## Tax arithmetic

1. Rule selection: among **enabled** rules with the transaction's category, a rule naming both the payer and payee
   principal types beats one naming one, which beats a category-only rule. Two enabled rules with the same
   (category, payer type, payee type) are refused at publish time.
2. `tax = floor(gross × rateBps / 10 000)`, computed in exact integer arithmetic. Rounding favours the payer.
3. Clamp to `minTax` / `maxTax` if set, then to at most `gross`.
4. No tax applies when the rule's treasury is the payer or the payee (the state does not tax itself), or when the
   result is 0 (then no treasury entry is written).

Example: a 999-cent retail purchase under an 8.25 % rule → tax 82, payee 917, treasury 82.

## Failure reasons

`Result` failures use these `reason` codes:

| Reason | When |
| :--- | :--- |
| `invalid_amount` | gross is not a positive safe integer |
| `same_account` | from = to |
| `unknown_account` | an account (or a matching rule's treasury) does not exist |
| `currency_mismatch` | accounts use different currencies |
| `account_frozen` | an involved account is frozen |
| `insufficient_funds` | payer would go below −`overdraftLimit` |
| `invalid_direction` | a `system_sink` account tried to pay |
| `invalid_reversal` | not a valid reversal: unknown or already reversed transaction, a reversal of a reversal, or `reverses` on another category |
| `memo_required` | `mint.admin`, `sink.admin` or `reversal` without a memo |
| `duplicate` | the idempotency key was already used by a different request (the same request returns its original receipt) |
| `db_unavailable` | the database circuit breaker is open |
| `db_timeout_unknown` | the commit timed out and may still land; retry with the same idempotency key |
| `db_error` | the database refused the commit |

## System accounts

Created at boot when missing:

| Owner | Kind | Purpose |
| :--- | :--- | :--- |
| `system:mint` | `system_mint` | where staff-created money comes from |
| `system:sink` | `system_sink` | where removed money goes |
| `government:state` | `treasury` | the state treasury that receives taxes |

Each owner has at most one account of each kind.

## How a transfer commits

One database transaction: the involved accounts are locked in ascending id order, the pure engine plans the entries
against the locked balances, then the transaction, its entries and the cached balances are written together. Only
after the commit is `ledger:transferred` (and `ledger:taxed` when tax was taken) recorded in the `ledger` stream.
Retrying with the same idempotency key never posts twice.

Inside the transaction the header, entries and cached balances are sent as one batch (one server frame, see
[FXServer timing](fxserver-apis.md#timing-one-await-is-one-server-frame)), so a transfer costs about three server
frames (~150 ms) end to end. Transfers that share an account wait their turn inside the server before opening their database transaction, so
the database never piles up transactions waiting on the same rows. Transfers on different accounts run in parallel.
`ledger stress <count>` (development only) proves the trial balance stays zero under concurrent load.

## Reversals

A reversal posts the exact opposite of every entry of the original (tax included) and names it in `reverses`. A
transaction can be reversed once; reversals can't be reversed. It follows the normal rules, so it is refused if the
payee no longer has the money (`insufficient_funds`). Entries are never edited or deleted.

## Reconciliation

`doctor` and `ledger verify` check that all balances sum to 0 and that every cached balance equals the sum of its
entries.
