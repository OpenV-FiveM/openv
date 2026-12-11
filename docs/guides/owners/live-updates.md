---
title: Live updates
description: Run the optional live updates service so staff screens update the moment something happens.
sidebar:
  order: 7
---

# Live updates

OpenV can run a small extra service beside your game server so staff screens update the moment something happens.
Today that is **Logs › Watch live**, the **Players** list (the moment someone joins, leaves or changes character)
and **Doctor** (when a check changes). It is optional: without it, Watch live checks every 3 seconds, Players every
15 seconds, and Doctor when you press Run again.

The service never touches your database and never decides anything. It only passes messages from the game server
to the staff screens allowed to see them.

## Run it on the same machine (simplest)

1. Pick a secret: any long random text, at least 16 characters.
2. Add to `server.cfg`:

   ```text
   set openv_realtime_url "ws://127.0.0.1:30125"
   set openv_realtime_secret "<your secret>"
   ```

3. Start the service from the `framework` folder, with the same secret:

   ```text
   OPENV_REALTIME_SECRET="<your secret>" pnpm realtime
   ```

   On Windows PowerShell: `$env:OPENV_REALTIME_SECRET="<your secret>"; pnpm realtime`.
   It prints `OpenV realtime sidecar listening on ws://127.0.0.1:30125`.

4. Restart `openv-core` (or the server) and run `doctor`. **Live updates service** says **connected**.

You can start the service before or after the game server; each finds the other within 30 seconds.

## Players on other machines

Staff whose game runs on another computer connect to the service over the internet, so it needs a secure address:

1. Put the service behind a reverse proxy with HTTPS (for example Caddy or nginx), forwarding WebSocket traffic to
   `127.0.0.1:30125`, at an address such as `live.example.com`.
2. Add `set openv_realtime_public_url "wss://live.example.com"` to `server.cfg`.

The game server still connects on `127.0.0.1`; only staff screens use the public address.

## Check it works

1. Open **Logs** and press **Watch live**. The line under the title says new events appear "as they happen".
2. Do something that is logged, such as opening a player's page or publishing a setting: it appears at the top
   straight away.

If the line says "every few seconds" instead, the screen could not use the service and fell back. Run `doctor` to
see why.

## Keep it safe

- Keep the secret in `server.cfg` and the service's environment only; never share or commit it.
- Leave `OPENV_REALTIME_HOST` at its default (`127.0.0.1`) unless a reverse proxy is in front.
- Staff only ever receive what their own permissions allow, and lose it the moment a permission is taken away.
  Refused connections show in **Logs** under Security as "Live connection refused".

All settings: [Realtime Reference](/reference/realtime/).
