---
title: Characters Reference
description: How OpenV stores characters, the rules for creating them, and the commands and RPCs that drive them.
---

# Characters Reference

> **Status:** Phase 2, part 1: storing, creating, listing and deleting characters. Selecting, spawning, saving,
> staff commands and the AFK kick on the selection screen follow. The character screen arrives in Phase 4; until
> then `openv-devtest`'s F8 `char` command drives the RPCs.

`openv-core` owns characters, as Framework-V's `fv-core` does. Modules never read `ov_characters`; they extend
characters through `characters:*` hooks and their own tables.

## A character

| Field | Notes |
| :--- | :--- |
| `id` | Internal id (`character:<id>` as a principal) |
| `stateId` | The player-facing number. Unique forever: deleted characters keep theirs, and it is never handed out again |
| `firstName`, `lastName` | 2–20 letters each; hyphens and apostrophes inside a name are allowed (`O'Brien`, `Smith-Jones`), spaces are not. Each part is capitalised (`o'brien` → `O'Brien`), inner capitals kept (`McDonald`) |
| `dob` | `YYYY-MM-DD`, a real date, giving an age between `minAge` and `maxAge` |
| `gender` | `male` or `female` |
| `lastPlayedAt` | When the character last spawned, or none |

Phone numbers are not part of a character: `openv-phone` owns them (Phase 6).

## Rules (`characters.rules`)

One config record, key `default`. Change it with `config set characters.rules default '{"maxCharacters":4}'` then
`config publish characters.rules default <reason>`; permission `players.characters.rules.publish` (critical).

| Key | Default | Range | Meaning |
| :--- | :--- | :--- | :--- |
| `maxCharacters` | 3 | 1–20 | Characters per account. Holders of `players.characters.limit.bypass` may have 100 |
| `stateIdStart` | 1 | 1–9 999 999 | The lowest state id handed out. Raising it affects new characters only |
| `minAge` | 18 | 16–30 | Youngest age a new character may have |
| `maxAge` | 100 | 40–120 | Oldest age a new character may have |

## RPCs

All three answer `{ ok: true, value }` or `{ ok: false, reason }`, and allow 2 calls a second (burst 4).

| RPC | Input | Value |
| :--- | :--- | :--- |
| `characters:list` | none | `{ characters, max }`: your characters (not deleted) and your limit |
| `characters:create` | `{ firstName, lastName, dob, gender }` | the new character |
| `characters:delete` | `{ id }` | `null`. Soft delete: the row and state id are kept |

| Reason | When |
| :--- | :--- |
| `invalid_dob` | not a real date, or the age is outside the rules |
| `limit_reached` | the account already has its limit of characters |
| `not_found` | no such character on your account (or already deleted) |
| `unavailable` | the database could not be reached; try again |

A name that breaks the rules above is refused before the handler runs, as `invalid_payload`.

Creations are queued one at a time inside `openv-core`, so the limit check and the next state id can't race.
`characters:created` and `characters:deleted` are recorded in `world_activity` with the call's correlation id.

## Commands

- F8 (`openv-devtest`, development only): `char list`, `char create <first> <last> <YYYY-MM-DD> <male|female>`,
  `char delete <id>`.
- Console: `characters <account id>` lists every character on an account, deleted ones marked.
