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
  input: defineView('ui:input', {
    owner: UI_RESOURCE,
    focus: 'cursor+keyboard',
    keepGameInput: false,
    layer: 'modal',
    closable: true,
  }),
  list: defineView('ui:list', {
    owner: UI_RESOURCE,
    focus: 'cursor+keyboard',
    keepGameInput: false,
    layer: 'panel',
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

// ---------------------------------------------------------------- action prompts and info overlay

export const PROMPT_ID = /^[a-z0-9:_-]{1,64}$/;
/**
 * Sandbox's action prompt: one at a time, bottom centre. In the message, `{keybind}<bind id>{/keybind}` becomes a key
 * cap with the player's key for that bind, and `{key}X{/key}` a key cap with X.
 */
export const actionPromptSchema = z.object({
  id: z.string().check(z.regex(PROMPT_ID)),
  message: z.string().check(z.minLength(1), z.maxLength(160)),
});

/** Sandbox's info overlay: a title and a description, shown without taking the cursor. */
export const infoOverlaySchema = z.object({
  title: z.string().check(z.minLength(1), z.maxLength(64)),
  description: z.optional(z.string().check(z.maxLength(600))),
});

// ---------------------------------------------------------------- input

const FIELD_ID = /^[a-z][a-zA-Z0-9_]{0,31}$/;
const shortText = (max: number) => z.string().check(z.minLength(1), z.maxLength(max));

/** One field of Sandbox's `Input:Show`. */
export const inputFieldSchema = z.object({
  id: z.string().check(z.regex(FIELD_ID)),
  type: z.enum(['text', 'number', 'multiline', 'select']),
  label: z.optional(shortText(48)),
  placeholder: z.optional(shortText(64)),
  /** Starting value (Sandbox's `defaultValue` / `value`). */
  value: z.optional(z.union([z.string().check(z.maxLength(1000)), z.number()])),
  /** Shown but not editable (Sandbox's `disabled`). */
  disabled: z.optional(z.boolean()),
  /** An empty answer is refused. */
  required: z.optional(z.boolean()),
  /** number: inclusive bounds; whole numbers unless `decimals`. */
  min: z.optional(z.number()),
  max: z.optional(z.number()),
  decimals: z.optional(z.boolean()),
  /** text / multiline: at most this many characters (default 255; multiline 1000). */
  maxLength: z.optional(z.int().check(z.gte(1), z.lte(1000))),
  /** select: the choices. */
  options: z.optional(
    z
      .array(z.object({ value: z.string().check(z.regex(/^[\w:.-]{1,64}$/)), label: shortText(64) }))
      .check(z.minLength(1), z.maxLength(50)),
  ),
});
export type InputField = z.input<typeof inputFieldSchema>;

export const inputOptionsSchema = z.object({
  title: shortText(64),
  /** Sandbox's label under the title. */
  label: z.optional(shortText(128)),
  fields: z.array(inputFieldSchema).check(z.minLength(1), z.maxLength(8)),
  submit: z.optional(shortText(24)),
  cancel: z.optional(shortText(24)),
});
export type InputOptions = z.input<typeof inputOptionsSchema>;
/** Answers by field id: numbers for `number` fields, strings otherwise (`''` when left empty). */
export type InputValues = Record<string, string | number>;

// ---------------------------------------------------------------- list menu

/** One item of Sandbox's `ListMenu:Show`: chooses its `value`, or opens `submenu`. */
export const listItemSchema = z.object({
  label: shortText(64),
  description: z.optional(z.string().check(z.maxLength(160))),
  icon: z.optional(z.enum(NOTIFY_ICONS)),
  disabled: z.optional(z.boolean()),
  value: z.optional(z.string().check(z.regex(/^[\w:.-]{1,64}$/))),
  submenu: z.optional(z.string().check(z.regex(FIELD_ID))),
});
export type ListItem = z.input<typeof listItemSchema>;

/** Menus by id; the menu opens at `main`. */
export const listMenusSchema = z.record(
  z.string().check(z.regex(FIELD_ID)),
  z.object({
    label: shortText(64),
    items: z.array(listItemSchema).check(z.minLength(1), z.maxLength(50)),
  }),
);
export type ListMenus = z.input<typeof listMenusSchema>;

// ---------------------------------------------------------------- progress

const vector = z.object({ x: z.number(), y: z.number(), z: z.number() });
const GAME_NAME = /^[A-Za-z0-9_@.-]{1,128}$/;

/** A prop held during the action (Sandbox's `prop` / `propTwo`), on a ped bone (default 60309, left hand). */
export const progressPropSchema = z.object({
  model: z.string().check(z.regex(GAME_NAME)),
  bone: z.optional(z.int().check(z.nonnegative())),
  offset: z.optional(vector),
  rotation: z.optional(vector),
});

/** Sandbox's control groups (movement, car movement, mouse look, combat). */
export const progressControlsSchema = z.object({
  movement: z.optional(z.boolean()),
  carMovement: z.optional(z.boolean()),
  mouse: z.optional(z.boolean()),
  combat: z.optional(z.boolean()),
});

/** Sandbox's `Progress:Progress` options. Defaults: cancelable, disarms, not while dead. */
export const progressOptionsSchema = z.object({
  /** Sandbox's action name (`CurrentAction`). */
  name: z.optional(z.string().check(z.regex(/^[a-z0-9:_-]{1,64}$/))),
  label: z.string().check(z.minLength(1), z.maxLength(64)),
  duration: z.int().check(z.gte(100), z.lte(600_000)),
  canCancel: z.optional(z.boolean()),
  useWhileDead: z.optional(z.boolean()),
  disarm: z.optional(z.boolean()),
  /** The player must be in a vehicle the whole time (it fails when they leave). */
  vehicle: z.optional(z.boolean()),
  controls: z.optional(progressControlsSchema),
  animation: z.optional(
    z.union([
      z.object({
        dict: z.string().check(z.regex(GAME_NAME)),
        clip: z.string().check(z.regex(GAME_NAME)),
        flags: z.optional(z.int()),
      }),
      z.object({ scenario: z.string().check(z.regex(GAME_NAME)) }),
    ]),
  ),
  props: z.optional(z.array(progressPropSchema).check(z.maxLength(2))),
});
export type ProgressOptions = z.input<typeof progressOptionsSchema>;

export const PROGRESS_RESULTS = ['done', 'cancel', 'fail'] as const;
export type ProgressResult = (typeof PROGRESS_RESULTS)[number];

/** Client-side callbacks (Sandbox's `ProgressWithStartEvent` / `ProgressWithTickEvent`). */
export interface ProgressCallbacks {
  onStart?: () => void;
  onTick?: () => void;
  /** Milliseconds between ticks; every frame when omitted. */
  tickRate?: number;
}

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
  /** Server → client: run a progress action; the server SDK also checks the duration on its own clock. */
  progress: defineRpc('ui:progress', {
    input: progressOptionsSchema,
    output: z.object({ result: z.enum(PROGRESS_RESULTS) }),
    timeoutMs: 630_000,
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
  /** Shows (or replaces) the action prompt; false if the message is refused. */
  actionShow(id: string, message: string): boolean;
  /** Hides the prompt only if `id` is the one showing. */
  actionHide(id: string): void;
  actionHideAll(): void;
  infoShow(title: string, description: string | null): boolean;
  infoClose(): void;
  infoIsOpen(): boolean;
  /** The answers, or null when cancelled or closed. */
  input(options: InputOptions): Promise<InputValues | null>;
  /** The chosen item's `value`, or null when closed. */
  listMenu(menus: ListMenus): Promise<string | null>;
  /** Resolves with how it ended; a second action while one runs is refused (`fail`). */
  progress(options: ProgressOptions, callbacks: ProgressCallbacks | null): Promise<ProgressResult>;
  /** Sandbox: cancels only a cancelable action unless forced. */
  progressCancel(force: boolean): void;
  progressFail(): void;
  /** The action counts as done now. */
  progressFinish(): void;
  /** The running action's `name`, or null. */
  progressCurrent(): string | null;
  /** Sandbox's UI reset: closes every view and notification and releases focus. */
  reset(): void;
}

export const UI_CLIENT_EXPORTS = [
  'uiHello',
  'notify',
  'notifyRemove',
  'notifyClear',
  'confirm',
  'actionShow',
  'actionHide',
  'actionHideAll',
  'infoShow',
  'infoClose',
  'infoIsOpen',
  'input',
  'listMenu',
  'progress',
  'progressCancel',
  'progressFail',
  'progressFinish',
  'progressCurrent',
  'reset',
] as const satisfies readonly (keyof UiClientExports)[];
