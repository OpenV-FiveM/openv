import { z } from 'zod/mini';
import { defineKeybind } from './keybinds.ts';
import { defineRpc } from './rpc.ts';

/** `openv-example`: the sample module that proves the SDK (docs/reference/sdk.md). */
export const EXAMPLE_RPCS = {
  /** Client → server: answers who the server thinks you are, the zones you are in and how often you asked. */
  greet: defineRpc('example:greet', {
    input: z.object({ note: z.optional(z.string().check(z.maxLength(64))) }),
    output: z.object({
      principal: z.string(),
      zones: z.array(z.string()),
      greetings: z.number(),
      serverTime: z.number(),
    }),
  }),
} as const;

export const EXAMPLE_COMMANDS = {
  /** F8 on the client: `example [note]`. Server console: `example pay <from> <to> <amount>`. */
  example: 'example',
} as const;

/** Player state key the module owns. */
export const EXAMPLE_STATE_KEY = 'example:greetings';

export const EXAMPLE_KEYBINDS = {
  /** Calls `example:greet`, so a key press goes through the SDK end to end. */
  greet: defineKeybind('example_greet', {
    key: 'k',
    pad: 'keyboard',
    description: 'Example: greet the server',
  }),
} as const;
