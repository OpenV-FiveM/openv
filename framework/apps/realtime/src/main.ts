import { WebSocketServer } from 'ws';
import { Hub, type Peer } from './hub.ts';

// docs/06-realtime-sidecar.md. Settings come from the environment (docs/reference/realtime.md).

const secret = process.env['OPENV_REALTIME_SECRET'] ?? '';
const host = process.env['OPENV_REALTIME_HOST'] ?? '127.0.0.1';
const port = Number(process.env['OPENV_REALTIME_PORT'] ?? 30125);
const remoteLink = process.env['OPENV_REALTIME_REMOTE_LINK'] === '1';

if (secret.length < 16) {
  console.error(
    'OPENV_REALTIME_SECRET must be set to at least 16 characters (the same as openv_realtime_secret).',
  );
  process.exit(1);
}

const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const hub = new Hub({ secret, now: () => Date.now(), remoteLink });
const server = new WebSocketServer({ host, port, maxPayload: 64 * 1024 });

server.on('connection', (socket, request) => {
  const peer: Peer = {
    local: LOOPBACK.has(request.socket.remoteAddress ?? ''),
    send: (text) => socket.send(text),
    close: (code, reason) => socket.close(code, reason),
  };
  hub.opened(peer);
  socket.on('message', (data, binary) => {
    if (!binary) hub.message(peer, data.toString());
  });
  socket.on('close', () => hub.closed(peer));
  socket.on('error', () => socket.terminate());
});

const sweep = setInterval(() => hub.sweep(), 1_000);
const report = setInterval(() => hub.reportRefusals(), 5_000);

server.on('listening', () => {
  console.log(`OpenV realtime sidecar listening on ws://${host}:${port}`);
  if (remoteLink)
    console.warn('OPENV_REALTIME_REMOTE_LINK=1: the game server link is accepted from other machines.');
});

function stop() {
  clearInterval(sweep);
  clearInterval(report);
  for (const client of server.clients) client.close(1001, 'sidecar stopping');
  server.close(() => process.exit(0));
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
