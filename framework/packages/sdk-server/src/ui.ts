import { UI_EVENTS, UI_RPCS, type ConfirmOptions, type NotifyOptions } from '@openv/contracts';
import type { RegisterFailure, Result, RpcFailure } from '@openv/contracts';
import { core } from './core.ts';

/** One player's page, through openv-ui's client (docs/reference/ui.md). Payloads are checked against the contracts. */
export const Ui = {
  notify: (source: number, options: NotifyOptions): Result<true, RegisterFailure | 'no_session'> =>
    core().rpcEmit(UI_EVENTS.notify.name, source, options),
  notifyRemove: (source: number, id: string): Result<true, RegisterFailure | 'no_session'> =>
    core().rpcEmit(UI_EVENTS.notifyRemove.name, source, { id }),
  notifyClear: (source: number): Result<true, RegisterFailure | 'no_session'> =>
    core().rpcEmit(UI_EVENTS.notifyClear.name, source, null),
  /** The player's answer; a failure when they can't be asked (offline, no openv-ui, timeout after 2 minutes). */
  async confirm(source: number, options: ConfirmOptions): Promise<Result<boolean, RpcFailure>> {
    const result = await core().rpcCall(UI_RPCS.confirm.name, source, options);
    if (!result.ok) return { ok: false, reason: result.error };
    return { ok: true, value: Boolean((result.data as { accepted?: unknown }).accepted) };
  },
};
