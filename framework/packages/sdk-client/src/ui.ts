import {
  UI_RESOURCE,
  type ConfirmOptions,
  type InputOptions,
  type InputValues,
  type ListMenus,
  type WorldScreenOptions,
  type NotifyOptions,
  type ProgressCallbacks,
  type ProgressOptions,
  type ProgressResult,
  type UiClientExports,
  type ViewDefinition,
} from '@openv/contracts';
import { INSTANCE } from './core.ts';
import { UiMenu, type MenuHandlers } from './menu.ts';

let greeted = false;

/** openv-ui's exports, or null when it isn't running (a server may run without UI). */
export function ui(): UiClientExports | null {
  const g = globalThis as unknown as { exports: Record<string, UiClientExports | undefined> };
  const api = g.exports[UI_RESOURCE];
  if (!api) return null;
  if (!greeted) {
    greeted = true;
    api.uiHello(INSTANCE);
  }
  return api;
}

/**
 * The page, through openv-ui (docs/reference/ui.md). Views this resource opens close when it stops. Without
 * openv-ui running, `notify` returns false and `confirm` resolves false.
 */
/** A module view this resource opened with `Ui.open`. */
export interface UiView {
  key: number;
  /** Sends a message the view hears through `onMessage`. */
  push(type: string, payload?: unknown): boolean;
  /** Gives the game the cursor and keys while the view stays shown; `suspend(false)` takes them back. */
  suspend(suspended: boolean): void;
  close(): void;
}

export interface UiViewHandlers {
  /** Answers the view's `request(name, payload)`; it is player input, so ask the server for anything that matters. */
  onRequest?: (name: string, payload: unknown) => unknown;
  /** Runs once when the view closes (Escape, `close()`, logout, either resource stopping). */
  onClose?: () => void;
}

export const Ui = {
  /**
   * Opens a view this resource owns: declared in contracts with `defineView` (owner = this resource) and rendered
   * from its `ui/views.tsx` (`views: true`). Null if openv-ui isn't running or refuses it.
   */
  open: (def: ViewDefinition, props: unknown = null, handlers: UiViewHandlers = {}): UiView | null => {
    const api = ui();
    const key = api?.viewOpen(
      def.id,
      props,
      handlers.onRequest ?? (() => null),
      handlers.onClose ?? (() => {}),
    );
    if (!api || key === null || key === undefined) return null;
    return {
      key,
      push: (type, payload) => api.viewPush(key, type, payload ?? null),
      suspend: (suspended) => api.viewSuspend(key, suspended),
      close: () => api.viewClose(key),
    };
  },
  /** Sandbox's notifications; with an `id` it stays until `notifyRemove(id)`. */
  notify: (options: NotifyOptions): boolean => ui()?.notify(options) ?? false,
  notifyRemove: (id: string): void => ui()?.notifyRemove(id),
  notifyClear: (): void => ui()?.notifyClear(),
  /** True only when the player accepts; false when they decline or close it. */
  confirm: async (options: ConfirmOptions): Promise<boolean> => (await ui()?.confirm(options)) ?? false,
  /**
   * Sandbox's action prompt, one at a time: `{keybind}<bind id>{/keybind}` shows the player's key for that bind,
   * `{key}X{/key}` shows X. Hidden on logout and when this resource stops.
   */
  actionShow: (id: string, message: string): boolean => ui()?.actionShow(id, message) ?? false,
  /** Hides the prompt only if `id` is the one showing. */
  actionHide: (id: string): void => ui()?.actionHide(id),
  actionHideAll: (): void => ui()?.actionHideAll(),
  /** Sandbox's info overlay: a title and description, without the cursor. */
  infoShow: (title: string, description?: string): boolean =>
    ui()?.infoShow(title, description ?? null) ?? false,
  infoClose: (): void => ui()?.infoClose(),
  infoIsOpen: (): boolean => ui()?.infoIsOpen() ?? false,
  /** Sandbox's input dialog: the answers checked against the fields, or null when cancelled or closed. */
  input: async (options: InputOptions): Promise<InputValues | null> => (await ui()?.input(options)) ?? null,
  /**
   * Sandbox's settings menu: `Ui.menu(id, label, handlers?, { canLoseFocus })`, add items, then `show()`. With
   * `canLoseFocus`, Shift hands the camera back until the look-around bind (Left Shift) is pressed again.
   */
  menu: (
    id: string,
    label: string,
    handlers?: MenuHandlers,
    options: { canLoseFocus?: boolean } = {},
  ): UiMenu => new UiMenu(id, label, ui, handlers, options.canLoseFocus),
  menuIsOpen: (): boolean => ui()?.menuIsOpen() ?? false,
  /** Sandbox's list menu: the chosen item's `value`, or null when closed. */
  listMenu: async (menus: ListMenus): Promise<string | null> => (await ui()?.listMenu(menus)) ?? null,
  /** Character select: the opening view is showing; any key or click on the page calls `onSkip`. */
  selectIntro: (active: boolean, onSkip: (() => void) | null = null): void =>
    ui()?.selectIntro(active, onSkip),
  /**
   * A page drawn onto a world object (a DUI), one at a time; this resource moves its cursor. Closed when this resource
   * stops. False if openv-ui isn't running or one is open.
   */
  screen: {
    open: (options: WorldScreenOptions): boolean => ui()?.screenOpen(options) ?? false,
    pointer: (x: number, y: number): void => ui()?.screenPointer(x, y),
    button: (down: boolean): void => ui()?.screenButton(down),
    scroll: (delta: number): void => ui()?.screenScroll(delta),
    close: (): void => ui()?.screenClose(),
  },
  /**
   * Sandbox's progress: `done`, `cancel` (cancel key, death, logout, this resource stopping) or `fail` (left the
   * vehicle, another action running). A client-side timer: for anything that must be trusted, start it from the
   * server (`Ui.progress(source, options)` in the server SDK) or check it with a timed action.
   */
  progress: async (options: ProgressOptions, callbacks?: ProgressCallbacks): Promise<ProgressResult> =>
    (await ui()?.progress(options, callbacks ?? null)) ?? 'fail',
  /** Cancels a cancelable action (any action when `force`). */
  progressCancel: (force = false): void => ui()?.progressCancel(force),
  progressFail: (): void => ui()?.progressFail(),
  progressFinish: (): void => ui()?.progressFinish(),
  progressCurrent: (): string | null => ui()?.progressCurrent() ?? null,
  /**
   * Sandbox's `Progress:Modifier(percent, ms)`: client-started actions take `percent` of their duration for `ms`
   * (shown as the `prog_mod` buff). One at a time (false while one runs); server-started actions never change.
   */
  progressModifier: (percent: number, ms: number): boolean => ui()?.progressModifier(percent, ms) ?? false,
  /** Closes every view and notification and releases the cursor (Sandbox's UI reset). */
  reset: (): void => ui()?.reset(),
};
