// @openv/sdk-client: the only API a module's client code uses (docs/reference/sdk.md).
import { CHARACTER_STATE_KEY } from '@openv/contracts';
import type {
  ActiveCharacter,
  CallResult,
  KeybindDefinition,
  KeyEdge,
  EventDefinition,
  HandlerOutcome,
  RegisterFailure,
  Result,
  RpcDefinition,
} from '@openv/contracts';
import type { z } from 'zod/mini';
import { core } from './core.ts';

export { Ui, type UiView, type UiViewHandlers } from './ui.ts';
export { UiMenu, type MenuHandlers, type MenuPatch } from './menu.ts';
export { Hud } from './hud.ts';

const guard =
  <T>(name: string, run: (input: never) => T | Promise<T>) =>
  async (input: unknown): Promise<HandlerOutcome> => {
    try {
      return { ok: true, value: await run(input as never) };
    } catch (error) {
      console.error(`[${GetCurrentResourceName()}] handler for ${name} failed: ${String(error)}`);
      return { ok: false };
    }
  };

export const Rpc = {
  /** Calls a client → server RPC; the server resolves who you are, never trust anything else. */
  call<D extends RpcDefinition>(
    def: D,
    input: z.input<D['input']>,
  ): Promise<CallResult<z.output<D['output']>>> {
    return core().rpcCall(def.name, input) as Promise<CallResult<z.output<D['output']>>>;
  },
  emit<D extends EventDefinition>(def: D, payload: z.input<D['payload']>): Result<true, RegisterFailure> {
    return core().rpcEmit(def.name, payload);
  },
  /** Answers a server → client RPC. */
  register<D extends RpcDefinition>(
    def: D,
    handler: (input: z.output<D['input']>) => z.input<D['output']> | Promise<z.input<D['output']>>,
  ): Result<true, RegisterFailure> {
    return core().rpcRegister(def.name, guard(def.name, handler));
  },
  /** Listens to a server → client event. */
  on<D extends EventDefinition>(
    def: D,
    handler: (payload: z.output<D['payload']>) => void | Promise<void>,
  ): Result<true, RegisterFailure> {
    return core().rpcOn(def.name, guard(def.name, handler));
  },
};

/** A UX hint only: the server decides who is in a zone. */
export const Zones = {
  inside: (): string[] => core().zonesInside(),
  contains: (id: string): boolean => core().zonesContain(id),
};

/** Replicated state is read-only on the client: only the server writes it. */
export const State = {
  player: <T = unknown>(key: string): T | undefined => LocalPlayer.state[key] as T | undefined,
  global: <T = unknown>(key: string): T | undefined => GlobalState[key] as T | undefined,
};

/**
 * Declared keybinds (@openv/contracts). They only fire while a character is in play; handlers leave with this
 * resource. Players rebind them in Settings → Key Bindings → FiveM.
 */
export const Keybinds = {
  /** Claims a bind for this resource; `down` / `up` replace any handlers it had. */
  add: (def: KeybindDefinition, down?: () => void, up?: () => void): Result<true, 'unknown_name'> =>
    core().keybindAdd(def.id, down ?? null, up ?? null),
  /** Listens to a bind another resource owns, e.g. `KERNEL_KEYBINDS.cancel`. */
  on: (def: KeybindDefinition, edge: KeyEdge, handler: () => void): Result<true, 'unknown_name'> =>
    core().keybindOn(def.id, edge, handler),
  /** No argument: every bind; ids: exactly those (replacing the previous list). */
  disable: (ids?: string[]): void => core().keybindsDisable(ids ?? null),
  enable: (): void => core().keybindsEnable(),
  /** The player's key for a bind (a definition or its id), for prompts ("Press G"), or null. */
  keyOf: (def: KeybindDefinition | string): string | null =>
    core().keybindKey(typeof def === 'string' ? def : def.id),
};

export const Characters = {
  /** The character this player is playing (from the kernel's player state), or null while selecting. */
  local: (): ActiveCharacter | null =>
    (LocalPlayer.state[CHARACTER_STATE_KEY] as ActiveCharacter | null) ?? null,
  /** Character select: tells scenes which card is highlighted (a hint only; the server never reads it). */
  focus: (id: number | null): void => core().characterFocus(id),
  /** Runs now with the highlighted card and on every change, until this resource stops. */
  onFocus: (handler: (id: number | null) => void): void => core().characterOnFocus(handler),
};
