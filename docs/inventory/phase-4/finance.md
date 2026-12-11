---
title: Finance and shops
description: Phase 4 inventory of cash, bank accounts, ATMs and banks, transfers, billing and fines, loans and credit, crypto, shops and the farmers market, from Sandbox's sandbox-finance, its ox_inventory shops and sandbox-markets.
---

# Finance and shops

**Sandbox read:** `sandbox-finance` (every file, starting from Framework-V's inventory `docs/sandbox/sandbox-finance.md`),
the shops part of Sandbox's `ox_inventory` (`docs/sandbox/ox_inventory.md`), and `[development]/sandbox-markets`
(loaded by the old server; read 2026-12-11).
**OpenV home:** `openv-finance` (wallet, banking, billing, loans, crypto, shops, market) on top of `openv-core`'s ledger
and tax rules (built in Phase 1) and `openv-gov`'s treasury and societies (Phase 2); screens drawn by `openv-ui`.

Every amount below moves through the ledger: integer cents, balanced entries, a category and a correlation id. Plan
values as on [Chat](/inventory/phase-4/chat/).

## Already in OpenV

| Sandbox | OpenV today | Plan |
| :--- | :--- | :--- |
| Bank tables with balances updated in place | double-entry ledger: cash, bank, society, treasury, escrow accounts | Built |
| Taxes spread across resources (sales 7.5 %, property 2 %, income 5 %, import 3 %, luxury 10 %) | ledger tax rules, versioned and published from the Control Plane | Built (the rates seeded when their systems arrive) |
| The State Account (100000, $500,000) | `openv-gov` treasury | Built |
| Organisation accounts for jobs | `openv-gov` societies | Built |
| Staff economy tools | Money section: add, remove, set, undo with a reason | Built (player-page shortcut: Build) |

## Cash

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Cash as the `money` item | the `money` item backed by the character's cash account (owner, 2026-12-11; see [Inventory](/inventory/phase-4/inventory/)) | Build |
| "You Paid $%s In Cash" / "You Received $%s In Cash" | same | Build |
| `/cash` and "Show Cash" on the interaction wheel: "You have $%s" | same | Build (wheel: with interaction) |
| `/givecash <state id> <amount>`: within 5 m, hand-off animation; "Target Not Nearby", "Not Enough Cash" | same, distance on the server, a `transfer.p2p` | Build |
| Staff `/addcash <amount>` | same, `mint.admin`, audited | Build |
| Starting cash $1,000 on a new character | same, amount as config | Build (Build (improvement 5)) |

## Banking

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Account numbers 100001–999999 (State Account 100000) | the same 6-digit numbers shown for ledger accounts | Build |
| Personal checking (created on spawn with $5,000), savings (one per character, joint owners), organisation | same; opening balance as config | Build (Build (improvement 5)) |
| Rename (personal, savings); add and remove joint owners (not another character of the same player); "Manage Joint Owners" screen (unfinished in Sandbox) | same, owner-checked; the screen finished | Build |
| Organisation access flags `BANK_ACCOUNT_BALANCE`, `…_TRANSACTIONS`, `…_DEPOSIT`, `…_WITHDRAW`, `…_MANAGE`, `…_BILL`; State Account `STATE_ACCOUNT_*` for `doj` and `mayoroffice` | flags stored by `openv-gov` (built), checked by finance | Build |
| Department accounts seeded (police, ems, doj, prison, …, 62 in all) | seeded with their jobs | Later (jobs, Phase 5) |
| Deposit, withdraw, transfer (by account or state id) with a note; 2 s between actions; no transfers between your own characters (logged) | same | Build |
| Transaction history per account, paged; old transactions cleared after 30 days | the ledger keeps everything; the screen pages it | Build (Build (improvement 1)) |
| Branches: Pacific Standard, 7 Fleeca, Blaine County Savings, Lombank, Maze Bank; blips; "Open Bank"; "Bank Unavailable" while a branch is disabled | zones and blips as config records; disabling by robberies later | Build (disable: Phase 6 heists) |
| ATMs (`prop_atm_01/02/03`, `prop_fleeca_atm` and 5 wall spots): "Inserting Card" 3 s, then the ATM screen; "Removing Card" 1.5 s | same | Build (with interaction) |
| Bank screen: dashboard (balances, recent deposits, chart), accounts, transactions, loans, pending bills; brand colours per bank (Fleeca, Maze, Blaine County) | same, written fresh | Build |
| Deposit notification on the phone | | Later (phone, Phase 6) |
| Paycheck NPCs at three banks | | Later (wages, Phase 5) |

## Billing and fines

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| System bills (`Billing:Create`) and player bills from an organisation account (needs `…_BILL`), accept or dismiss; paid from the personal account | same | Build (organisation bills: with jobs) |
| Pending bills kept in memory | | Build (improvement 2) |
| Bills arrive on the phone | listed on the bank screen and in a notification until the phone | Build; phone Later |
| `Charge`: "New Bank Charge" | same | Build |
| Fines: 15 % to the officer, 25 % to the department, 60 % to the State Account; may take the account below zero | same split as config | Build (the `/fine` command and police check: Phase 5) |

## Loans and credit

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Credit score: start 150 (100–1400); missed −15, defaulted −35; on time +60 (+10 per $50k, up to 140); paid off +20 (+30 with no misses); early +2 | same, as config | Build |
| Allowed amount = score × a multiplier table (vehicle, property); up to 3 loans above 420, else 2 | same | Build |
| Interest 15 %, weekly payments, +2.5 % per missed payment, 5 % missed charge, default after 4 misses (15 % charge) | same, as config | Build |
| Next payment = ceil(remaining ÷ payments left × max(1, missed) × (1 + interest)) | pure function with tests | Build |
| Can't pay more than 5 days ahead | same | Build |
| Default seizes the vehicle or forecloses the property | | Later (vehicles this phase; housing Phase 6) |
| Vehicle and property loans created by dealerships and real estate | | Later (dealerships this phase; housing Phase 6) |
| Payment reminders on the phone | | Later (phone) |

## Crypto

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Coins created by other systems: VRM (100, not tradeable), MALD (buy 250, sell 190), HEIST | same coins, as config | Build (Build (improvement 3)) |
| A wallet per character (5 random characters), balances, buy and sell through the bank, send to another wallet | same | Build |
| `crypto_voucher` item turns into MALD | same | Build |
| Phone app | | Later (phone) |

## Shops (from Sandbox's `ox_inventory`)

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| 26 shop types and 64 locations (24/7, liquor, hardware, Ammu-Nation, medical supply, PD armoury, hunting, …), 235 priced items in 26 sets | shop types, locations and item sets as config records; locations placed with the builder | Build |
| A shop is a ped (default), a zone or a prop model; blips per type | same | Build (with interaction and NPCs) |
| Job shops free and only on duty (PD armoury, EMS supplies); grade and licence checks per item | same | Later (jobs and licences, Phase 5) |
| Cart: drag or double-click items in, amounts, "Pay Cash" / "Pay Bank", "Take Items" when free; `maxBuy` per item | same; prices and `maxBuy` checked on the server | Build |
| Within 10 m of the shop | same | Build |
| Shop sales were meant to go to shop accounts with sales tax, but nothing ever filled them | | Build (improvement 4) |
| Purchase log per shop | same, in `world_activity` | Build |
| Player-run shops (a ped with the owner's goods, shop moderators) and player shop storage | | Later (businesses, Phase 5) |

## Farmers market (`sandbox-markets`)

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| A pop-up market rotating between Observatory, Great Ocean Highway, Sandy Shores and Paleto Bay; open on set days, open 2 hours then closed 2 hours | same; locations and times as config records | Build |
| Rent a stall at the registration point for $100 (for yourself or another state id who agrees); "no slots left today" | same | Build |
| Stall layouts with furniture; open or close your stall; a bench for preparing goods | same | Build |
| Add items to your stall with a price; buyers purchase from the stall; sales log | same; each sale a `transfer.p2p` with tax rules | Build |
| Leftover items collected after the market closes | same | Build |
| Staff: create, view and remove stall slots, move the market, open or close it by hand, ban or unban a state id from renting, inspect any stall | same, in the Control Plane | Build |

## Sandbox bugs not carried over

Withdrawing without checking the balance; removing a joint owner without being the owner; a crash on an empty bill
list; offline crypto removal adding instead; paid-off loans never shown; the savings account name ignored; shop cash
payments that didn't take the cash.

## Improvements (owner decided 2026-12-11)

All approved.

1. **Transaction history.** Sandbox deleted bank transactions older than 30 days. OpenV's ledger keeps every entry
   (that's what makes it auditable). Proposed: keep them all, and the bank screen shows the last 30 days by default
   with a "show older" option.
2. **Bills survive restarts.** Sandbox kept pending bills in memory, so a restart wiped them. Proposed: store them,
   with an expiry (7 days) after which they are dismissed.
3. **Crypto in the ledger.** Proposed: crypto balances become ledger accounts in their own unit, so coins get the
   same no-duplication guarantee and audit trail as dollars. Buying and selling becomes one balanced exchange.
4. **Where shop money goes.** In Sandbox, money spent at NPC shops simply disappeared. Proposed: the price leaves
   the economy (the system sink, which keeps inflation in check), and the sales tax part goes to the treasury
   through the tax rules. When businesses arrive, shops a business owns pay that business instead.
5. **Where new money comes from.** OpenV's ledger only lets staff create or destroy money; modules are refused.
   Starting cash (,000), the opening bank balance (,000) and shop money leaving the economy need a rule.
   Proposed: two new ledger categories, `mint.starter` and `sink.purchase`, that only `openv-finance` may use, each
   recorded like any transfer. Every dollar entering or leaving the economy stays visible in the Money section.
