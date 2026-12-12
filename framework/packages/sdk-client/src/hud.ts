import type { HudBuffApply, HudBuffDef, HudStatus } from '@openv/contracts';
import { ui } from './ui.ts';

/**
 * Sandbox's status HUD (docs/reference/ui.md): statuses and buffs this resource adds leave with it, and busy reasons
 * it holds are released when it stops. Without openv-ui running every call returns false.
 */
export const Hud = {
  /** Adds a ring, or replaces the one of that name this resource added (Sandbox's `Hud:RegisterStatus`). */
  setStatus: (status: HudStatus): boolean => ui()?.hudStatusSet(status) ?? false,
  /** Changes a status's value (Sandbox's `Status:Client:Update`). */
  statusValue: (name: string, value: number): boolean => ui()?.hudStatusValue(name, value) ?? false,
  removeStatus: (name: string): void => ui()?.hudStatusRemove(name),
  /** Sandbox's `Buffs:RegisterBuff`; any resource may then apply the id. */
  defineBuff: (def: HudBuffDef): boolean => ui()?.hudBuffDefine(def) ?? false,
  /** Sandbox's `ApplyBuff` (or `ApplyUniqueBuff` with `unique: true`). */
  applyBuff: (buff: HudBuffApply): boolean => ui()?.hudBuffApply(buff) ?? false,
  /** Changes every running buff of that id; `label: null` removes its label. */
  updateBuff: (id: string, patch: { value?: number; label?: string | null }): boolean =>
    ui()?.hudBuffUpdate(id, patch) ?? false,
  /** Sandbox's `RemoveBuffType`. */
  removeBuff: (id: string): void => ui()?.hudBuffRemove(id),
  /**
   * Marks the player busy (inventory open, cuffed, …) for `Hud.isDisabled()`. `countsWhenDead: false` (escorted)
   * leaves the reason out of `isDisabled({ allowDead: true })`.
   */
  busy: (reason: string, busy: boolean, options: { countsWhenDead?: boolean } = {}): boolean =>
    ui()?.hudBusy(reason, busy, options.countsWhenDead !== false) ?? false,
  /**
   * Sandbox's `Hud:IsDisabled()`: dead, in a progress action, or busy. `allowDead` (`IsDisabledAllowDead`) ignores
   * death, the action and reasons that don't count while dead. A client-side hint: the server decides.
   */
  isDisabled: (options: { allowDead?: boolean } = {}): boolean =>
    ui()?.hudIsDisabled(options.allowDead === true) ?? false,
  isShown: (): boolean => ui()?.hudIsShown() ?? false,
};
