import { z } from 'zod/mini';
import { defineConfigNamespace, fieldInfo } from './config.ts';
import { defineKeybind } from './keybinds.ts';
import type { PermissionDefinition } from './rbac.ts';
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

export const EXAMPLE_PERMISSIONS = {
  settingsPublish: {
    node: 'world.example.settings.publish',
    label: 'Edit the example greeting',
    description: 'Change the example module’s greeting.',
    riskTier: 'elevated',
  },
} as const satisfies Record<string, PermissionDefinition>;

export const EXAMPLE_CONFIG = {
  /** One record, `default`: the reply `example greeting` prints. */
  settings: defineConfigNamespace('example.settings', {
    owner: 'openv-example',
    info: { group: 'Example module', label: 'Greeting', description: "The example module's greeting text." },
    schema: z.object({
      greeting: z
        .string()
        .check(
          z.minLength(1),
          z.maxLength(64),
          fieldInfo({ title: 'Greeting', description: 'What `example greeting` replies with.' }),
        ),
    }),
    schemaVersion: 1,
    permission: EXAMPLE_PERMISSIONS.settingsPublish,
    defaults: { default: { greeting: 'Hello from openv-example' } },
  }),
} as const;
