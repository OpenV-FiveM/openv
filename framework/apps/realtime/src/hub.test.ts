import { describe, expect, it } from 'vitest';
import { CLOSE, FIRST_MESSAGE_MS, Hub, type Peer } from './hub.ts';

const SECRET = 'a-long-shared-secret-for-tests';
const TICKET = 'T'.repeat(43);

function peer(local = true) {
  const p = {
    local,
    sent: [] as unknown[],
    closedWith: null as number | null,
    send(text: string) {
      p.sent.push(JSON.parse(text));
    },
    close(code: number) {
      p.closedWith = code;
    },
  };
  return p satisfies Peer;
}

function setup() {
  let now = 1_000;
  const hub = new Hub({ secret: SECRET, now: () => now });
  const link = peer();
  hub.opened(link);
  hub.message(link, JSON.stringify({ type: 'hello', secret: SECRET }));
  const mint = (ticket = TICKET, sessionId = 's1', topics = ['telemetry']) =>
    hub.message(
      link,
      JSON.stringify({ type: 'ticket', ticket, sessionId, accountId: 1, topics, expiresAt: now + 30_000 }),
    );
  const screen = (ticket = TICKET) => {
    const p = peer(false);
    hub.opened(p);
    hub.message(p, JSON.stringify({ type: 'auth', ticket }));
    return p;
  };
  return { hub, link, mint, screen, advance: (ms: number) => (now += ms) };
}

describe('realtime hub', () => {
  it('welcomes the link only with the right secret, from this machine', () => {
    const hub = new Hub({ secret: SECRET, now: () => 0 });
    const wrong = peer();
    hub.opened(wrong);
    hub.message(wrong, JSON.stringify({ type: 'hello', secret: 'nope' }));
    expect(wrong.closedWith).toBe(CLOSE.badSecret);
    const remote = peer(false);
    hub.opened(remote);
    hub.message(remote, JSON.stringify({ type: 'hello', secret: SECRET }));
    expect(remote.closedWith).toBe(CLOSE.badSecret);
    const good = peer();
    hub.opened(good);
    hub.message(good, JSON.stringify({ type: 'hello', secret: SECRET }));
    expect(good.sent[0]).toEqual({ type: 'welcome' });
    expect(hub.linked).toBe(true);
  });

  it('accepts a ticket once and tells the link which topics are wanted', () => {
    const { link, mint, screen } = setup();
    mint();
    const s = screen();
    expect(s.sent[0]).toEqual({ type: 'ready', topics: ['telemetry'] });
    expect(link.sent).toContainEqual({ type: 'interest', topics: ['telemetry'] });
    expect(screen().closedWith).toBe(CLOSE.refused);
  });

  it('refuses unknown, reused and expired tickets and reports them as counts', () => {
    const { hub, link, mint, screen, advance } = setup();
    expect(screen('U'.repeat(43)).closedWith).toBe(CLOSE.refused);
    mint();
    screen();
    expect(screen().closedWith).toBe(CLOSE.refused);
    mint('E'.repeat(43));
    advance(31_000);
    expect(screen('E'.repeat(43)).closedWith).toBe(CLOSE.refused);
    link.sent.length = 0;
    hub.reportRefusals();
    expect(link.sent).toEqual(
      expect.arrayContaining([
        { type: 'refused', reason: 'unknown', count: 1 },
        { type: 'refused', reason: 'reused', count: 1 },
        { type: 'refused', reason: 'expired', count: 1 },
      ]),
    );
  });

  it('forwards publishes to subscribed screens only', () => {
    const { hub, link, mint, screen } = setup();
    mint(TICKET, 's1', ['telemetry']);
    const s = screen();
    const event = { stream: 'ledger', name: 'ledger:transferred' };
    hub.message(link, JSON.stringify({ type: 'publish', topic: 'telemetry', data: event }));
    expect(s.sent).toContainEqual({ type: 'message', topic: 'telemetry', data: event });
    hub.message(link, JSON.stringify({ type: 'topics', sessionId: 's1', topics: ['telemetry'] }));
    hub.message(s as never, JSON.stringify({ type: 'publish', topic: 'telemetry', data: {} }));
    expect(s.sent.filter((m) => (m as { type: string }).type === 'message')).toHaveLength(1);
  });

  it('closes a screen when its session ends or loses every topic, and drops late connections', () => {
    const { hub, link, mint, screen, advance } = setup();
    mint(TICKET, 's1');
    const s = screen();
    hub.message(link, JSON.stringify({ type: 'end', sessionId: 's1' }));
    expect(s.closedWith).toBe(CLOSE.ended);
    mint('B'.repeat(43), 's2');
    const t = screen('B'.repeat(43));
    hub.message(link, JSON.stringify({ type: 'topics', sessionId: 's2', topics: [] }));
    expect(t.closedWith).toBe(CLOSE.ended);
    const silent = peer(false);
    hub.opened(silent);
    advance(FIRST_MESSAGE_MS);
    hub.sweep();
    expect(silent.closedWith).toBe(CLOSE.refused);
  });

  it('closes every screen when the game server link goes away', () => {
    const { hub, link, mint, screen } = setup();
    mint();
    const s = screen();
    hub.closed(link);
    expect(s.closedWith).toBe(CLOSE.linkLost);
    expect(hub.linked).toBe(false);
  });

  it('keeps topics apart: a Players viewer gets no log events', () => {
    const { hub, link, mint, screen } = setup();
    mint(TICKET, 's1', ['sessions']);
    const players = screen();
    hub.message(link, JSON.stringify({ type: 'publish', topic: 'telemetry', data: { name: 'x' } }));
    hub.message(link, JSON.stringify({ type: 'publish', topic: 'sessions', data: { change: 'joined' } }));
    const got = players.sent.filter((m) => (m as { type: string }).type === 'message');
    expect(got).toEqual([{ type: 'message', topic: 'sessions', data: { change: 'joined' } }]);
  });
});
