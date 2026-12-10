/**
 * The shape of `resource.config.ts`. `fxmanifest.lua` is generated from it by `pnpm build` and never hand-edited.
 *
 * There is deliberately no `ui` option: only `openv-ui` may declare a `ui_page` (AGENTS.md §3.3), and it does not
 * exist until Phase 3.
 */
export interface ResourceConfig {
  description?: string;
  version?: string;
  /** Resources that must be started first. Start order comes from dependencies, never from polling. */
  dependencies?: string[];
  /** Set to false to skip the client bundle even if `src/client/index.ts` exists. */
  client?: boolean;
  /** Set to false to skip the server bundle even if `src/server/index.ts` exists. */
  server?: boolean;
  /** Globs (relative to the resource) copied to the output and listed in `files`, so clients can load them. */
  files?: string[];
  /** Node version requested from FXServer for the server bundle. */
  nodeVersion?: '22';
}

export function defineResource(config: ResourceConfig): ResourceConfig {
  return config;
}
