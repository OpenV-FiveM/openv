import {
  UI_EVENTS,
  UI_RPCS,
  type ConfirmOptions,
  type NotifyOptions,
  type ProgressOptions,
  type ProgressResult,
} from '@openv/contracts';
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
  /**
   * Runs a progress action on the player. `done` only when their game reports it finished **and** the full duration
   * passed on this server's clock; a report that comes early is `fail` and recorded as `ui:progressRejected`.
   */
  async progress(source: number, options: ProgressOptions): Promise<Result<ProgressResult, RpcFailure>> {
    const started = Date.now();
    const result = await core().rpcCall(UI_RPCS.progress.name, source, options);
    if (!result.ok) return { ok: false, reason: result.error };
    const reported = (result.data as { result: ProgressResult }).result;
    const elapsedMs = Date.now() - started;
    if (reported === 'done' && elapsedMs < options.duration) {
      core().telemetryRecord('ui:progressRejected', {
        subject: UI_RPCS.progress.name,
        data: { source, label: options.label, durationMs: options.duration, elapsedMs },
      });
      return { ok: true, value: 'fail' };
    }
    return { ok: true, value: reported };
  },
};
