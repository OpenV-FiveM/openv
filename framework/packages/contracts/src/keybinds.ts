/**
 * Keybinds (docs/reference/keybinds.md). Every id is declared here, like RPC names: FiveM saves a player's rebind
 * under the command `+<id>`, so an id must never change. Pattern: Framework-V `fv-core/src/client/keybinds/`.
 */

/** RegisterKeyMapping input mappers OpenV uses. */
export const KEYBIND_PADS = ['keyboard', 'mouse_button'] as const;
export type KeybindPad = (typeof KEYBIND_PADS)[number];

export const KEYBIND_ID_PATTERN = /^[a-z][a-z0-9_]{0,47}$/;

export interface KeybindDefinition {
  kind: 'keybind';
  id: string;
  /** Default key; players change it in Settings → Key Bindings → FiveM. */
  key: string;
  pad: KeybindPad;
  /** Shown in the FiveM key binding list. */
  description: string;
}

export const defineKeybind = (
  id: string,
  options: Omit<KeybindDefinition, 'kind' | 'id'>,
): KeybindDefinition => ({ kind: 'keybind', id, ...options });

export type KeyEdge = 'down' | 'up';

/** The three global binds every module may listen to. Ids kept from the owner's previous server (decisions.md). */
export const KERNEL_KEYBINDS = {
  primary: defineKeybind('primary_action', {
    key: 'mouse_right',
    pad: 'mouse_button',
    description: 'Actions: primary',
  }),
  secondary: defineKeybind('secondary_action', {
    key: 'g',
    pad: 'keyboard',
    description: 'Actions: secondary',
  }),
  cancel: defineKeybind('cancel_action', { key: 'escape', pad: 'keyboard', description: 'Actions: cancel' }),
} as const;
