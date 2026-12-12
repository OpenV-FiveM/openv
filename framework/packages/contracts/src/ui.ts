import { z } from 'zod/mini';
import { defineKeybind } from './keybinds.ts';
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
  menu: defineView('ui:menu', {
    owner: UI_RESOURCE,
    focus: 'cursor+keyboard',
    keepGameInput: false,
    layer: 'panel',
    closable: true,
  }),
  /** Character select, create and spawn, over the character service; closes when the character spawns. */
  characters: defineView('ui:characters', {
    owner: UI_RESOURCE,
    focus: 'cursor+keyboard',
    keepGameInput: false,
    layer: 'system',
    closable: false,
  }),
} as const;

export const UI_KEYBINDS = {
  /** Sandbox's menu "look around": Shift in a menu that allows it hands the camera back; this bind takes it again. */
  menuLook: defineKeybind('ui_menu_look', {
    key: 'lshift',
    pad: 'keyboard',
    description: 'Menus: look around',
  }),
  /** Sandbox's `ui_toggle` (F11): shows or hides the HUD. */
  hudToggle: defineKeybind('ui_toggle', { key: 'f11', pad: 'keyboard', description: 'HUD: show or hide' }),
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

// ---------------------------------------------------------------- settings menu

const MENU_ID = /^[a-z][a-z0-9_-]{0,47}$/;
const ITEM_ID = /^[a-z][a-z0-9_-]{0,47}-item\d{1,3}$/;
const rgbSchema = z.object({
  r: z.int().check(z.gte(0), z.lte(255)),
  g: z.int().check(z.gte(0), z.lte(255)),
  b: z.int().check(z.gte(0), z.lte(255)),
});
export type Rgb = z.infer<typeof rgbSchema>;
const itemBase = { id: z.string().check(z.regex(ITEM_ID)), disabled: z.optional(z.boolean()) };
const label = shortText(64);

/** One item of Sandbox's `sandbox-menu` (docs/reference/ui.md). */
export const menuItemSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('button'),
    ...itemBase,
    label,
    tone: z.optional(z.enum(['success', 'danger'])),
  }),
  z.object({ type: z.literal('advanced'), ...itemBase, label, secondary: shortText(32) }),
  z.object({ type: z.literal('checkbox'), ...itemBase, label, checked: z.boolean() }),
  z.object({
    type: z.literal('slider'),
    ...itemBase,
    label,
    min: z.number(),
    max: z.number(),
    step: z.optional(z.number().check(z.gt(0))),
    value: z.number(),
  }),
  z.object({
    type: z.literal('ticker'),
    ...itemBase,
    label,
    min: z.int(),
    max: z.int(),
    value: z.int(),
    /** Names for the values: `choices[value - min]`. */
    choices: z.optional(z.array(shortText(48)).check(z.maxLength(200))),
  }),
  z.object({ type: z.literal('colorPicker'), ...itemBase, value: rgbSchema }),
  z.object({
    type: z.literal('colorList'),
    ...itemBase,
    label: z.optional(label),
    colors: z
      .array(z.object({ label: shortText(32), hex: z.string().check(z.regex(/^#[0-9a-fA-F]{6}$/)) }))
      .check(z.minLength(1), z.maxLength(200)),
    value: z.int().check(z.gte(0)),
  }),
  z.object({
    type: z.literal('input'),
    ...itemBase,
    label,
    maxLength: z.int().check(z.gte(1), z.lte(1024)),
    value: z.optional(z.string().check(z.maxLength(1024))),
  }),
  z.object({
    type: z.literal('number'),
    ...itemBase,
    label,
    min: z.optional(z.number()),
    max: z.optional(z.number()),
    value: z.optional(z.number()),
  }),
  z.object({
    type: z.literal('select'),
    ...itemBase,
    label,
    options: z
      .array(z.object({ value: z.string().check(z.regex(/^[\w:.-]{1,64}$/)), label: shortText(64) }))
      .check(z.minLength(1), z.maxLength(100)),
    value: z.string(),
  }),
  z.object({
    type: z.literal('text'),
    id: z.string().check(z.regex(ITEM_ID)),
    text: z.string().check(z.minLength(1), z.maxLength(600)),
    style: z.optional(z.array(z.enum(['heading', 'large', 'center', 'pad'])).check(z.maxLength(4))),
  }),
  z.object({ type: z.literal('submenu'), ...itemBase, label, menu: z.string().check(z.regex(MENU_ID)) }),
  z.object({ type: z.literal('back'), ...itemBase, label }),
]);
export type MenuItem = z.infer<typeof menuItemSchema>;
export type MenuItemType = MenuItem['type'];

export const menuSchema = z.object({
  id: z.string().check(z.regex(MENU_ID)),
  label,
  items: z.array(menuItemSchema).check(z.maxLength(100)),
});
export type MenuData = z.infer<typeof menuSchema>;

/** A shown menu: the root and every submenu it reaches. */
export const menuTreeSchema = z.object({
  root: z.string().check(z.regex(MENU_ID)),
  menus: z.array(menuSchema).check(z.minLength(1), z.maxLength(20)),
  /** Sandbox's `canFocusBeLost`: Shift hands the camera back until `UI_KEYBINDS.menuLook`. */
  canLoseFocus: z.optional(z.boolean()),
});
export type MenuTree = z.infer<typeof menuTreeSchema>;

/** What the player did; values are checked against the item before the caller sees them. */
export type MenuEvent =
  | { kind: 'select'; menu: string; item: string; value: boolean | number | string | Rgb }
  | { kind: 'open'; menu: string; back: boolean }
  | { kind: 'close' };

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
  /** Sandbox's `ignoreModifier`: the speed modifier doesn't change this action. Server-started ones never change. */
  ignoreModifier: z.optional(z.boolean()),
});
export type ProgressOptions = z.input<typeof progressOptionsSchema>;

/**
 * Sandbox's `Progress:Modifier(percent, ms)`: client-started actions take `percent` of their duration for `ms`, one
 * modifier at a time, shown as the `prog_mod` buff. Never applies to server-started actions.
 */
export const progressModifierSchema = z.object({
  percent: z.int().check(z.gte(10), z.lte(1000)),
  ms: z.int().check(z.gte(1000), z.lte(3_600_000)),
});

export const PROGRESS_RESULTS = ['done', 'cancel', 'fail'] as const;
export type ProgressResult = (typeof PROGRESS_RESULTS)[number];

/** Client-side callbacks (Sandbox's `ProgressWithStartEvent` / `ProgressWithTickEvent`). */
export interface ProgressCallbacks {
  onStart?: () => void;
  onTick?: () => void;
  /** Milliseconds between ticks; every frame when omitted. */
  tickRate?: number;
}

// ---------------------------------------------------------------- status HUD

/** Icons a HUD status or buff may name (bundled in openv-ui). */
export const HUD_ICONS = [
  'heart',
  'shield',
  'food',
  'drink',
  'brain',
  'wind',
  'radio',
  'timer',
  'hourglass',
  'coffee',
  'cigarette',
  'stethoscope',
  'dumbbell',
  'muscle',
  'pulse',
  'zap',
  'pill',
  'skull',
  'mic',
] as const;
export type HudIcon = (typeof HUD_ICONS)[number];

const HUD_ID = /^[a-z][a-z0-9_-]{0,31}$/;
const hexColour = z.string().check(z.regex(/^#[0-9a-fA-F]{6}$/));

/** Sandbox's `Hud:RegisterStatus(name, current, max, icon, color, flash, update, options)`. */
export const hudStatusSchema = z.object({
  name: z.string().check(z.regex(HUD_ID)),
  value: z.number(),
  max: z.number().check(z.gt(0)),
  icon: z.enum(HUD_ICONS),
  color: hexColour,
  /** Blinks at 10 % or less. */
  flash: z.optional(z.boolean()),
  /** Lower first; 999 when omitted. */
  order: z.optional(z.int()),
  /** Hidden at 0. */
  hideZero: z.optional(z.boolean()),
  /** Hidden at 90 % or more. */
  hideHigh: z.optional(z.boolean()),
  /** Still shown while dead (statuses hide while dead otherwise). */
  visibleWhileDead: z.optional(z.boolean()),
  /** High is bad (stress): never blinks when low. */
  inverted: z.optional(z.boolean()),
});
export type HudStatus = z.input<typeof hudStatusSchema>;

/** `timed`: counts down `value` seconds; `value`: a 0–100 fill or a label; `permanent`: an icon until removed. */
export const HUD_BUFF_TYPES = ['timed', 'value', 'permanent'] as const;
export type HudBuffType = (typeof HUD_BUFF_TYPES)[number];

/** Sandbox's `Buffs:RegisterBuff(id, icon, color, duration, type)`. */
export const hudBuffDefSchema = z.object({
  id: z.string().check(z.regex(HUD_ID)),
  icon: z.enum(HUD_ICONS),
  color: hexColour,
  type: z.enum(HUD_BUFF_TYPES),
});
export type HudBuffDef = z.input<typeof hudBuffDefSchema>;

/** Sandbox's `Buffs:ApplyBuff` / `ApplyUniqueBuff(id, val, override, options)`. */
export const hudBuffApplySchema = z.object({
  id: z.string().check(z.regex(HUD_ID)),
  /** timed: seconds left; value: 0–100. */
  value: z.optional(z.number().check(z.gte(0), z.lte(86_400))),
  /** Sandbox's `override`: short text shown instead of the icon, e.g. `S+`. */
  label: z.optional(z.string().check(z.minLength(1), z.maxLength(6))),
  /** timed: the full length in seconds the ring is drawn against (Sandbox's `customMax`). */
  max: z.optional(z.number().check(z.gt(0), z.lte(86_400))),
  /** Replaces a running buff of the same id instead of adding another (Sandbox's `ApplyUniqueBuff`). */
  unique: z.optional(z.boolean()),
});
export type HudBuffApply = z.input<typeof hudBuffApplySchema>;

/** Buffs openv-ui defines when it starts (Sandbox registers them on spawn); removed on logout. */
export const HUD_BUILTIN_BUFFS = [
  { id: 'prog_mod', icon: 'coffee', color: '#D6451A', type: 'timed' },
  { id: 'stress_ticks', icon: 'cigarette', color: '#DE3333', type: 'timed' },
  { id: 'heal_ticks', icon: 'stethoscope', color: '#52984A', type: 'timed' },
  { id: 'armor_ticks', icon: 'dumbbell', color: '#4056B3', type: 'timed' },
] as const satisfies readonly HudBuffDef[];

/** A reason the player counts as busy for `Hud.isDisabled()` (e.g. `inventory`), held by the resource that set it. */
export const HUD_BUSY_REASON = /^[a-z][a-zA-Z0-9_-]{0,31}$/;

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
/** A page openv-ui draws onto a world object's texture (a DUI); the caller moves its cursor. */
export interface WorldScreenOptions {
  /** Which page; only the character spawn screen so far. */
  screen: 'spawn';
  /** The object's model (its texture dictionary) and the texture the page replaces. */
  model: string;
  texture: string;
  width: number;
  height: number;
  /** Spawn screen: travel times are measured from here at this speed (metres per second). */
  from: { x: number; y: number; z: number };
  speed: number;
  /** Leaving from the screen (Back) fades to black over this many milliseconds first. */
  fadeMs: number;
}

export interface UiClientExports {
  /** Sent once per resource instance by the SDK (as `sdkHello` for openv-core). */
  uiHello(instance: string): void;
  notify(options: NotifyOptions): boolean;
  notifyRemove(id: string): void;
  notifyClear(): void;
  /** Resolves when the player answers; false if declined, closed or the caller stops. */
  confirm(options: ConfirmOptions): Promise<boolean>;
  /**
   * Opens a view this resource owns (declared in contracts, rendered from its `ui/views.tsx`); null if refused.
   * The view's requests reach `onRequest`; `onClose` runs once when it closes for any reason.
   */
  viewOpen(
    viewId: string,
    props: unknown,
    onRequest: (name: string, payload: unknown) => unknown,
    onClose: () => void,
  ): number | null;
  /** Sends a message to an open view this resource opened. */
  viewPush(key: number, type: string, payload: unknown): boolean;
  viewClose(key: number): void;
  /** Hands the cursor and keyboard back to the game while the view stays on screen (`false` takes them back). */
  viewSuspend(key: number, suspended: boolean): void;
  /** Shows (or replaces) the action prompt; false if the message is refused. */
  actionShow(id: string, message: string): boolean;
  /** Hides the prompt only if `id` is the one showing. */
  actionHide(id: string): void;
  actionHideAll(): void;
  infoShow(title: string, description: string | null): boolean;
  infoClose(): void;
  infoIsOpen(): boolean;
  /** Opens a menu tree (replacing any open menu); false if refused. `onEvent` hears selects, submenu opens and the close. */
  menuShow(tree: MenuTree, onEvent: (event: MenuEvent) => void): boolean;
  /** Replaces one item of the open menu, if it is open. */
  menuUpdate(menu: string, item: MenuItem): boolean;
  menuRemove(menu: string, itemId: string): void;
  menuClose(): void;
  menuIsOpen(): boolean;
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
  /** Character select: the opening view is showing; any key or click calls `onSkip`. */
  selectIntro(active: boolean, onSkip: (() => void) | null): void;
  /** Draws a page onto a world object; false when it can't (one at a time). */
  screenOpen(options: WorldScreenOptions): boolean;
  /** The cursor on the page, in page pixels. */
  screenPointer(x: number, y: number): void;
  /** The left mouse button went down or up over the page. */
  screenButton(down: boolean): void;
  screenScroll(delta: number): void;
  screenClose(): void;
  /** Speeds up or slows down client-started progress for a while; false if refused or one is running. */
  progressModifier(percent: number, ms: number): boolean;
  /** Adds a status to the HUD, or replaces the one of that name this resource added; false if refused. */
  hudStatusSet(status: HudStatus): boolean;
  /** Changes a status's value (Sandbox's `Status:Client:Update`); false if this resource has no such status. */
  hudStatusValue(name: string, value: number): boolean;
  hudStatusRemove(name: string): void;
  /** Defines a buff this resource applies; false if refused or another resource defined the id. */
  hudBuffDefine(def: HudBuffDef): boolean;
  /** Shows a defined buff; false if refused or the id isn't defined. */
  hudBuffApply(buff: HudBuffApply): boolean;
  /** Changes the value or label of every running buff of that id. */
  hudBuffUpdate(id: string, patch: { value?: number; label?: string | null }): boolean;
  /** Removes every running buff of that id (Sandbox's `RemoveBuffType`). */
  hudBuffRemove(id: string): void;
  /** Marks the player busy for `reason`, held by this resource; `countsWhenDead` false leaves it out of `allowDead` checks. */
  hudBusy(reason: string, busy: boolean, countsWhenDead: boolean): boolean;
  /** Sandbox's `Hud:IsDisabled()`; with `allowDead`, `IsDisabledAllowDead()`. */
  hudIsDisabled(allowDead: boolean): boolean;
  /** The HUD is on screen. */
  hudIsShown(): boolean;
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
  'menuShow',
  'menuUpdate',
  'menuRemove',
  'menuClose',
  'menuIsOpen',
  'progress',
  'progressCancel',
  'progressFail',
  'progressFinish',
  'progressCurrent',
  'reset',
  'viewOpen',
  'viewPush',
  'viewClose',
  'viewSuspend',
  'selectIntro',
  'screenOpen',
  'screenPointer',
  'screenButton',
  'screenScroll',
  'screenClose',
  'progressModifier',
  'hudStatusSet',
  'hudStatusValue',
  'hudStatusRemove',
  'hudBuffDefine',
  'hudBuffApply',
  'hudBuffUpdate',
  'hudBuffRemove',
  'hudBusy',
  'hudIsDisabled',
  'hudIsShown',
] as const satisfies readonly (keyof UiClientExports)[];
