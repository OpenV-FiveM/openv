---
title: Characters Reference
description: How OpenV stores characters, the rules for creating them, and the commands and RPCs that drive them.
---

# Characters Reference

> **Status:** Phase 2. Storing, creating, deleting, selecting, spawning, saving, logging out, staff console
> commands and the AFK kick on the selection screen are built. The character screen is in `openv-ui`
> ([UI: Character screen](/reference/ui/#character-screen)); `openv-devtest`'s F8 `char` command still drives the RPCs
> for testing.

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
| `lastLocation` | true | | Offer "Last Location" when the character has one |
| `saveIntervalMinutes` | 2 | 1–60 | How often characters in play are saved |
| `afkKickMinutes` | 10 | 0–120 | Kick a player idle on character selection after this long; 0 turns it off |
| `afkWarnMinutes` | 5 | 0–60 | Warn (`characters:afkWarning`) this long before the kick |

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

## Playing

1. **Joining.** The session becomes `selecting`: the player is moved to a private routing bucket (`select:<id>`) and
   hidden, frozen and invincible behind a black screen. `openv-core` spawns players itself; FiveM's `spawnmanager`
   is not used.
2. **`characters:select`** offers spawn points, in this order:
   - the first non-empty answer to the `characters:spawnOverride` hook (jail, hospital) and nothing else;
   - only **Last Location** if the character logged out dead (health 100 or less);
   - otherwise Last Location (when `lastLocation` is on), the enabled `characters.spawnPoints` records, and any
     extras from the `characters:spawnPoints` hook. Duplicate ids are dropped.
   The server then sends `characters:selected` (`{ id }`) to that player, so the select scene can send the
   character to wait. **`characters:deselect`** goes back: the selection is dropped and `characters:selecting` is
   sent again (`not_selected` without a selection, `already_playing` after spawning).
3. **`characters:spawn`** must name an offered point. The model is the first valid answer to
   `characters:spawnModel`, otherwise `mp_m_freemode_01` / `mp_f_freemode_01`. Saved health is used if alive,
   otherwise full health; saved armour. The session becomes `active` with the character bound (RPC handlers see
   `characterId` and the principal `character:<id>`), player state `characters:active` holds
   `{ id, stateId, firstName, lastName }`, `characters:spawned` is recorded and the `characters:loaded` hook runs.
4. **Saving** happens every `saveIntervalMinutes`, on logout, on drop and when `openv-core` stops: position (only
   in the shared world, bucket 0), health and armour, then the `characters:saving` hook.
5. **`characters:logout`** saves, runs `characters:loggedOut`, records `characters:loggedOut` and returns the
   player to selection. A character in play can't be deleted (`in_use`).

**The character screen** (`openv-ui`) opens on the scene's opening view (any key continues), then has two steps:
choose a character (cards along the bottom over the select scene, none picked at first; Enter continues, Del
deletes), then choose a spawn on the bus stop screen in the world (or the Spawn At panel without it; Enter plays,
Esc goes back). While the
player moves between cards, `openv-ui` sends the highlighted card with `Characters.focus` (a client-side hint the
server never reads) so the scene can turn to that character. The scene itself is `openv-player`'s
([Player](/reference/player/)); without it the screen shows over black.

**AFK on selection.** Entering selection starts a timer; picking a character stops it. Holders of
`players.characters.afk.exempt` are skipped (checked again at kick time). The character screen shows the warning as a
countdown; the kick records `characters:afkKicked` and drops the player with "You were kicked for
being idle on character selection."

| Reason | When |
| :--- | :--- |
| `already_playing` | selecting while a character is in play (log out first) |
| `not_selected` | spawning without selecting first |
| `unknown_spawn` | the spawn point was not offered |
| `not_playing` | logging out with no character |
| `in_use` | deleting the character in play |

Hooks (all run by `openv-core`; see the [SDK reference](/reference/sdk/#hooks)): `characters:created`,
`characters:spawnOverride`, `characters:spawnPoints`, `characters:spawnModel`, `characters:loaded`,
`characters:saving`, `characters:loggedOut`.

## Commands

- F8 (`openv-devtest`, development only): `char list`, `char create <first> <last> <YYYY-MM-DD> <male|female>`,
  `char delete <id>`, `char select <id>`, `char spawn <point>`, `char play <id>` (select, then the first point),
  `char logout`.
- Console: `characters <account id>` lists every character on an account, deleted ones marked;
  `characters playing` lists who is in play (server id, account, character, state id).
- Console: `logout <server id>`, `logout state <state id>`, `logout all` save and take characters out of play
  (reason `kicked`, actor `system:console`); the players go back to selection. In-game staff commands arrive with
  the staff panel (Phase 4).
