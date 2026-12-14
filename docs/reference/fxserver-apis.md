---
title: Verified FXServer & oxmysql API Ledger
description: Every FiveM native, FXServer event, convar and oxmysql export OpenV may use, with the source that verifies it.
---

# Verified FXServer & `oxmysql` API Ledger

An API may be used in OpenV code **only** if it is listed here as verified. To add one, cite a working use in
`E:\Framework-V` or an official doc link (`docs.fivem.net`, `overextended.dev`). WHIPFX docs are a behaviour
reference only and **never** verify an API. Paths below are relative to `E:\Framework-V\framework\`.

> **Watch out for aliases.** Framework-V wraps FXServer events in a typed bus (`Lifecycle.on('resourceStop', …)`).
> Those bus keys are **not** FXServer event names. This ledger always lists the real event name that is passed to
> `on(...)`, and cites the file where the alias is mapped to it.

## Natives — server

| API | Verified by |
| :--- | :--- |
| `GetPlayerIdentifierByType` | `resources/[core]/fv-core/src/server/permissions/controllers/commands.ts` |
| `GetPlayerName` | `resources/[core]/fv-core/src/server/identity/controllers/lifecycle.ts` |
| `DropPlayer` | `resources/[core]/fv-core/src/server/identity/controllers/lifecycle.ts` |
| `GetPlayerPed`, `GetEntityCoords`, `GetEntityHeading`, `GetEntityHealth`, `GetPedArmour` | `resources/[core]/fv-core/src/server/characters/services/play.ts` |
| `GetPlayerRoutingBucket` | `resources/[core]/fv-core/src/server/characters/services/play.ts` |
| `GetConvar` | `packages/core-server/src/logger.ts` |
| `GetConvarInt` | `resources/[core]/fv-core/src/server/identity/managers/queue.ts` |
| `GetNumPlayerIndices`, `GetPlayerEndpoint` (empty once a connecting player closed FiveM) | `resources/[core]/fv-core/src/server/identity/managers/queue.ts` |
| `getPlayerIdentifiers`, `getPlayerTokens` (also valid for a connecting player's temporary id) | `resources/[core]/fv-core/src/server/identity/services/accounts.ts` |
| `getPlayers` | `resources/[core]/fv-core/src/server/players.ts` |
| `on(eventName, handler)` with the `source` global read synchronously inside the handler | `packages/shared/src/bus.ts`, `packages/core-server/src/lifecycle.ts` |
| `ExecuteCommand` | `resources/[core]/fv-core/src/server/permissions/managers/sessions.ts` |
| `RegisterCommand` (server console commands; `source` is `0` for the console) | `resources/[core]/fv-core/src/server/permissions/controllers/commands.ts`, `resources/[core]/fv-core/src/server/identity/controllers/server.ts` |
| `LoadResourceFile` | `resources/[core]/fv-core/src/server/db/services/migrations.ts` |
| `GetCurrentResourceName` | `packages/core-server/src/lifecycle.ts` (`onThisResourceStop`) |
| `GetInvokingResource` | `resources/[core]/fv-core/src/server/api/install.ts` |
| `exports(name, fn)` (register a server export), `exports['<resource>'].<name>(…)` (call another resource's export; plain data and functions cross, errors lose their message) | `resources/[core]/fv-core/src/server/api/install.ts`; `packages/core-server/src/core.ts`; `packages/core-server/src/hooks.ts` (function references as arguments) |
| `WebSocket` (Node 22 global client; `openv-core`'s realtime link only) | Node docs: [globals › WebSocket](https://nodejs.org/docs/latest-v22.x/api/globals.html#websocket) (no flag since v22.0.0, stable since v22.4.0); FXServer's `libnode22.dll` is v22.22.0 (checked 2026-12-11). `openv-core` checks `typeof WebSocket` first and `doctor` reports a missing client |
| `fetch` (Node 22 global, Discord webhooks only) | `resources/[core]/fv-core/src/server/logger/services/discord.ts` |
| `GetResourceMetadata`, `GetNumResources`, `GetResourceByFindIndex` | `resources/[domains]/fv-admin/src/server/admin/controllers/developer.ts` |
| `GetResourceState` | `resources/[dev]/fv-devtest/src/server/inventory/index.ts` |
| `onNet` | `resources/[core]/fv-core/src/server/events/controllers/net.ts` (**`openv-core` RPC module only**) |
| `emitNet`, `TriggerLatentClientEvent` | `resources/[core]/fv-core/src/server/events/services/transport.ts` (**`openv-core` RPC module only**) |
| `SetPlayerRoutingBucket`, `SetRoutingBucketEntityLockdownMode`, `SetRoutingBucketPopulationEnabled`, `SetEntityRoutingBucket`, `GetEntityRoutingBucket`, `GetAllVehicles`, `GetAllPeds`, `GetAllObjects`, `GetEntityAttachedTo`, `IsPedAPlayer`, `DeleteEntity` | `resources/[core]/fv-core/src/server/routing/managers/buckets.ts` |
| `GlobalState` | `resources/[core]/fv-core/src/server/identity/controllers/server.ts` |
| `AddStateBagChangeHandler`, `GetPlayerFromStateBagName`, `Player(id).state`, `Entity(id).state`, `DoesEntityExist`, `NetworkGetNetworkIdFromEntity` | `resources/[core]/fv-core/src/server/state/managers/guard.ts` |

## Natives — client

| API | Verified by |
| :--- | :--- |
| `SetNuiFocus`, `SetNuiFocusKeepInput` | `resources/[core]/fv-ui/src/client/nui/services/focus.ts` (**`openv-ui` only**) |
| `IsNuiFocused` (openv-ui takes focus back if something outside drops it while a view wants the cursor) | `resources/[domains]/fv-inventory/src/client/inventory/open.ts` |
| `SendNUIMessage`, `RegisterNuiCallback` | `resources/[core]/fv-ui/src/client/nui/services/bridge.ts` (**`openv-ui` only**) |
| `DisableControlAction`, `DisablePlayerFiring`, `IsEntityDead`, `IsPedInAnyVehicle`, `SetCurrentPedWeapon`, `RequestAnimDict`, `HasAnimDictLoaded`, `IsEntityPlayingAnim`, `TaskPlayAnim`, `StopAnimTask`, `TaskStartScenarioInPlace`, `ClearPedTasks`, `CreateObject`, `GetPedBoneIndex`, `AttachEntityToEntity`, `DeleteEntity`, `DoesEntityExist` (client), `setTick` / `clearTick` (client) | `resources/[core]/fv-ui/src/client/progress/service.ts` (progress actions) |
| `ui_page` manifest directive with the page's files listed in `files` | `tooling/src/manifest.ts` (Framework-V's generator; OpenV emits it for `openv-ui` only) |
| NUI page: `window.GetParentResourceName()`, `fetch('https://<resource>/<callback>', { method: 'POST' })` answered by `RegisterNuiCallback`, pushes as `message` events | `resources/[core]/fv-ui/ui/src/lib/nui.ts` |
| `onNet` | `resources/[core]/fv-core/src/client/events/controllers/net.ts` (**`openv-core` RPC module only**) |
| `emitNet`, `TriggerLatentServerEvent` | `resources/[core]/fv-core/src/client/events/services/transport.ts` (**`openv-core` RPC module only**) |
| `RegisterCommand` | `resources/[core]/fv-core/src/client/keybinds/managers/registry.ts` |
| `PlaySoundFrontend(-1, name, 'HUD_FRONTEND_DEFAULT_SOUNDSET', true)` (UI sounds, **`openv-ui` only**) | `resources/[core]/fv-ui/src/client/dialogs/service.ts` |
| `RegisterKeyMapping(command, description, mapper, key)` (mappers `keyboard`, `mouse_button`; keyboard key ids such as `LSHIFT` per [the keyboard mapper list](https://docs.fivem.net/docs/game-references/input-mapper-parameter-ids/keyboard/)), `GetControlInstructionalButton(0, hash \| 0x80000000, true)` | `resources/[core]/fv-core/src/client/keybinds/managers/registry.ts` |
| `GetConvar` | `resources/[core]/fv-core/src/client/presence/index.ts` |
| `GetInvokingResource`, `GetCurrentResourceName`, `exports(name, fn)` (client) | `resources/[core]/fv-core/src/client/api/install.ts` |
| `PlayerPedId`, `GetEntityCoords(entity, alive)` | `packages/core-client/src/zones.ts` (`playerPosition`) |
| `LocalPlayer.state[key]`, `LocalPlayer.state.set(key, value, replicated)`, `GlobalState[key]` (client, read) | `packages/core-client/src/state.ts` (incl. `GlobalState`, line 90); `resources/[dev]/fv-devtest/src/client/state/controllers/commands.ts` (used by `openv-devtest` to forge writes) |
| `GetGameTimer` | `resources/[core]/fv-core/src/client/characters/services/view.ts` (UX timing only; never authoritative) |
| `IsScreenFadedOut`, `DoScreenFadeOut`, `DoScreenFadeIn`, `ShutdownLoadingScreen`, `ShutdownLoadingScreenNui`, `PlayerId`, `FreezeEntityPosition`, `SetEntityVisible`, `SetPlayerInvincible`, `GetHashKey`, `IsModelInCdimage`, `RequestModel`, `HasModelLoaded`, `SetPlayerModel`, `SetModelAsNoLongerNeeded`, `SetPedDefaultComponentVariation`, `RequestCollisionAtCoord`, `NetworkResurrectLocalPlayer`, `SetEntityCoordsNoOffset`, `SetEntityHeading`, `ClearPedTasksImmediately`, `HasCollisionLoadedAroundEntity`, `SetEntityHealth`, `SetPedArmour` | `resources/[core]/fv-core/src/client/characters/services/view.ts` (spawn and the hidden selection screen; Framework-V ran without `spawnmanager`, see its `server-data/config/resources.cfg`) |
| `setTick`, `clearTick` | `resources/[core]/fv-core/src/client/zones/managers/registry.ts` (only inside managed threads) |
| `DrawLine`, `DrawPoly`, `DrawMarker` | `packages/core-client/src/zones.ts` (zone walls and outlines every frame; `DrawMarker` type 28 is a sphere, the texture arguments are `null`) |
| `GetGameplayCamRot` (rotation order 2), `GetGameplayCamCoord`, `StartExpensiveSynchronousShapeTestLosProbe`, `GetShapeTestResult` | `resources/[domains]/fv-admin/src/client/admin/developer.ts` (aim ray from the camera; flags `-1`, ignore the player's ped, options `4`; the result is `[status, hit, end, normal, entity]` and `hit` may be `1` or `true`) |
| `IsControlPressed`, `IsControlJustPressed`, `IsDisabledControlPressed`, `IsDisabledControlJustPressed`, `BlockWeaponWheelThisFrame` | `resources/[core]/fv-core/src/client/zones/managers/creation.ts` (zone creation keys: arrows 27/173/174/175, Ctrl 36, Alt 19, Shift 21, Z 20, scroll 81/99 disabled first) |
| `CreateCamWithParams('DEFAULT_SCRIPTED_CAMERA', x, y, z, rotX, 0, rotZ, fov, true, 2)`, `RenderScriptCams(render, ease, easeMs, true, true)`, `SetCamCoord`, `SetCamRot(cam, x, 0, z, 2)`, `DestroyCam(cam, false)`, `SetFocusPosAndVel`, `ClearFocus`, `GetInteriorAtCoords`, `LoadInterior`, `DisableAllControlActions`, `EnableControlAction`, `GetDisabledControlNormal`, `GetFrameTime` | `resources/[domains]/fv-admin/src/client/admin/noclip.ts` (Sandbox's freecam: mouse look 1/2, WASD 30/31, Q 44 up, Z 20 down, Shift 21 fast, Alt 19 slow; chat, pause and push-to-talk 245/199/200/249 kept on) |
| `GetGameplayCamFov` | `packages/core-client/src/zones.ts` |
| `CreateDui(url, width, height)`, `IsDuiAvailable`, `GetDuiHandle`, `CreateRuntimeTxd(name)`, `CreateRuntimeTextureFromDuiHandle(txd, name, duiHandle)`, `AddReplaceTexture(origTxd, origTxn, newTxd, newTxn)`, `RemoveReplaceTexture`, `DestroyDui`, `SendDuiMessage(dui, json)` (the page gets it as a `message` event), `SendDuiMouseMove(dui, x, y)`, `SendDuiMouseDown(dui, 'left')`, `SendDuiMouseUp(dui, 'left')`, `SendDuiMouseWheel(dui, deltaY, deltaX)` (**`openv-ui` only**) | signatures from the official `@citizenfx/client` typings; used the same way by the owner's previous server (`sandbox-tickets/client/main.lua`: the bus stop poster `prop_busstop_04` / `prop_busstop_poster_03`; the DUI page posts back to `https://<resource>/…`) |
| `SetMouseCursorActiveThisFrame`, `SetMouseCursorSprite(1)`, `SetCursorLocation(x, y)`, `DisableAllControlActions(0)`, `GetDisabledControlNormal(0, 239 / 240)` (cursor X / Y), `IsDisabledControlJustPressed` / `IsDisabledControlJustReleased(0, 237)` (cursor accept), `14` / `15` (scroll), `GetWorldCoordFromScreenCoord(x, y)` → `[origin, direction]`, `GetFinalRenderedCamCoord`, `GetOffsetFromEntityGivenWorldCoords(entity, x, y, z)`, `GetClosestObjectOfType(x, y, z, radius, model, false, false, false)`, `StartShapeTestRay(x1, y1, z1, x2, y2, z2, -1, 0, 4)` (read with `GetShapeTestResult`), `SetEntityLocallyInvisible(entity)` (every frame) | official typings; control ids from [docs.fivem.net controls](https://docs.fivem.net/docs/game-references/controls/); the same cursor-on-a-prop flow as `sandbox-tickets/client/main.lua` |
| `CreatePed(pedType, model, x, y, z, heading, isNetwork, scriptHost)` (`isNetwork` false: a local ped), `SetBlockingOfNonTemporaryEvents(ped, true)`, `SetEntityInvincible(entity, toggle)`; `SetEntityCollision(entity, toggle, keepPhysics)`, `SetEntityCompletelyDisableCollision(entity, toggle, keepPhysics)` (signatures from the official `@citizenfx/client` typings) | `resources/[domains]/fv-admin/src/client/admin/tools.ts`, `noclip.ts` |
| `SetCamActive(cam, active)`, `SetCamActiveWithInterp(camTo, camFrom, durationMs, easeLocation, easeRotation)`, `ShakeCam(cam, 'HAND_SHAKE', intensity)`, `TransitionToBlurred(ms)`, `TransitionFromBlurred(ms)`, `DisplayRadar(toggle)`, `SetEntityAlpha(entity, alpha, false)` | signatures from the official native typings `@citizenfx/client` (`natives_universal.d.ts`, generated from [docs.fivem.net/natives](https://docs.fivem.net/natives/)); used the same way by the owner's previous server (`sandbox-characters/client/nui.lua`, `spawn.lua`) |
| `GetEntityHealth`, `GetEntityMaxHealth`, `GetPedArmour` (client), `IsPauseMenuActive()` | signatures from the official `@citizenfx/client` typings; used the same way by the owner's previous server (`sandbox-hud/client/hud.lua`: health and max health minus 100, armour, the HUD hidden while the pause menu is open) |
| `SetMinimapComponentPosition(name, 'L', 'B', x, y, w, h)` (`minimap`, `minimap_mask`, `minimap_blur`), `SetScriptGfxAlign(76, 66)` (`'L'`, `'B'` char codes), `GetScriptGfxPosition(x, y)` → `[x, y]` screen fractions, `ResetScriptGfxAlign`, `IsBigmapActive`, `GetAspectRatio(false)`, `SetRadarBigmapEnabled(big, full)`, `SetBlipAlpha`, `GetNorthRadarBlip`, `SetRadarZoom`, `GetStreetNameAtCoord(x, y, z)` → `[street, cross]` hashes, `GetStreetNameFromHashKey`, `GetNameOfZone`, `GetLabelText`, `GetClockHours`, `GetClockMinutes`, `GetFirstBlipInfoId(8)` (the waypoint), `GetBlipCoords`, `GetHeadingFromVector_2d` | official `@citizenfx/client` typings; all but the clock used the same way by the owner's previous server (`sandbox-hud/client/hud.lua`, as in github.com/AutLaaw/sandbox-fivem: minimap placement on spawn, `GetMinimapAnchor`, `UpdateLocation`, the waypoint thread). The manifest's `data_file 'SCALEFORM_DLC_FILE'` for `int3232302352.gfx` is the same file's `fxmanifest.lua` |
| `GetActivePlayers`, `GetPlayerServerId`, `Player(serverId).state` (client: other players' replicated state), `IsEntityVisible`, `GetPedBoneCoords(ped, 0, 0, 0, 0)`, `World3dToScreen2d(x, y, z)` → `[onScreen, x, y]`, `GetGameplayCamFov`, `SetTextScale`, `SetTextFont`, `SetTextProportional`, `SetTextColour`, `SetTextEdge`, `SetTextDropShadow`, `SetTextOutline`, `SetTextCentre`, `BeginTextCommandDisplayText('STRING')`, `AddTextComponentSubstringPlayerName`, `EndTextCommandDisplayText(x, y)` (the current names of Sandbox's `SetTextEntry`, `AddTextComponentString`, `DrawText`), `GetFollowPedCamViewMode` (4: first person), `GetEntityForwardVector`, `IsPlayerFreeAiming(PlayerId())` | official `@citizenfx/client` typings; used the same way by the owner's previous server (`sandbox-hud/client/hud.lua`: `ShowIds`, `DrawText3D`; `client/zoom.lua`) |
| `GetEntityHeading` (client) | `resources/[domains]/fv-admin/src/client/admin/tools.ts` (the player's facing, degrees) |

## FXServer events

Real event names (what is passed to `on(...)`):

| Event | Side | Verified by |
| :--- | :--- | :--- |
| `playerConnecting` (args `name, setKickReason, deferrals`; `deferrals.defer/update/done`, wait one tick after `defer()`) | server | `packages/core-server/src/lifecycle.ts`; used in `resources/[core]/fv-core/src/server/identity/controllers/connect.ts` |
| `playerJoining` | server | `packages/core-server/src/lifecycle.ts` |
| `playerDropped` | server | `packages/core-server/src/lifecycle.ts` |
| `onResourceStart`, `onResourceStop` | server | `packages/core-server/src/lifecycle.ts` (bus aliases `resourceStart` / `resourceStop`) |
| `entityRemoved` | server | `packages/core-server/src/lifecycle.ts` |
| `txAdmin:events:scheduledRestart` (payload `{ secondsRemaining }`; closes the connect queue) | server | `packages/core-server/src/lifecycle.ts` (bus alias `txAdminScheduledRestart`) |
| `onClientResourceStart`, `onClientResourceStop` | client | `packages/core-client/src/lifecycle.ts` (bus aliases `resourceStart` / `resourceStop`) |
| `onResourceStop` | client | `resources/[domains]/fv-inventory/src/client/inventory/open.ts` |

OpenV's teardown registry uses `onResourceStop` on the server and `onClientResourceStop` on the client, as
Framework-V's lifecycle buses do.

## Convars (`server.cfg`)

| Convar | Verified by |
| :--- | :--- |
| `sv_enforceGameBuild`, `sv_stateBagStrictMode`, `sv_protectServerEntities`, `sv_filterRequestControl`, `sv_enableNetworkedSounds`, `sv_enableNetworkedScriptEntityStates` | `E:\Framework-V\server-data\server.cfg.example` |
| `mysql_connection_string`, `sv_licenseKey` | `E:\Framework-V\server-data\server.cfg.example`, `E:\Framework-V\README.md` (Running a local server) |
| `endpoint_add_tcp`, `endpoint_add_udp`, `sv_hostname`, `sv_maxclients`, `exec` | `E:\Framework-V\server-data\server.cfg.example` |
| `sv_maxclients` (read with `GetConvarInt`) | `resources/[core]/fv-core/src/server/identity/managers/queue.ts` |

## `oxmysql` exports

| Export | Verified by |
| :--- | :--- |
| `awaitConnection`, `query_async`, `single_async`, `scalar_async`, `insert_async`, `update_async`, `startTransaction` | `packages/core-server/src/db.ts` |

`startTransaction(fn)`: returning `false` or throwing rolls back, anything else commits; resolves `true` when
committed; transactions time out after 30 s (`db.ts` doc comment). Measured on this server (2026-12-10): inside
`startTransaction` the `query` callback returns rows for a `SELECT` and a result header such as
`{ affectedRows, insertId, … }` for an `INSERT`; queries issued together (`Promise.all`) on the transaction's
connection run in the order they were issued.

### Timing: one await is one server frame

FXServer's server thread runs at about 20 frames a second, and a JavaScript promise or timer resolves on the next
frame: measured on an idle server, `setTimeout(0)`, `setImmediate` and an `oxmysql` `SELECT 1` each take about 50 ms,
and 20 parallel `SELECT 1` calls also finish in about 50 ms. The database is not the bottleneck; the number of
**sequential** awaits is. Batch independent statements with `Promise.all` (inside a transaction they still run in
order), and avoid a follow-up read when the write already returns what you need (`insertId`).

## Not yet verified (do not use)

- `GetResourcePath`
- `GetResourceMetadata(…, 'ui_page', …)` as a runtime NUI check
- Runtime detection for the doctor's "OneSync on" and "Node 22" checks (which convar or native reports them)
- `sv_resourceFileDownloadTimeout` (mentioned in `whipfx.net/docs/running-whip`, but WHIP is not a verification source)
- `oxmysql` `prepare`, `transaction`, `rawExecute`, slow-query convars
- `RegisterNetEvent`, `TriggerClientEvent`, `TriggerServerEvent` (not needed: the transport uses `onNet` / `emitNet`)
- Node `fs` writes outside a resource folder under FXServer
- NUI page opening a `WebSocket` to the realtime sidecar (`ws://127.0.0.1` on the same machine, `wss://` otherwise):
  used only by Logs › Watch live, which falls back to polling when it fails; confirmed by the owner's in-game test
  of realtime slice 1, then moved up.
- NUI Chromium version (Phase 3, before relying on newer CSS): `openv-ui` logs the page's user agent on start
  (`[openv-ui] page ready: …` in the client log); until it is recorded here the page is built for `es2020`.
