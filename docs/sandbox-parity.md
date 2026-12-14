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
- **Job spawn points:** from `sandbox-jobs/server/middleware.lua`: each job a character holds can add spawn points
  to the character screen (all of the job's, or only its workplace's), shown with the job's icon. In OpenV they come
  in through the `characters:spawnPoints` hook.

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

## Waiting on the phone and the GPS item (radar on foot)

From `sandbox-hud/client/events.lua` and `hud.lua`: on foot the radar shows only while the phone is open or the
character holds a GPS item (`States` contains `GPS`); in a vehicle it always shows. OpenV shows it in a vehicle now;
the on-foot rule comes with the inventory's GPS item and the phone (Phase 6).

## Waiting on the systems that make a player busy

From `sandbox-hud/client/hud.lua` `Hud:IsDisabled()`: besides death and a progress action (built), Sandbox counts the
player as busy while cuffed, escorted (not counted while dead), hospitalised, crafting, with the inventory or phone
open, or with the inventory disabled. Each of those systems calls `Hud.busy(reason, true)` when it is built
([Status HUD](/reference/ui/#status-hud)). Sandbox's `isDead` player state comes from medical; until then death is the
game's own (`IsEntityDead`).

## Waiting on vehicles, the staff panel and chat (HUD tools)

From `sandbox-hud/client/hud.lua` `ShowIds`, `client/zoom.lua` and `server/server.lua`. Built: state ids over players
on U, the zoom and `/uir` ([Player](/reference/player/#hud-tools)). Waiting:

- **Vehicles (`openv-vehicles`):** U also labels up to 15 player vehicles within 100 m with their class (from the
  vehicle's `Class` state), when in sight and not emergency vehicles.
- **Staff panel:** staff (Sandbox's `isDev`) also see ids over hidden players, and the ids are measured from the
  noclip camera while it is on; the zoom is off while the staff free camera is on.
- **Chat:** `/uir` is a chat command and its cooldown message a chat system message; until chat exists it works from F8
  (and any chat that runs commands) and the message is a notification.
- **A caller:** Sandbox's `blockZoom` export and the `zoom` player state have no caller yet; they come with the first
  system that needs them.

## Waiting on appearance (`openv-player`, Phase 4)

From `sandbox-characters` (`client/nui.lua`): the scene peds wear each character's saved look. The scene itself is
built (`player.selectScenes`, [Player](/reference/player/)); until appearance exists the peds use the default
freemode look for the character's gender.

## Waiting on housing (Phase 6)

From `sandbox-properties/server/middleware.lua` and `sandbox-apartments` (later `sandbox-housing-v2`): every property
the character holds a key to (not foreclosed, not a container or warehouse) is a spawn point, as is their apartment,
where they wake up inside. In OpenV these come in through the `characters:spawnPoints` hook, with an icon per kind of
spawn on the bus stop screen.

## Waiting on the owner (character screen)

From `sandbox-characters` (`ui/src/containers`):

- **Country of origin:** Sandbox's create form asks for it and stores it on the character. OpenV's character service
  (signed off in Phase 2) has no such field; adding it is a schema change the owner decides.
- **Splash and message of the day:** Sandbox opens on a "press any key" splash showing a server MOTD and changelog.
  Needs a config namespace for the text before it is built.
