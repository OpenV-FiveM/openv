import { timingSafeEqual } from 'node:crypto';
import {
  REALTIME_REFUSALS,
  clientToSidecarSchema,
  linkToSidecarSchema,
  type RealtimeTopic,
  type SidecarToClient,
  type SidecarToLink,
} from '@openv/contracts';

// docs/06-realtime-sidecar.md: routes messages between openv-core's link and staff screens. Decides nothing.

export interface Peer {
  send(text: string): void;
  close(code: number, reason: string): void;
  /** The connection comes from this machine (only such a peer may be the link). */
  local: boolean;
}

export const CLOSE = {
  badSecret: 4001,
  refused: 4002,
  linkLost: 4003,
  ended: 4004,
  replaced: 4005,
  late: 4006,
  noise: 4007,
} as const;

/** Time a new connection has to say who it is. */
export const FIRST_MESSAGE_MS = 5_000;
const MAX_CLIENT_MESSAGES = 3;

type Refusal = (typeof REALTIME_REFUSALS)[number];
interface Ticket {
  sessionId: string;
  topics: RealtimeTopic[];
  expiresAt: number;
}
interface Pending {
  openedAt: number;
}
interface Client {
  sessionId: string;
  topics: Set<RealtimeTopic>;
  messages: number;
}

export class Hub {
  private link: Peer | null = null;
  private readonly pending = new Map<Peer, Pending>();
  private readonly clients = new Map<Peer, Client>();
  private readonly tickets = new Map<string, Ticket>();
  private readonly used = new Map<string, number>();
  private readonly refusals = new Map<Refusal, number>();
  private interest = '';

  constructor(private readonly options: { secret: string; now: () => number; remoteLink?: boolean }) {}

  get linked(): boolean {
    return this.link !== null;
  }

  get viewers(): number {
    return this.clients.size;
  }

  opened(peer: Peer): void {
    this.pending.set(peer, { openedAt: this.options.now() });
  }

  message(peer: Peer, raw: string): void {
    if (peer === this.link) return this.fromLink(raw);
    const client = this.clients.get(peer);
    if (client) {
      if (++client.messages > MAX_CLIENT_MESSAGES) peer.close(CLOSE.noise, 'screens only listen');
      return;
    }
    if (!this.pending.delete(peer)) return;
    const parsed = parse(raw);
    const hello = linkToSidecarSchema.safeParse(parsed);
    if (hello.success && hello.data.type === 'hello') return this.hello(peer, hello.data.secret);
    const auth = clientToSidecarSchema.safeParse(parsed);
    if (!auth.success) return this.refuse(peer, 'malformed');
    this.auth(peer, auth.data.ticket);
  }

  closed(peer: Peer): void {
    this.pending.delete(peer);
    if (this.clients.delete(peer)) return this.sendInterest();
    if (peer !== this.link) return;
    this.link = null;
    this.interest = '';
    this.tickets.clear();
    for (const p of this.clients.keys()) p.close(CLOSE.linkLost, 'the game server went away');
    this.clients.clear();
  }

  /** Run every second: forgets old tickets and drops connections that never said who they are. */
  sweep(): void {
    const now = this.options.now();
    for (const [ticket, t] of this.tickets)
      if (t.expiresAt <= now) {
        this.tickets.delete(ticket);
        this.used.set(ticket, now + 60_000);
      }
    for (const [ticket, until] of this.used) if (until <= now) this.used.delete(ticket);
    for (const [peer, p] of this.pending)
      if (now - p.openedAt >= FIRST_MESSAGE_MS) {
        this.pending.delete(peer);
        this.refuse(peer, 'late');
      }
  }

  /** Reports refused connections to openv-core, at most once per call (every few seconds), as counts. */
  reportRefusals(): void {
    if (!this.link) return this.refusals.clear();
    for (const [reason, count] of this.refusals) this.toLink({ type: 'refused', reason, count });
    this.refusals.clear();
  }

  private hello(peer: Peer, secret: string): void {
    if (!(peer.local || this.options.remoteLink) || !same(secret, this.options.secret))
      return peer.close(CLOSE.badSecret, 'wrong secret');
    if (this.link && this.link !== peer) {
      const old = this.link;
      this.closed(old);
      old.close(CLOSE.replaced, 'a new game server link replaced this one');
    }
    this.link = peer;
    this.toLink({ type: 'welcome' });
    this.interest = '';
    this.sendInterest();
  }

  private auth(peer: Peer, ticket: string): void {
    const t = this.tickets.get(ticket);
    if (!t) return this.refuse(peer, this.used.has(ticket) ? 'reused' : 'unknown');
    this.tickets.delete(ticket);
    this.used.set(ticket, this.options.now() + 60_000);
    if (t.expiresAt <= this.options.now()) return this.refuse(peer, 'expired');
    this.clients.set(peer, { sessionId: t.sessionId, topics: new Set(t.topics), messages: 0 });
    toClient(peer, { type: 'ready', topics: t.topics });
    this.sendInterest();
  }

  private fromLink(raw: string): void {
    const message = linkToSidecarSchema.safeParse(parse(raw));
    if (!message.success) return;
    const m = message.data;
    if (m.type === 'ticket') {
      this.tickets.set(m.ticket, { sessionId: m.sessionId, topics: m.topics, expiresAt: m.expiresAt });
    } else if (m.type === 'topics') {
      for (const [peer, c] of this.clients) {
        if (c.sessionId !== m.sessionId) continue;
        if (m.topics.length === 0) {
          this.clients.delete(peer);
          peer.close(CLOSE.ended, 'no longer allowed');
          continue;
        }
        c.topics = new Set(m.topics);
        toClient(peer, { type: 'topics', topics: m.topics });
      }
      this.sendInterest();
    } else if (m.type === 'end') {
      for (const [ticket, t] of this.tickets) if (t.sessionId === m.sessionId) this.tickets.delete(ticket);
      for (const [peer, c] of this.clients)
        if (c.sessionId === m.sessionId) {
          this.clients.delete(peer);
          peer.close(CLOSE.ended, 'the session ended');
        }
      this.sendInterest();
    } else if (m.type === 'publish') {
      const text = JSON.stringify({
        type: 'message',
        topic: m.topic,
        data: m.data,
      } satisfies SidecarToClient);
      for (const [peer, c] of this.clients) if (c.topics.has(m.topic)) peer.send(text);
    }
  }

  private refuse(peer: Peer, reason: Refusal): void {
    this.refusals.set(reason, (this.refusals.get(reason) ?? 0) + 1);
    peer.close(CLOSE.refused, reason);
  }

  private sendInterest(): void {
    const topics = [...new Set([...this.clients.values()].flatMap((c) => [...c.topics]))].sort();
    const key = topics.join();
    if (!this.link || key === this.interest) return;
    this.interest = key;
    this.toLink({ type: 'interest', topics });
  }

  private toLink(message: SidecarToLink): void {
    this.link?.send(JSON.stringify(message));
  }
}

function parse(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function same(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function toClient(peer: Peer, message: SidecarToClient): void {
  peer.send(JSON.stringify(message));
}
