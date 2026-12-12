---
title: Voice
description: Phase 4 inventory of proximity voice, radio, truck CB, phone calls, megaphone, stage microphones, gags and in-world speakers, from Sandbox's sandbox-voip and sandbox-radio, built WHIP-style on OpenV's own LiveKit media server.
---

# Voice

**Sandbox read:** `sandbox-voip` (all of it: proximity, radio, CB, phone, megaphone, microphone, gag, submixes) and
`sandbox-radio` (config and client), read 2026-12-12; Sandbox ran them on Mumble (`voice_useNativeAudio`).
**WHIP read:** the `whip_voice` docs (voice, setup, speakers, lore calls and lines, API) on whipfx.net, behaviour only
(LGPL). Framework-V has no voice.
**OpenV home:** `openv-voice` with a LiveKit media server (Apache-2.0) beside FXServer or external, audio in
`openv-ui`'s browser layer (the only NUI host). Decided by the owner before Phase 4: WHIP's approach, built fresh
([Decisions](/decisions/)).

Sandbox's behaviour is ported in full and improved; every range, volume and limit is a config record edited in the
Control Plane (owner, 2026-12-11 and 2026-12-12). Plan values as on [Chat](/inventory/phase-4/chat/).

## How it works (from the voice decision)

| WHIP idea | OpenV | Plan |
| :--- | :--- | :--- |
| The server decides who hears whom, so a modified client can't listen in | `openv-voice` issues short-lived LiveKit tokens per player and sets who each player may hear | Build |
| Voices are 3D: full volume within 1 m, fading to silence at the range's edge; left/right separation | same | Build |
| Muffled through walls and doors, heard from the doorway or window between; sound bends round corners (a corner ≈ 6 dB); different inside cars and underwater | same | Build |
| At most 100 nearest voices at once; lower quality in big crowds | same, as config | Build |
| The media server runs on the same machine (ports UDP 7882–7893, TCP 7881) or elsewhere (a `wss://` address, key and secret kept server-side) | same; the secret never sent to players | Build |
| `voicecheck`, `voicestatus` (server, ports, firewall, each player), `voicedebug` (how each voice is muffled) | `doctor` checks plus these console commands | Build |

## Proximity

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Three ranges: whispering 1.5 m, speaking 3 m, shouting 12 m; `Z` cycles them (WHIP: 3, 8, 20 m) | Sandbox's ranges as the defaults | Build (improvement 1) |
| Push to talk (WHIP: `N`); the HUD voice circle shows the range and lights when talking (blue nearby, orange radio) | same, in the HUD | Build |
| Gagged players can't talk | same | Build (with police, Phase 5) |
| Player settings: voice, radio and call volume, noise suppression | saved per account on the server | Build |

## Radio

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Radio items: civilian `radio` (channels 100–1000), `radio_extendo` (100–2000), encrypted (1–9999, police, EMS, prison and two gangs) | same, as config; the job lists come with jobs | Build (encrypted: Phase 5) |
| Channels under 100 are restricted to emergency jobs | same rule, from RBAC | Build (Phase 5) |
| Caps Lock to talk; power, open, volume up and down, next and previous channel keys | same | Build |
| Civilian radio breaks up with static by distance (clear to 600 m, then 1,200, 1,800, gone at 2,400); encrypted radio stays clear | same, as config | Build |
| A handheld radio on screen (WHIP: 3D, power and volume knob, channel knob) | OpenV's own radio screen in `openv-ui` | Build |
| Radio on speaker: people nearby hear it (8 m) | same | Build |
| Talk and roger beeps; the radio stops if you lose the item; while downed you hear but can't talk | same | Build |
| Truck CB: push to talk (`Left Alt`) to everyone on CB in big vehicles | same | Build |

## Calls, megaphone, microphones and speakers

| Sandbox | OpenV | Plan |
| :--- | :--- | :--- |
| Phone calls between two players | the voice line; the phone itself | Build the line; phone: Phase 6 |
| Megaphone item: voice to 35 m (WHIP: × 6 with a bullhorn sound); dropped in a car, with a weapon or when downed | same | Build |
| Stage microphones in zones: voice to 40 m | microphone zones placed with the builder | Build |
| In-world speakers playing a song for everyone around (WHIP: item, play, stop, volume, range up to 300 m, 3 per character) | same | Build (improvement 2) |

## Sandbox bugs and security holes not carried over

Who hears whom decided by each client (Mumble ranges set locally); restricted radio channels checked only on the
client.

## Improvements (owner decided 2026-12-12)

All approved.

1. **Ranges.** Sandbox's 1.5, 3 and 12 m are the defaults (WHIP uses 3, 8 and 20 m), editable in the Control Plane.
   **Approved.**
2. **Speakers.** In-world speakers are built in Phase 4 with the media server, playing only links from hosts the
   owner allows (a config list), at most 3 per character. **Approved.**
3. **WHIP's NPC voice lines and lore phone calls** (NPCs speaking recorded lines) are left out of Phase 4 and logged
   for later, with scripted world events. **Approved.**
