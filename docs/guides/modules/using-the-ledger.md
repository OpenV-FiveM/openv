---
title: Using the ledger
description: Move money from a module through the double-entry ledger, with categories, taxes and idempotency.
sidebar:
  order: 2
---

# Using the ledger

All money is integer cents (`MinorUnits`) in ledger accounts owned by principals (`character:42`, `society:tuna`,
`government:state`). A module never adds or removes money: it moves it from one account to another with
`Ledger.transfer`, and the kernel does the rest in one database transaction.

## Accounts

```ts
// one account per owner and kind: opening it again is refused with `exists`
const account = await Ledger.openAccount(`society:${id}`, 'society');
if (!account.ok) log.warn('could not open the job account', { job: id, reason: account.reason });
```

That is how `openv-gov` gives every Company job its account (`src/server/jobs/services/jobs.ts`).
`Ledger.accounts(owner)` lists an owner's accounts with their balances; use it to find an account that already
exists.

## Transfers

```ts
// openv-example/src/server/example/controllers/commands.ts
const result = await Ledger.transfer({
  from: Number(from) as LedgerAccountId,
  to: Number(to) as LedgerAccountId,
  gross,
  category: 'transfer.p2p',
  memo: 'openv-example',
});
if (!result.ok) return console.log(`refused: ${result.reason}`);
const r = result.value;
console.log(`transaction ${r.transactionId}: ${formatMinorUnits(r.gross)}, tax ${formatMinorUnits(r.tax)}`);
```

- **Amounts** come from your own server logic (a price from a config record, a wage from a job), never from the
  client. Parse typed amounts with `parseMajorUnits('25.50')` from `@openv/shared`; print with `formatMinorUnits`.
- **Category** says what the money is for (`purchase.retail`, `payroll.wage`, `fee.service`, …;
  `TRANSACTION_CATEGORIES`). Mint and sink categories and the system accounts are refused for modules
  (`forbidden_category`).
- **Taxes** are not yours to compute. The kernel picks the matching `economy.taxRules` record by category, payer and
  payee type, and sends the tax to the treasury in the same transaction. The receipt says how much.
- **Retries:** pass your own `idempotencyKey` when you might retry the same payment; a repeat returns the original
  receipt. Otherwise the kernel makes one.
- **Correlation:** pass `ctx.correlationId` from an RPC so the transfer, its tax and your telemetry share one id.
- **Failures** are results, not exceptions: `insufficient_funds`, `account_frozen`, `unknown_account`, `forbidden_category`, … (see the
  [Ledger Reference](/reference/ledger/)).

Undo a transaction with `Ledger.reverse({ transactionId, memo })`, which posts the exact opposite.

Never store a balance in a module table: the ledger is the only place money lives.
