---
title: Jobs Reference
description: "openv-gov jobs: Government and Company jobs with workplaces, grades, permission flags, members and accounts."
---

# Jobs Reference

> **Status:** Phase 2, in progress. The job registry, members and console commands are built. Duty, payroll and
> paychecks wait on duty in Phase 5 ([Sandbox Parity Log](/sandbox-parity/)); screens arrive with Phase 3–6.

`openv-gov` owns jobs (also called societies). They behave like the owner's previous server's `sandbox-jobs`:

- A job is **Government** or **Company**, has a **salary** (per job, with a **salary tier** multiplier) and, for a
  company, an optional **owner** (a state id).
- A job either has **grades** directly, or **workplaces** that each have their own grades (police: `lspd`, `bcso`, …).
- A grade has a **level** (0–100) and **permission flags**.
- A character can hold **several jobs**, one entry per job: giving a job they already hold changes their workplace
  and grade. Jobs are given by state id, also to offline characters.
- **Accounts:** every Company job gets a ledger account owned by `society:<job id>` (kind `society`) when it is
  created. Government jobs use the state treasury (`government:state`). Wages will come from those accounts (owner,
  2026-12-11).

While a character is in play, their jobs are in the read-only player state `jobs:list` (`JOBS_STATE_KEY`): a list of
`{ id, name, workplace: { id, name } | null, grade: { id, name, level, permissions } }`. It updates when a job is
given, removed or edited.

## Permission flags (`JOB_PERMISSIONS`)

Flags keep Sandbox's ids. A module that checks a flag declares it in `@openv/contracts` first.

| Flag | Meaning |
| :--- | :--- |
| `JOB_MANAGEMENT` | Manage the job (name, grades, owner tools) |
| `JOB_HIRE` | Hire into the job |
| `JOB_FIRE` | Remove members from the job |
| `JOB_MANAGE_EMPLOYEES` | Change members' grades |
| `BANK_ACCOUNT_BALANCE` | See the job account balance |
| `BANK_ACCOUNT_TRANSACTIONS` | See the job account transactions |
| `BANK_ACCOUNT_DEPOSIT` | Deposit into the job account |
| `BANK_ACCOUNT_WITHDRAW` | Withdraw from the job account |
| `BANK_ACCOUNT_MANAGE` | Manage the job account |

A job check follows Sandbox's `HasJob`: with a job id, the character must hold that job and match every filter given
(workplace, grade, minimum level, flag); with only a flag, any of their jobs may have it.

## Console

Sandbox's admin commands keep their names and argument order; `job` edits definitions, which Sandbox kept in config
files.

```text
job list | job show <job> | job flags
job create <id> <government|company> <salary> <name…>
job workplace <job> <id> <name…>
job grade <job> <workplace|-> <grade> <level 0-100> <name…>
job flag <job> <workplace|-> <grade> <FLAG> on|off
job salary <job> <amount> [tier]
givejob <state id> <job> <grade> [workplace]
removejob <state id> <job>
setowner <job> <state id>
checkjobs <state id>
changejobname <job> <new name…>
```

Use `-` for the workplace of a job without workplaces. Refusals name the reason: `unknown_job`, `unknown_grade`,
`unknown_character`, `job_exists`, `has_workplaces`, `has_grades`, `not_held`, or a database failure.

Every change is recorded: `jobs:created` and `jobs:changed` (`config_audit`), `jobs:given` and `jobs:removed`
(`world_activity`). Tables: [Database Reference](/reference/database/#module-tables).
