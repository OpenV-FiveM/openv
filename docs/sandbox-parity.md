---
title: Sandbox Parity Log
description: Behaviour from the owner's previous server that waits on a system OpenV hasn't built yet, so nothing is lost or reinvented.
---

# Sandbox Parity Log

The owner's previous server (`sandbox-*` resources) is the main guide for how OpenV's gameplay behaves
(AGENTS.md §1). When a Sandbox behaviour depends on a system OpenV hasn't built yet, OpenV builds only what fits and
logs the rest here, under the system it waits on. When that system is built, its entries are built with it and
removed from this page in the same task. Behaviour only: no Sandbox code, UI or assets are copied.

## Waiting on duty (`openv-jobs`, Phase 5)

From `sandbox-jobs` (`server/component.lua` `Duty`, `server/threads.lua`) and `sandbox-finance`
(`Finance:Paycheck`):

- **Duty:** one job on duty at a time per character; going on duty with another job switches. Duty counts per job
  (and per workplace); police, EMS and tow counts are public (global state) because clients read them often.
- **Payroll:** every 20 minutes (`_payPeriod`), each on-duty character accrues
  `ceil(Salary × SalaryTier × workedMinutes / 20)` for that job, added to pending pay per job (minutes and total);
  going off duty accrues the part period. The wage is per job, not per grade.
- **Paycheck:** pending pay is collected by the player at a bank paycheck NPC ("Paycheck For N Minutes Worked")
  into their personal bank account, with a lock so it can't be collected twice. In OpenV the money comes from the
  state treasury for government jobs and from the company's society account for companies (owner, 2026-12-11).
  NPC placement waits on the world/interaction systems (Phase 4).

## Waiting on finance (`openv-finance`, Phase 4)

- **Staff money tools on the player page:** `sandbox-admin` (`Admin:ModifyPlayerEconomy`) let staff add, remove or
  set a player's cash and bank from their admin page, notifying them. OpenV's Money section does this for any
  account (add, remove, set, with a reason, owner notified); the shortcut on a player's page, aimed at their
  character's cash and bank accounts, arrives when finance opens those accounts for characters.

- **Organisation bank access:** a job's account is used through Sandbox's flags `BANK_ACCOUNT_BALANCE`,
  `BANK_ACCOUNT_TRANSACTIONS`, `BANK_ACCOUNT_DEPOSIT`, `BANK_ACCOUNT_WITHDRAW` and `BANK_ACCOUNT_MANAGE`
  (`HasBankAccountPermission`). The State Account is used by the government workplaces `doj` and `mayoroffice`.
  `openv-gov` stores the flags; the banking screens and ATM/bank flows arrive with finance. A member paying or
  withdrawing from a job account, checked against their grade's flag, is built here (moved from the Phase 2 exit
  criteria, owner 2026-12-11).
- **Department accounts:** Sandbox seeded government department accounts (`police`, `police-lspd`, … with starting
  balances) and the State Account (account 100000, $500,000, `STATE_ACCOUNT_*` flags for `doj` and `mayoroffice`).

## Waiting on the phone and MDT (Phase 6 / Phase 5)

- **Hiring flow:** CoManager (phone) hires by offer and accept (`Phone:CoManager:AcceptHire`); the MDT employment
  page hires, promotes and fires government staff. Both call the job service; until then staff use console commands.
- **Player companies:** `Management:Create` makes a `Company_<n>` job owned by the creator, salary 100, one grade
  `owner` (level 100, `JOB_MANAGEMENT`, `JOB_FIRE`, `JOB_HIRE`, `JOB_MANAGE_EMPLOYEES`).

## Waiting on UI sounds (`openv-ui`, Phase 3)

From `sandbox-hud` (`client/confirm.lua`, `client/list.lua`): the confirm dialog and menus play the game's
frontend select and back sounds. Needs the frontend-sound native verified in `docs/reference/fxserver-apis.md`
first; then `openv-ui` plays them for confirm, list and settings menus.

## Waiting on buffs and status (Phase 4)

From `sandbox-hud` (`client/progress.lua`, `client/buffs.lua`): `Progress:Modifier(percent, ms)` speeds up or slows
down progress actions for a while (one modifier at a time) and shows the `prog_mod` buff for its duration. Built with
the buffs HUD.

## Waiting on appearance (`openv-player`, Phase 4)

From `sandbox-characters` (`client/nui.lua`): the character screen stands each character's ped in a scene (a lodge, a
rooftop or the casino, picked at random), each with an idle animation, and moves a scripted camera between them.
Until appearance exists the screen shows a silhouette on each card. The scenes' positions become config records,
not code.

## Waiting on the owner (character screen)

From `sandbox-characters` (`ui/src/containers`):

- **Country of origin:** Sandbox's create form asks for it and stores it on the character. OpenV's character service
  (signed off in Phase 2) has no such field; adding it is a schema change the owner decides.
- **Splash and message of the day:** Sandbox opens on a "press any key" splash showing a server MOTD and changelog.
  Needs a config namespace for the text before it is built.
