import { UI_RESOURCE, type ConfirmOptions, type NotifyOptions, type UiClientExports } from '@openv/contracts';
import { INSTANCE } from './core.ts';

let greeted = false;

/** openv-ui's exports, or null when it isn't running (a server may run without UI). */
function ui(): UiClientExports | null {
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
export const Ui = {
  /** Sandbox's notifications; with an `id` it stays until `notifyRemove(id)`. */
  notify: (options: NotifyOptions): boolean => ui()?.notify(options) ?? false,
  notifyRemove: (id: string): void => ui()?.notifyRemove(id),
  notifyClear: (): void => ui()?.notifyClear(),
  /** True only when the player accepts; false when they decline or close it. */
  confirm: async (options: ConfirmOptions): Promise<boolean> => (await ui()?.confirm(options)) ?? false,
  /** Closes every view and notification and releases the cursor (Sandbox's UI reset). */
  reset: (): void => ui()?.reset(),
};
