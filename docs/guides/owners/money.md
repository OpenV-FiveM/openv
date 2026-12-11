---
title: Fixing money
description: Look up any account and its history, add or remove money with a reason, and undo a payment.
sidebar:
  order: 5
---

# Fixing money

In OpenV, money only ever moves as a **payment** from one account to another, and every payment is kept. So an
account's history always explains its balance, and nothing appears or vanishes without a record.

## Find an account

Open **Money** (`economy.ledger.accounts.read`). Every account is listed with its owner, its kind (Bank account,
Cash, Business account, Treasury, Held money) and its balance.

- Use the buttons to show one kind, such as **Treasury**.
- Or search: an account number (`12`), a character (`character:4`) or a business (`society:police`), then Enter.

Click an account to open it.

## Read its history

The account page shows the balance on the right and every payment on the left, newest first: when it happened,
what it was ("Wages · paid by Police (business)"), the amount in green or out in red, and the balance after.

Click a payment for the details: the amount paid, any tax taken and which tax rule took it, where the money came
from or went (click to open that account), the reason, who did it, and the **log reference**. Search that reference
in [Logs](/guides/owners/players-and-logs/#logs) to see everything that happened in the same action.

## Add or remove money

You need **Add or remove money** (`economy.ledger.money.adjust`, high risk).

1. Open the account and press **Add money**, **Remove money** or **Set the balance**.
2. Type the amount in dollars and why (for example "Refund: lost to a bug in the shop").
3. Check the line underneath: it shows the balance before and after. Press **Confirm**.

Adding money creates new money; removing takes it out of the economy. **Set the balance** adds or removes the
difference. If the owner is online they get a notification. The change shows in the history as "Money added by
staff" or "Money removed by staff" with your reason.

## Undo a payment

You need **Undo payments** (`economy.ledger.transactions.reverse`, high risk). Use it when a payment shouldn't
have happened, such as a duplicate payout.

1. Click the payment in the account's history and press **Undo this payment**.
2. Write why, and press **Undo it**.

Every amount goes back exactly as it was, tax included. The original is tagged **Undone**, and the undo appears as
its own payment. It is refused if the money has already been spent, or the payment was already undone.

## Who can see what

Give **See bank accounts** to staff who help players with money questions. Keep **Add or remove money** and **Undo
payments** for the few people you trust with the economy; every use is logged with their name and reason.

Full details: [Control Plane Reference](/reference/control-plane/#money) and [Ledger Reference](/reference/ledger/).
