import { z } from 'zod/mini';
import { defineEvent, defineRpc } from './rpc.ts';

/**
 * openv-ui, the only NUI host (docs/03-control-plane-and-ui.md Part A, docs/reference/ui.md). Other resources reach
 * the page only through the client SDK (`Ui.*`), which calls openv-ui's exports, or from the server through the
 * events and RPCs below. The page is never a trust boundary.
 */
export const UI_RESOURCE = 'openv-ui';

export const UI_LAYERS = ['hud', 'panel', 'modal', 'system'] as const;
export type UiLayer = (typeof UI_LAYERS)[number];

/** `cursor`: mouse only; `cursor+keyboard`: the page also takes the keyboard. */
export const UI_FOCUS = ['none', 'cursor', 'cursor+keyboard'] as const;
export type UiFocus = (typeof UI_FOCUS)[number];

export interface ViewDefinition {
  kind: 'view';
  id: string;
  /** The resource whose code renders the view (built into openv-ui's bundle). */
  owner: string;
  focus: UiFocus;
  /** The game keeps keyboard input while the view is open (only if every focused view agrees). */
  keepGameInput: boolean;
  layer: UiLayer;
  /** Escape closes it (the top-most closable view only). */
  closable: boolean;
}

export const defineView = (id: string, options: Omit<ViewDefinition, 'kind' | 'id'>): ViewDefinition => ({
  kind: 'view',
  id,
  ...options,
});

/** Views openv-ui renders itself. */
export const UI_VIEWS = {
  confirm: defineView('ui:confirm', {
    owner: UI_RESOURCE,
    focus: 'cursor+keyboard',
    keepGameInput: false,
    layer: 'modal',
    closable: true,
  }),
} as const;

// ---------------------------------------------------------------- notifications

/** Sandbox's notification types (`Notification:Success/Warn/Error/Info/Standard`). */
export const NOTIFY_TYPES = ['success', 'warn', 'error', 'info', 'standard'] as const;
export type NotifyType = (typeof NOTIFY_TYPES)[number];

/** Icons a notification may name (bundled in openv-ui); without one, the type's icon shows. */
export const NOTIFY_ICONS = [
  'bank',
  'cash',
  'check',
  'alert',
  'info',
  'x',
  'drop',
  'food',
  'heart',
  'shield',
  'car',
  'phone',
  'key',
  'clock',
  'briefcase',
] as const;
export type NotifyIcon = (typeof NOTIFY_ICONS)[number];

/** Sandbox's default notification time. */
export const NOTIFY_DEFAULT_MS = 2500;

export const notifyOptionsSchema = z.object({
  type: z.enum(NOTIFY_TYPES),
  message: z.string().check(z.minLength(1), z.maxLength(256)),
  title: z.optional(z.string().check(z.minLength(1), z.maxLength(48))),
  /** Milliseconds on screen; `NOTIFY_DEFAULT_MS` when omitted. Ignored when `id` is set. */
  duration: z.optional(z.int().check(z.gte(500), z.lte(60_000))),
  /** Persistent (Sandbox `Notification.Persistent`): stays until removed by this id; the same id replaces it. */
  id: z.optional(z.string().check(z.regex(/^[a-z0-9:_-]{1,64}$/))),
  icon: z.optional(z.enum(NOTIFY_ICONS)),
});
export type NotifyOptions = z.input<typeof notifyOptionsSchema>;

// ---------------------------------------------------------------- confirm

/** Sandbox's `Confirm:Show`: a title, a description and two answers. */
export const confirmOptionsSchema = z.object({
  title: z.string().check(z.minLength(1), z.maxLength(64)),
  description: z.optional(z.string().check(z.maxLength(512))),
  accept: z.optional(z.string().check(z.minLength(1), z.maxLength(24))),
  deny: z.optional(z.string().check(z.minLength(1), z.maxLength(24))),
});
export type ConfirmOptions = z.input<typeof confirmOptionsSchema>;

// ---------------------------------------------------------------- server → client

export const UI_EVENTS = {
  /** Server → client: show a notification. */
  notify: defineEvent('ui:notify', { payload: notifyOptionsSchema }),
  /** Server → client: remove a persistent notification. */
  notifyRemove: defineEvent('ui:notifyRemove', {
    payload: z.object({ id: z.string().check(z.regex(/^[a-z0-9:_-]{1,64}$/)) }),
  }),
  /** Server → client: remove every notification. */
  notifyClear: defineEvent('ui:notifyClear', { payload: z.optional(z.null()) }),
} as const;

export const UI_RPCS = {
  /** Server → client: ask the player; `accepted` is false when they decline or close it. */
  confirm: defineRpc('ui:confirm', {
    input: confirmOptionsSchema,
    output: z.object({ accepted: z.boolean() }),
    timeoutMs: 120_000,
  }),
} as const;

// ---------------------------------------------------------------- client exports

/** openv-ui's client export surface; every call is tagged with the calling resource. */
export interface UiClientExports {
  /** Sent once per resource instance by the SDK (as `sdkHello` for openv-core). */
  uiHello(instance: string): void;
  notify(options: NotifyOptions): boolean;
  notifyRemove(id: string): void;
  notifyClear(): void;
  /** Resolves when the player answers; false if declined, closed or the caller stops. */
  confirm(options: ConfirmOptions): Promise<boolean>;
  /** Sandbox's UI reset: closes every view and notification and releases focus. */
  reset(): void;
}

export const UI_CLIENT_EXPORTS = [
  'uiHello',
  'notify',
  'notifyRemove',
  'notifyClear',
  'confirm',
  'reset',
] as const satisfies readonly (keyof UiClientExports)[];
